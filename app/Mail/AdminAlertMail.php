<?php

namespace App\Mail;

use App\Models\AdminAlert;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public AdminAlert $alert
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '[Peringatan Admin] '.$this->alert->title,
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.admin-alert',
            with: [
                'alert' => $this->alert,
            ],
        );
    }

    /**
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
