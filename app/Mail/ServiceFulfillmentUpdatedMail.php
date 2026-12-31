<?php

namespace App\Mail;

use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Models\SiteSetting;
use App\Services\CalendarInviteService;
use App\Services\DeliverablePresenter;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ServiceFulfillmentUpdatedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public OrderItem $orderItem,
        public string $notificationType = 'updated',
        public int $calendarSequence = 0,
        public int $durationMinutes = 45,
        public ?string $calendarMethod = null,
        public ?string $calendarStartsAtIso = null,
    ) {}

    public function envelope(): Envelope
    {
        $this->orderItem->loadMissing(['order', 'product', 'productVariation']);

        $orderNumber = $this->orderItem->order->order_number ?? (string) $this->orderItem->order_id;
        $statusLabel = DeliverablePresenter::statusLabel($this->orderItem->fulfillment_status);

        $subject = match ($this->notificationType) {
            'reminder_24h' => "Pengingat Besok: Sesi Pendampingan Pesanan #{$orderNumber}",
            'reminder_1h' => "Pengingat 1 Jam Lagi: Sesi Pendampingan Pesanan #{$orderNumber}",
            'reminder_unscheduled' => "Jangan Lupa Pilih Jadwal Sesi — Pesanan #{$orderNumber}",
            'cancelled' => "Sesi Pendampingan Dibatalkan — Pesanan #{$orderNumber}",
            default => "Update Layanan ({$statusLabel}) — Pesanan #{$orderNumber}",
        };

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $this->orderItem->loadMissing(['order.user', 'product', 'productVariation']);
        $order = $this->orderItem->order;

        $recipientName = $order?->customer_name ?: ($order?->user?->name ?: 'Pelanggan');
        $siteName = (string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna');

        $scheduledAtWib = $this->orderItem->fulfillment_scheduled_at
            ? $this->orderItem->fulfillment_scheduled_at->copy()->setTimezone('Asia/Jakarta')->translatedFormat('l, d F Y \p\u\k\u\l H:i').' WIB'
            : null;

        [$ctaUrl, $ctaLabel] = $this->resolveCta();
        [$reviewUrl, $reviewLabel, $reviewRequiresAuth] = $this->resolveReviewPrompt();

        return new Content(
            view: 'emails.orders.fulfillment-updated',
            with: [
                'orderItem' => $this->orderItem,
                'order' => $order,
                'siteName' => $siteName,
                'recipientName' => $recipientName,
                'statusLabel' => DeliverablePresenter::statusLabel($this->orderItem->fulfillment_status),
                'scheduledAtWib' => $scheduledAtWib,
                'notificationType' => $this->notificationType,
                'ctaUrl' => $ctaUrl,
                'ctaLabel' => $ctaLabel,
                'durationMinutes' => $this->durationMinutes,
                'reviewUrl' => $reviewUrl,
                'reviewLabel' => $reviewLabel,
                'reviewRequiresAuth' => $reviewRequiresAuth,
            ],
        );
    }

    /**
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        $this->orderItem->loadMissing(['order', 'product', 'productVariation']);

        $startsAt = $this->orderItem->fulfillment_scheduled_at
            ?? ($this->calendarStartsAtIso !== null ? CarbonImmutable::parse($this->calendarStartsAtIso)->utc() : null);

        if (! $startsAt) {
            return [];
        }

        $method = $this->calendarMethod ?? match ($this->notificationType) {
            'cancelled' => 'CANCEL',
            default => $this->orderItem->fulfillment_status === 'scheduled' ? 'REQUEST' : null,
        };

        if ($method === null) {
            return [];
        }

        $calendarService = app(CalendarInviteService::class);
        $ics = $calendarService->generateForOrderItem(
            item: $this->orderItem,
            startsAt: $startsAt,
            durationMinutes: $this->durationMinutes,
            sequence: $this->calendarSequence,
            method: $method,
        );

        return [
            Attachment::fromData(fn (): string => $ics, $calendarService->filename($this->orderItem))
                ->withMime('text/calendar; charset=UTF-8; method='.$method),
        ];
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function resolveCta(): array
    {
        $order = $this->orderItem->order;

        if ($order && $order->user_id !== null) {
            $entitlementId = Entitlement::query()
                ->where('user_id', $order->user_id)
                ->where('order_id', $order->id)
                ->where('product_variation_id', $this->orderItem->product_variation_id)
                ->active()
                ->value('id');

            if ($entitlementId) {
                return [route('member.products.show', $entitlementId), 'Lihat Detail & Jadwal di Dashboard'];
            }

            return [route('member.products.index'), 'Buka Produk Saya'];
        }

        if ($order && $order->status === 'paid' && $order->access_token && (! $order->paid_at || $order->paid_at->diffInHours(now()) < 24)) {
            return [
                route('checkout.status', ['order' => $order->id, 'token' => $order->access_token]),
                'Lihat Detail Pesanan',
            ];
        }

        return [route('orders.track'), 'Lacak Pesanan'];
    }

    /**
     * Resolve a verified review prompt for completed sessions that have not yet been reviewed.
     *
     * @return array{0: string|null, 1: string|null, 2: bool}
     */
    private function resolveReviewPrompt(): array
    {
        if ($this->orderItem->fulfillment_status !== 'completed' || $this->notificationType === 'cancelled') {
            return [null, null, false];
        }

        if ($this->orderItem->review()->exists()) {
            return [null, null, false];
        }

        $order = $this->orderItem->order;
        if (! $order || $order->status !== 'paid') {
            return [null, null, false];
        }

        if ($order->user_id !== null) {
            return [
                route('checkout.status', ['order' => $order->id, 'review' => $this->orderItem->id]).'#item-'.$this->orderItem->id,
                'Tulis Ulasan Singkat',
                false,
            ];
        }

        if ($order->access_token && (! $order->paid_at || $order->paid_at->diffInHours(now()) < 24)) {
            return [
                route('checkout.status', ['order' => $order->id, 'token' => $order->access_token, 'review' => $this->orderItem->id]).'#item-'.$this->orderItem->id,
                'Tulis Ulasan Singkat',
                false,
            ];
        }

        return [
            route('register'),
            'Daftar / Masuk untuk Menulis Ulasan',
            true,
        ];
    }
}
