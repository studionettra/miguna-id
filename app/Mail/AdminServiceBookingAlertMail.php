<?php

namespace App\Mail;

use App\Models\OrderItem;
use App\Models\ServiceBooking;
use App\Models\SiteSetting;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminServiceBookingAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public OrderItem $orderItem,
        public ServiceBooking $booking,
        public bool $isReschedule = false,
        public ?string $previousStartsAtIso = null,
    ) {}

    public function envelope(): Envelope
    {
        $this->orderItem->loadMissing(['order', 'product', 'productVariation']);

        $orderNumber = $this->orderItem->order->order_number ?? (string) $this->orderItem->order_id;
        $label = $this->isReschedule ? 'Ubah Jadwal Sesi' : 'Booking Jadwal Baru';

        return new Envelope(
            subject: "[Admin] {$label} — Pesanan #{$orderNumber}",
        );
    }

    public function content(): Content
    {
        $this->orderItem->loadMissing(['order.user', 'product', 'productVariation']);

        $siteName = (string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna');
        $newScheduleWib = $this->booking->starts_at
            ->copy()
            ->setTimezone('Asia/Jakarta')
            ->translatedFormat('l, d F Y \p\u\k\u\l H:i').' WIB';
        $previousScheduleWib = $this->previousStartsAtIso
            ? CarbonImmutable::parse($this->previousStartsAtIso)
                ->setTimezone('Asia/Jakarta')
                ->translatedFormat('l, d F Y \p\u\k\u\l H:i').' WIB'
            : null;
        $durationMinutes = max(15, (int) $this->booking->starts_at->diffInMinutes($this->booking->ends_at));

        return new Content(
            view: 'emails.orders.admin-booking-alert',
            with: [
                'orderItem' => $this->orderItem,
                'order' => $this->orderItem->order,
                'booking' => $this->booking,
                'siteName' => $siteName,
                'isReschedule' => $this->isReschedule,
                'newScheduleWib' => $newScheduleWib,
                'previousScheduleWib' => $previousScheduleWib,
                'durationMinutes' => $durationMinutes,
                'adminOrderUrl' => route('admin.orders.show', $this->orderItem->order_id),
            ],
        );
    }
}
