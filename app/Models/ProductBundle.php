<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property int $discount_percentage
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read float $regular_price
 * @property-read float $discounted_price
 * @property-read float $savings_amount
 */
class ProductBundle extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'discount_percentage',
        'is_active',
    ];

    protected $casts = [
        'discount_percentage' => 'integer',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'regular_price',
        'discounted_price',
        'savings_amount',
    ];

    /**
     * @return BelongsToMany<Product, $this>
     */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'bundle_product', 'bundle_id', 'product_id')->withTimestamps();
    }

    public function isAvailable(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if (! $this->relationLoaded('products')) {
            $this->load(['products.variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id')]);
        }

        if ($this->products->count() < 2) {
            return false;
        }

        if ($this->products->contains(fn (Product $p): bool => ! $p->is_active)) {
            return false;
        }

        return ! $this->products->contains(function (Product $product): bool {
            if (! $product->relationLoaded('variations')) {
                return ! $product->variations()->where('is_active', true)->exists();
            }

            return ! $product->variations->contains(fn (ProductVariation $variation): bool => (bool) $variation->is_active);
        });
    }

    public function getRegularPriceAttribute(): float
    {
        if (! $this->relationLoaded('products')) {
            return 0;
        }

        return (float) $this->products->sum(function ($product) {
            $firstVariation = $product->variations->firstWhere('is_active', true)
                ?? $product->variations->first();

            return $firstVariation ? (float) $firstVariation->price : 0;
        });
    }

    public function getDiscountedPriceAttribute(): float
    {
        $regular = $this->regular_price;
        if ($regular <= 0) {
            return 0;
        }

        return round($regular * (1 - ($this->discount_percentage / 100)));
    }

    public function getSavingsAmountAttribute(): float
    {
        return max(0, $this->regular_price - $this->discounted_price);
    }
}
