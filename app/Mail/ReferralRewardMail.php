<?php

namespace App\Mail;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ReferralRewardMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $referrer,
        public Coupon $coupon,
        public Order $order,
    ) {}

    public function envelope(): Envelope
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $discountPercent = rtrim(rtrim(number_format((float) $this->coupon->discount_amount, 2, '.', ''), '0'), '.');

        return new Envelope(
            subject: "Kupon Diskon {$discountPercent}% dari Referral Anda - {$siteName}",
        );
    }

    public function content(): Content
    {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $supportEmail = SiteSetting::get('support_email', 'support@miguna.id') ?: 'support@miguna.id';

        return new Content(
            view: 'emails.orders.referral-reward',
            with: [
                'referrer' => $this->referrer,
                'coupon' => $this->coupon,
                'order' => $this->order,
                'siteName' => $siteName,
                'supportEmail' => $supportEmail,
                'catalogUrl' => route('products.index'),
            ],
        );
    }
}
