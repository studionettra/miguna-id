<?php

namespace App\Jobs;

use App\Models\AdminAlert;
use App\Models\Order;
use App\Services\Ga4MeasurementProtocolService;
use App\Support\SessionSecurity;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Throwable;

class SendGa4PurchaseEventJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 15;

    /**
     * @var array<int, int>
     */
    public array $backoff = [30, 120, 300];

    public function __construct(public int $orderId) {}

    public function handle(Ga4MeasurementProtocolService $ga4Service): void
    {
        $order = Order::with(['items.product', 'items.productVariation'])->find($this->orderId);

        if (! $order) {
            return;
        }

        $ga4Service->sendPurchaseForOrder($order);
    }

    public function failed(?Throwable $exception): void
    {
        $sanitizedError = SessionSecurity::sanitizeErrorMessage($exception?->getMessage() ?: 'Kesalahan tidak diketahui');

        Log::error('SendGa4PurchaseEventJob failed permanently', [
            'order_id' => $this->orderId,
            'error' => $sanitizedError,
        ]);

        try {
            if (Schema::hasTable('admin_alerts')) {
                $orderNumber = Order::query()->whereKey($this->orderId)->value('order_number') ?: "#{$this->orderId}";

                AdminAlert::create([
                    'type' => 'ga4_purchase_failed',
                    'severity' => 'warning',
                    'title' => 'Pengiriman Laporan Transaksi Google Analytics Gagal',
                    'message' => "Laporan transaksi Google Analytics untuk pesanan {$orderNumber} gagal dikirim setelah beberapa percobaan.",
                    'context' => [
                        'order_id' => $this->orderId,
                        'order_number' => $orderNumber,
                        'error' => $sanitizedError,
                    ],
                ]);
            }
        } catch (Throwable $alertError) {
            Log::warning('Failed to create AdminAlert for GA4 purchase failure', [
                'order_id' => $this->orderId,
                'error' => SessionSecurity::sanitizeErrorMessage($alertError->getMessage()),
            ]);
        }
    }
}
