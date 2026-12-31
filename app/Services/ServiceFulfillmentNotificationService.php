<?php

namespace App\Services;

use App\Jobs\SendWhatsAppFulfillmentNotification;
use App\Mail\ServiceFulfillmentUpdatedMail;
use App\Models\OrderItem;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ServiceFulfillmentNotificationService
{
    public function __construct(
        private readonly WhatsAppService $whatsAppService,
    ) {}

    /**
     * Queue email (with optional .ics attachment) and Fonnte WhatsApp notification for a service session.
     *
     * @return array{email_queued: bool, whatsapp_dispatched: bool}
     */
    public function notify(
        OrderItem $item,
        string $notificationType = 'updated',
        int $calendarSequence = 0,
        int $durationMinutes = 45,
        ?string $calendarMethod = null,
        ?string $calendarStartsAtIso = null,
    ): array {
        $item->loadMissing(['order.user', 'product', 'productVariation']);

        $emailQueued = false;
        $whatsappDispatched = false;

        $recipientEmail = trim((string) ($item->order?->customer_email ?: $item->order?->user?->email ?: ''));
        if ($recipientEmail !== '') {
            try {
                Mail::to($recipientEmail)->queue(new ServiceFulfillmentUpdatedMail(
                    orderItem: $item,
                    notificationType: $notificationType,
                    calendarSequence: $calendarSequence,
                    durationMinutes: $durationMinutes,
                    calendarMethod: $calendarMethod,
                    calendarStartsAtIso: $calendarStartsAtIso,
                ));
                $emailQueued = true;
            } catch (\Throwable $e) {
                Log::error('Gagal menjadwalkan email update layanan.', [
                    'order_item_id' => $item->id,
                    'email' => $recipientEmail,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if ($this->whatsAppService->isEnabled() && ! empty($item->order->customer_phone)) {
            try {
                SendWhatsAppFulfillmentNotification::dispatch($item->id, $notificationType);
                $whatsappDispatched = true;
            } catch (\Throwable $e) {
                Log::error('Gagal menjadwalkan notifikasi WhatsApp update layanan.', [
                    'order_item_id' => $item->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if ($emailQueued || $whatsappDispatched) {
            $item->forceFill(['fulfillment_notified_at' => now()])->saveQuietly();
        }

        return [
            'email_queued' => $emailQueued,
            'whatsapp_dispatched' => $whatsappDispatched,
        ];
    }
}
