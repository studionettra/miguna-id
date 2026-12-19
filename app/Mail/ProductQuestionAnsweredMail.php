<?php

namespace App\Mail;

use App\Models\ProductQuestion;
use App\Models\SiteSetting;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ProductQuestionAnsweredMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public ProductQuestion $question,
    ) {
        $this->question->loadMissing(['user', 'product']);
    }

    public function envelope(): Envelope
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $productTitle = $this->question->product?->title ?? 'Produk';

        return new Envelope(
            subject: "Pertanyaan Anda pada {$productTitle} Telah Dijawab - {$siteName}",
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $productSlug = $this->question->product?->slug;
        $productUrl = $productSlug
            ? route('products.show', $productSlug).'#tanya-jawab'
            : route('products.index');

        return new Content(
            view: 'emails.questions.answered',
            with: [
                'question' => $this->question,
                'siteName' => $siteName,
                'productUrl' => $productUrl,
            ],
        );
    }
}
