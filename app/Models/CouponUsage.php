<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $coupon_id
 * @property int|null $user_id
 * @property string|null $customer_email
 * @property string|null $customer_phone
 * @property int $order_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class CouponUsage extends Model
{
    protected $fillable = [
        'coupon_id',
        'user_id',
        'customer_email',
        'customer_phone',
        'order_id',
    ];

    /**
     * @return BelongsTo<Coupon, $this>
     */
    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
