<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\SiteSetting;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ReviewReminderMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order)
    {
        $this->order->loadMissing(['items.product', 'user']);
    }

    public function envelope(): Envelope
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Envelope(
            subject: "Bagaimana pengalaman Anda dengan pesanan #{$this->order->order_number}? - {$siteName}",
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $supportEmail = SiteSetting::get('support_email', 'support@miguna.id') ?: 'support@miguna.id';

        return new Content(
            view: 'emails.orders.review-reminder',
            with: [
                'order' => $this->order,
                'siteName' => $siteName,
                'supportEmail' => $supportEmail,
                'reviewUrl' => route('checkout.status', [
                    'order' => $this->order->id,
                    'token' => $this->order->access_token,
                ]),
            ],
        );
    }
}
