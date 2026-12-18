<?php

namespace App\Mail;

use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AbandonedCartReminderMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * @param  array<int, array{title: string, variation: string, price: float}>  $items
     */
    public function __construct(
        public User $user,
        public array $items,
    ) {}

    public function envelope(): Envelope
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Envelope(
            subject: "Produk di keranjang Anda masih menunggu - {$siteName}",
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $supportEmail = SiteSetting::get('support_email', 'support@miguna.id') ?: 'support@miguna.id';

        return new Content(
            view: 'emails.orders.abandoned-cart',
            with: [
                'user' => $this->user,
                'items' => $this->items,
                'siteName' => $siteName,
                'supportEmail' => $supportEmail,
                'cartUrl' => route('cart.index'),
            ],
        );
    }
}
