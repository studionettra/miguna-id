<?php

namespace App\Jobs;

use App\Models\Order;
use App\Services\AdminAuditService;
use App\Services\WhatsAppService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendWhatsAppOrderNotification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * The number of times the job may be attempted.
     */
    public int $tries = 3;

    /**
     * The number of seconds to wait before retrying the job.
     */
    public int $backoff = 60;

    public function __construct(
        public int $orderId
    ) {}

    public function handle(WhatsAppService $whatsAppService): void
    {
        $order = Order::with(['items.product', 'items.productVariation', 'items.license'])->find($this->orderId);

        if (! $order) {
            Log::warning("SendWhatsAppOrderNotification: Order ID {$this->orderId} tidak ditemukan.");

            return;
        }

        if (empty($order->customer_phone)) {
            Log::info("SendWhatsAppOrderNotification: Pesanan #{$order->order_number} tidak memiliki nomor telepon. Dilewati.");

            return;
        }

        $result = $whatsAppService->sendOrderNotification($order);

        if (! $result['success'] && empty($result['skipped'])) {
            $errorMessage = $result['message'];
            Log::warning("SendWhatsAppOrderNotification gagal untuk pesanan #{$order->order_number}: {$errorMessage}");

            if ($this->job !== null && $this->attempts() < $this->tries) {
                $this->release($this->backoff);

                return;
            }

            app(AdminAuditService::class)->raiseAlert(
                type: 'whatsapp_failed',
                severity: 'warning',
                title: "Pengiriman WhatsApp Pesanan #{$order->order_number} Gagal",
                message: $errorMessage,
                context: [
                    'order_id' => $order->id,
                    'order_number' => $order->order_number,
                    'customer_phone' => $order->customer_phone,
                ],
                notifyEmail: false
            );
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('SendWhatsAppOrderNotification job failed', [
            'order_id' => $this->orderId,
            'error' => $exception?->getMessage(),
        ]);

        app(AdminAuditService::class)->raiseAlert(
            type: 'whatsapp_failed',
            severity: 'warning',
            title: "Job Notifikasi WhatsApp Gagal (Order #{$this->orderId})",
            message: 'SendWhatsAppOrderNotification gagal dieksekusi di antrean.',
            context: [
                'order_id' => $this->orderId,
                'error' => $exception?->getMessage(),
            ],
            notifyEmail: false
        );
    }
}
