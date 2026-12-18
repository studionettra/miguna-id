<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $source_product_id
 * @property int $bump_product_id
 * @property int $bump_product_variation_id
 * @property float|null $bump_price
 * @property string $headline
 * @property string|null $description
 * @property bool $is_active
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ProductOrderBump extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'source_product_id',
        'bump_product_id',
        'bump_product_variation_id',
        'bump_price',
        'headline',
        'description',
        'is_active',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'bump_price' => 'float',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function sourceProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'source_product_id');
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function bumpProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'bump_product_id');
    }

    /**
     * @return BelongsTo<ProductVariation, $this>
     */
    public function bumpVariation(): BelongsTo
    {
        return $this->belongsTo(ProductVariation::class, 'bump_product_variation_id');
    }
}
