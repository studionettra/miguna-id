<?php

namespace App\Mail;

use App\Models\SiteSetting;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TicketRepliedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public SupportTicket $ticket,
        public SupportTicketReply $reply,
    ) {
        $this->ticket->loadMissing('user');
    }

    public function envelope(): Envelope
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Envelope(
            subject: "Balasan Tiket #{$this->ticket->ticket_number}: {$this->ticket->subject} - {$siteName}",
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return new Content(
            view: 'emails.tickets.replied',
            with: [
                'ticket' => $this->ticket,
                'reply' => $this->reply,
                'siteName' => $siteName,
                'ticketUrl' => route('member.tickets.show', $this->ticket->id),
            ],
        );
    }
}
