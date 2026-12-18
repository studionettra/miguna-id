<?php

namespace App\Mail;

use App\Models\MarketingCampaign;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CampaignBroadcastMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public MarketingCampaign $campaign,
        public User $recipient,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->campaign->subject,
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Content(
            view: 'emails.campaigns.broadcast',
            with: [
                'campaign' => $this->campaign,
                'recipient' => $this->recipient,
                'siteName' => $siteName,
                'catalogUrl' => route('products.index'),
            ],
        );
    }
}
