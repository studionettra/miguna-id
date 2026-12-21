<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property int $id
 * @property int $user_id
 * @property int $product_id
 * @property int $product_variation_id
 * @property int|null $order_id
 * @property int $download_count
 * @property string|null $drive_permission_id
 * @property string|null $drive_access_email
 * @property CarbonInterface|null $drive_granted_at
 * @property CarbonInterface|null $suspicious_flagged_at
 * @property CarbonInterface|null $downloads_reset_at
 * @property CarbonInterface|null $granted_at
 * @property CarbonInterface|null $revoked_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read Order|null $order
 * @property-read Product|null $product
 * @property-read ProductVariation|null $productVariation
 */
class Entitlement extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'product_id',
        'product_variation_id',
        'order_id',
        'download_count',
        'drive_permission_id',
        'drive_access_email',
        'drive_granted_at',
        'suspicious_flagged_at',
        'downloads_reset_at',
        'granted_at',
        'revoked_at',
    ];

    protected $casts = [
        'download_count' => 'integer',
        'drive_granted_at' => 'datetime',
        'suspicious_flagged_at' => 'datetime',
        'downloads_reset_at' => 'datetime',
        'granted_at' => 'datetime',
        'revoked_at' => 'datetime',
    ];

    /**
     * Get the user that owns the entitlement.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the product that the entitlement is for.
     *
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * @return BelongsTo<ProductVariation, $this>
     */
    public function productVariation(): BelongsTo
    {
        return $this->belongsTo(ProductVariation::class);
    }

    /**
     * Get the order that granted this entitlement.
     *
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return HasOne<License, $this>
     */
    public function license(): HasOne
    {
        return $this->hasOne(License::class);
    }

    /**
     * @return HasMany<Download, $this>
     */
    public function downloads(): HasMany
    {
        return $this->hasMany(Download::class);
    }

    /**
     * Scope a query to only include active entitlements.
     *
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('revoked_at');
    }
}
