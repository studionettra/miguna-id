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
 * @property int $order_id
 * @property int $product_id
 * @property int $product_variation_id
 * @property int|null $bundle_id
 * @property bool $is_order_bump
 * @property int|null $bump_source_product_id
 * @property float $price
 * @property int $quantity
 * @property int $download_count
 * @property string|null $drive_permission_id
 * @property string|null $drive_access_email
 * @property Carbon|null $drive_granted_at
 * @property Carbon|null $suspicious_flagged_at
 * @property Carbon|null $downloads_reset_at
 * @property string|null $fulfillment_status
 * @property Carbon|null $fulfillment_scheduled_at
 * @property string|null $fulfillment_meeting_url
 * @property string|null $fulfillment_notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Product|null $product
 * @property-read ProductVariation|null $productVariation
 * @property-read Order|null $order
 */
class OrderItem extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'order_id',
        'product_id',
        'product_variation_id',
        'bundle_id',
        'is_order_bump',
        'bump_source_product_id',
        'price',
        'quantity',
        'download_count',
        'drive_permission_id',
        'drive_access_email',
        'drive_granted_at',
        'suspicious_flagged_at',
        'downloads_reset_at',
        'fulfillment_status',
        'fulfillment_scheduled_at',
        'fulfillment_meeting_url',
        'fulfillment_notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_order_bump' => 'boolean',
            'price' => 'float',
            'quantity' => 'integer',
            'download_count' => 'integer',
            'drive_granted_at' => 'datetime',
            'suspicious_flagged_at' => 'datetime',
            'downloads_reset_at' => 'datetime',
            'fulfillment_scheduled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ProductBundle, $this>
     */
    public function bundle(): BelongsTo
    {
        return $this->belongsTo(ProductBundle::class, 'bundle_id');
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function bumpSourceProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'bump_source_product_id');
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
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
     * @return HasOne<Review, $this>
     */
    public function review(): HasOne
    {
        return $this->hasOne(Review::class);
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
}
