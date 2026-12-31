<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string|null $session_id
 * @property string|null $access_token
 * @property Carbon|null $guest_merge_disabled_at
 * @property string|null $customer_name
 * @property string|null $customer_email
 * @property string|null $google_email
 * @property string|null $customer_phone
 * @property string $order_number
 * @property float $subtotal
 * @property float $discount_amount
 * @property string|null $coupon_code
 * @property int|null $referred_by_user_id
 * @property string|null $referral_code
 * @property int|null $share_link_id
 * @property string|null $utm_source
 * @property string|null $utm_medium
 * @property string|null $utm_campaign
 * @property float $total_amount
 * @property string $status
 * @property string|null $external_id
 * @property string|null $payment_id
 * @property string|null $payment_url
 * @property string|null $payment_method
 * @property string|null $payment_gateway
 * @property Carbon|null $paid_at
 * @property Carbon|null $refunded_at
 * @property float|null $refund_amount
 * @property string|null $refund_reason
 * @property int|null $refunded_by
 * @property Carbon|null $payment_reminder_sent_at
 * @property Carbon|null $review_reminder_sent_at
 * @property Carbon|null $abandoned_reminder_sent_at
 * @property string|null $meta_fbp
 * @property string|null $meta_fbc
 * @property string|null $ga_client_id
 * @property string|null $meta_client_ip
 * @property string|null $meta_user_agent
 * @property bool $meta_consent_granted
 * @property Carbon|null $meta_capi_sent_at
 * @property Carbon|null $ga4_purchase_sent_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 */
class Order extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $hidden = [
        'access_token',
        'session_id',
        'meta_fbp',
        'meta_fbc',
        'ga_client_id',
        'meta_client_ip',
        'meta_user_agent',
    ];

    protected $fillable = [
        'user_id',
        'session_id',
        'access_token',
        'guest_merge_disabled_at',
        'customer_name',
        'customer_email',
        'google_email',
        'customer_phone',
        'order_number',
        'subtotal',
        'discount_amount',
        'coupon_code',
        'referred_by_user_id',
        'referral_code',
        'share_link_id',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'total_amount',
        'status',
        'external_id',
        'payment_id',
        'payment_url',
        'payment_method',
        'payment_gateway',
        'paid_at',
        'refunded_at',
        'refund_amount',
        'refund_reason',
        'refunded_by',
        'payment_reminder_sent_at',
        'review_reminder_sent_at',
        'abandoned_reminder_sent_at',
        'meta_fbp',
        'meta_fbc',
        'ga_client_id',
        'meta_client_ip',
        'meta_user_agent',
        'meta_consent_granted',
        'meta_capi_sent_at',
        'ga4_purchase_sent_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'subtotal' => 'float',
            'discount_amount' => 'float',
            'total_amount' => 'float',
            'paid_at' => 'datetime',
            'guest_merge_disabled_at' => 'datetime',
            'refunded_at' => 'datetime',
            'refund_amount' => 'float',
            'payment_reminder_sent_at' => 'datetime',
            'review_reminder_sent_at' => 'datetime',
            'abandoned_reminder_sent_at' => 'datetime',
            'meta_consent_granted' => 'boolean',
            'meta_capi_sent_at' => 'datetime',
            'ga4_purchase_sent_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function refunder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'refunded_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function referrer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referred_by_user_id');
    }

    /**
     * @return BelongsTo<ShareLink, $this>
     */
    public function shareLink(): BelongsTo
    {
        return $this->belongsTo(ShareLink::class, 'share_link_id');
    }

    /**
     * @return HasOne<Referral, $this>
     */
    public function referral(): HasOne
    {
        return $this->hasOne(Referral::class, 'referred_order_id');
    }

    /**
     * @return HasMany<OrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * @return HasMany<License, $this>
     */
    public function licenses(): HasMany
    {
        return $this->hasMany(License::class);
    }

    /**
     * @return HasMany<PaymentWebhookEvent, $this>
     */
    public function webhookEvents(): HasMany
    {
        return $this->hasMany(PaymentWebhookEvent::class, 'external_id', 'external_id');
    }
}
