<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'session_id',
        'access_token',
        'customer_name',
        'customer_email',
        'google_email',
        'customer_phone',
        'order_number',
        'subtotal',
        'discount_amount',
        'coupon_code',
        'total_amount',
        'status',
        'external_id',
        'payment_id',
        'payment_url',
        'payment_method',
        'paid_at',
        'payment_reminder_sent_at',
        'meta_fbp',
        'meta_fbc',
        'meta_client_ip',
        'meta_user_agent',
        'meta_consent_granted',
        'meta_capi_sent_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'paid_at' => 'datetime',
            'payment_reminder_sent_at' => 'datetime',
            'meta_consent_granted' => 'boolean',
            'meta_capi_sent_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function licenses()
    {
        return $this->hasMany(License::class);
    }

    public function webhookEvents()
    {
        return $this->hasMany(PaymentWebhookEvent::class, 'external_id', 'external_id');
    }
}
