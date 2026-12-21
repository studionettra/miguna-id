<?php

namespace App\Jobs;

use App\Models\AdminAlert;
use App\Models\Order;
use App\Services\MetaConversionsApiService;
use App\Support\SessionSecurity;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Throwable;

class SendMetaPurchaseEventJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 15;

    /**
     * @var array<int, int>
     */
    public array $backoff = [30, 120, 300];

    public function __construct(public int $orderId) {}

    public function handle(MetaConversionsApiService $metaService): void
    {
        $order = Order::with(['items.product', 'items.productVariation'])->find($this->orderId);

        if (! $order) {
            return;
        }

        $metaService->sendConversionForOrder($order);
    }

    public function failed(?Throwable $exception): void
    {
        $sanitizedError = SessionSecurity::sanitizeErrorMessage($exception?->getMessage() ?: 'Kesalahan tidak diketahui');

        Log::error('SendMetaPurchaseEventJob failed permanently', [
            'order_id' => $this->orderId,
            'error' => $sanitizedError,
        ]);

        try {
            if (Schema::hasTable('admin_alerts')) {
                $orderNumber = Order::query()->whereKey($this->orderId)->value('order_number') ?: "#{$this->orderId}";

                AdminAlert::create([
                    'type' => 'meta_capi_failed',
                    'severity' => 'warning',
                    'title' => 'Pengiriman Event Meta CAPI Gagal',
                    'message' => "Event konversi Meta CAPI untuk pesanan {$orderNumber} gagal dikirim setelah beberapa percobaan: {$sanitizedError}",
                    'context' => [
                        'order_id' => $this->orderId,
                        'order_number' => $orderNumber,
                        'error' => $sanitizedError,
                    ],
                ]);
            }
        } catch (Throwable $alertError) {
            Log::warning('Failed to create AdminAlert for Meta CAPI failure', [
                'order_id' => $this->orderId,
                'error' => SessionSecurity::sanitizeErrorMessage($alertError->getMessage()),
            ]);
        }
    }
}
