<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $referrer_user_id
 * @property int|null $referred_user_id
 * @property int $referred_order_id
 * @property string $referred_email
 * @property string $referral_code
 * @property int|null $reward_coupon_id
 * @property string $status
 * @property Carbon|null $rewarded_at
 * @property Carbon|null $revoked_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Referral extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'referrer_user_id',
        'referred_user_id',
        'referred_order_id',
        'referred_email',
        'referral_code',
        'reward_coupon_id',
        'status',
        'rewarded_at',
        'revoked_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rewarded_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function referrer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referrer_user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function referredUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referred_user_id');
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function referredOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'referred_order_id');
    }

    /**
     * @return BelongsTo<Coupon, $this>
     */
    public function rewardCoupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class, 'reward_coupon_id');
    }
}
