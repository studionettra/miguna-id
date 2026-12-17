<?php

namespace App\Mail;

use App\Models\Entitlement;
use App\Models\ProductUpdate;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ProductUpdatedEmail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     *
     * @param  array{name?: string, email?: string, order_id?: int, access_token?: string|null}|null  $guestRecipient
     */
    public function __construct(
        public ProductUpdate $update,
        public ?User $user = null,
        public ?array $guestRecipient = null,
    ) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Update Terbaru: '.$this->update->product->title.($this->update->version ? ' ('.$this->update->version.')' : ''),
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        $isMember = $this->user !== null;
        $entitlementId = null;

        if ($this->user) {
            $entitlementId = Entitlement::query()
                ->where('user_id', $this->user->id)
                ->where('product_id', $this->update->product_id)
                ->whereNull('revoked_at')
                ->latest('id')
                ->value('id');

            $recipientName = $this->user->name;
            $ctaUrl = ! empty($entitlementId)
                ? route('member.products.show', $entitlementId)
                : route('member.products.index');
            $ctaLabel = 'Akses Produk di Dasbor Member';
        } else {
            $recipientName = $this->guestRecipient['name'] ?? 'Pelanggan';
            $orderId = $this->guestRecipient['order_id'] ?? null;
            $accessToken = $this->guestRecipient['access_token'] ?? null;
            $hasStatusLink = ! empty($orderId) && ! empty($accessToken);

            $ctaUrl = $hasStatusLink
                ? route('checkout.status', ['order' => $orderId, 'token' => $accessToken])
                : route('register');
            $ctaLabel = $hasStatusLink
                ? 'Lihat Status Pesanan & Akses Produk'
                : 'Daftar Akun untuk Akses Pembaruan';
        }

        return new Content(
            markdown: 'emails.product-updated',
            with: [
                'update' => $this->update,
                'user' => $this->user,
                'entitlementId' => $entitlementId,
                'recipientName' => $recipientName,
                'isMember' => $isMember,
                'ctaUrl' => $ctaUrl,
                'ctaLabel' => $ctaLabel,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
