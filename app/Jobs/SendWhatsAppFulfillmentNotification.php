<?php

namespace App\Jobs;

use App\Models\OrderItem;
use App\Models\SiteSetting;
use App\Services\AdminAuditService;
use App\Services\DeliverablePresenter;
use App\Services\WhatsAppService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendWhatsAppFulfillmentNotification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 60;

    public function __construct(
        public int $orderItemId,
        public string $notificationType = 'updated',
    ) {}

    public function handle(WhatsAppService $whatsAppService): void
    {
        $item = OrderItem::query()
            ->with(['order', 'product', 'productVariation'])
            ->find($this->orderItemId);

        if (! $item || ! $item->order) {
            return;
        }

        $phone = trim((string) ($item->order->customer_phone ?? ''));
        if ($phone === '') {
            return;
        }

        $siteName = (string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna');
        $customerName = $item->order->customer_name ?: 'Pelanggan';
        $productTitle = $item->product->title ?? 'Produk Digital';
        $variationName = $item->productVariation->name ?? 'Layanan Pendampingan';
        $orderNumber = $item->order->order_number;
        $statusLabel = DeliverablePresenter::statusLabel($item->fulfillment_status);

        $scheduledAtText = $item->fulfillment_scheduled_at
            ? $item->fulfillment_scheduled_at->copy()->setTimezone('Asia/Jakarta')->translatedFormat('d M Y, H:i').' WIB'
            : null;

        $headerLine = match ($this->notificationType) {
            'reminder_24h' => "Pengingat *besok* untuk sesi pendampingan Anda di *{$siteName}*:",
            'reminder_1h' => "Pengingat *1 jam lagi* sesi pendampingan Anda di *{$siteName}* akan dimulai:",
            'reminder_unscheduled' => "Anda belum memilih jadwal sesi pendampingan untuk pesanan di *{$siteName}*. Silakan pilih slot waktu yang tersedia:",
            'cancelled' => "Sesi pendampingan Anda di *{$siteName}* telah *dibatalkan*:",
            default => "Ada pembaruan layanan pendampingan untuk pesanan Anda di *{$siteName}*:",
        };

        $lines = [
            "Halo *{$customerName}*,",
            '',
            $headerLine,
            '',
            "*Pesanan:* #{$orderNumber}",
            "*Produk:* {$productTitle} ({$variationName})",
            "*Status:* {$statusLabel}",
        ];

        if ($scheduledAtText !== null) {
            $lines[] = "*Jadwal:* {$scheduledAtText}";
        }

        if (! empty($item->fulfillment_meeting_url) && $item->fulfillment_status !== 'completed' && $this->notificationType !== 'cancelled') {
            $lines[] = "*Link Meeting:* {$item->fulfillment_meeting_url}";
        }

        if (! empty($item->fulfillment_notes)) {
            $lines[] = "*Catatan:* {$item->fulfillment_notes}";
        }

        if ($item->fulfillment_status === 'scheduled' && $this->notificationType !== 'cancelled') {
            $lines[] = '';
            $lines[] = 'Siapkan akun Google Anda saat sesi berlangsung. Jangan pernah membagikan kata sandi Anda.';
        }

        $result = $whatsAppService->sendMessage($phone, implode("\n", $lines));

        if (! $result['success'] && empty($result['skipped'])) {
            $errorMessage = $result['message'];
            Log::warning("SendWhatsAppFulfillmentNotification gagal untuk item #{$item->id}: {$errorMessage}");

            if ($this->job !== null && $this->attempts() < $this->tries) {
                $this->release($this->backoff);

                return;
            }

            app(AdminAuditService::class)->raiseAlert(
                type: 'whatsapp_failed',
                severity: 'warning',
                title: "Pengiriman WhatsApp Jadwal Layanan #{$orderNumber} Gagal",
                message: $errorMessage,
                context: [
                    'order_id' => $item->order->id,
                    'order_item_id' => $item->id,
                    'notification_type' => $this->notificationType,
                ],
                notifyEmail: false
            );
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('SendWhatsAppFulfillmentNotification job failed', [
            'order_item_id' => $this->orderItemId,
            'error' => $exception?->getMessage(),
        ]);
    }
}
