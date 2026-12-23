<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property string|null $description
 * @property string $discount_type
 * @property float $discount_amount
 * @property float|null $min_purchase
 * @property int|null $max_uses
 * @property int|null $max_uses_per_user
 * @property int $used_count
 * @property Carbon|null $valid_from
 * @property Carbon|null $valid_until
 * @property bool $is_active
 * @property bool $require_login
 * @property string|null $applies_to
 * @property int|null $owner_user_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Coupon extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'code',
        'description',
        'discount_type',
        'discount_amount',
        'min_purchase',
        'max_uses',
        'max_uses_per_user',
        'used_count',
        'valid_from',
        'valid_until',
        'is_active',
        'require_login',
        'applies_to',
        'owner_user_id',
    ];

    protected $casts = [
        'discount_amount' => 'float',
        'min_purchase' => 'float',
        'max_uses' => 'integer',
        'max_uses_per_user' => 'integer',
        'used_count' => 'integer',
        'valid_from' => 'datetime',
        'valid_until' => 'datetime',
        'is_active' => 'boolean',
        'require_login' => 'boolean',
    ];

    /**
     * @return BelongsToMany<Product, $this>
     */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'coupon_product');
    }

    /**
     * @return BelongsToMany<Category, $this>
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'coupon_category');
    }

    /**
     * @return HasMany<CouponUsage, $this>
     */
    public function usages(): HasMany
    {
        return $this->hasMany(CouponUsage::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_user_id');
    }

    public function isValid(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if ($this->max_uses !== null && $this->used_count >= $this->max_uses) {
            return false;
        }

        $now = now();

        if ($this->valid_from && $this->valid_from > $now) {
            return false;
        }

        if ($this->valid_until && $this->valid_until < $now) {
            return false;
        }

        return true;
    }

    /**
     * Format a short human-readable badge label for the storefront promo banner.
     */
    public function bannerBadgeLabel(): string
    {
        $amount = (float) $this->discount_amount;
        $formattedAmount = fmod($amount, 1.0) === 0.0
            ? number_format($amount, 0, ',', '.')
            : rtrim(rtrim(number_format($amount, 1, ',', '.'), '0'), ',');

        return match ($this->discount_type) {
            'percentage' => "Diskon Kilat {$formattedAmount}%",
            'fixed_price' => "Serba Rp{$formattedAmount}/item",
            default => "Potongan Rp{$formattedAmount}",
        };
    }
}
