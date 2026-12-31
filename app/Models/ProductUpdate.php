<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $product_id
 * @property int|null $product_variation_id
 * @property string $version
 * @property string $changelog
 * @property string|null $email_message
 * @property bool $notify_users
 * @property bool $is_notified
 * @property Carbon|null $published_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string $html_changelog
 */
class ProductUpdate extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'product_id',
        'product_variation_id',
        'version',
        'changelog',
        'email_message',
        'notify_users',
        'is_notified',
        'published_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'notify_users' => 'boolean',
            'is_notified' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    protected $appends = ['html_changelog'];

    public function getHtmlChangelogAttribute(): string
    {
        return Str::markdown($this->changelog ?? '', [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);
    }

    /**
     * Scope updates visible for a specific list of owned product_id => variation_ids map.
     *
     * @param  Builder<self>  $query
     * @param  array<int, array<int, int>>  $ownedVariationsByProduct
     * @return Builder<self>
     */
    public function scopeVisibleForOwnedVariations(Builder $query, array $ownedVariationsByProduct): Builder
    {
        if ($ownedVariationsByProduct === []) {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function (Builder $outer) use ($ownedVariationsByProduct): void {
            foreach ($ownedVariationsByProduct as $productId => $variationIds) {
                $outer->orWhere(function (Builder $branch) use ($productId, $variationIds): void {
                    $branch->where('product_id', $productId)
                        ->where(function (Builder $scope) use ($variationIds): void {
                            $scope->whereNull('product_variation_id');
                            if ($variationIds !== []) {
                                $scope->orWhereIn('product_variation_id', $variationIds);
                            }
                        });
                });
            }
        });
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->whereNotNull('published_at')
            ->where('published_at', '<=', now());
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
}
