<?php

namespace App\Mail;

use App\Models\Product;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class WishlistPriceDropMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public Product $product,
        public float $currentPrice,
        public ?float $previousPrice = null,
    ) {}

    public function envelope(): Envelope
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Envelope(
            subject: "Harga spesial untuk {$this->product->title} di Wishlist Anda - {$siteName}",
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Content(
            view: 'emails.wishlist.price-drop',
            with: [
                'user' => $this->user,
                'product' => $this->product,
                'currentPrice' => $this->currentPrice,
                'previousPrice' => $this->previousPrice,
                'siteName' => $siteName,
                'productUrl' => route('products.show', $this->product->slug),
            ],
        );
    }
}
