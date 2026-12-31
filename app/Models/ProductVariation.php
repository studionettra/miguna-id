<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $product_id
 * @property string $name
 * @property string|null $summary
 * @property array<int, string>|null $features
 * @property string|null $post_purchase_note
 * @property float $price
 * @property float|null $compare_at_price
 * @property string $delivery_type
 * @property string $platform_type
 * @property string $access_strategy
 * @property bool $requires_license_key
 * @property int $max_activations
 * @property string|null $file_path
 * @property string|null $file_url
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ProductVariation extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'product_id',
        'name',
        'summary',
        'features',
        'post_purchase_note',
        'price',
        'compare_at_price',
        'delivery_type',
        'platform_type',
        'access_strategy',
        'requires_license_key',
        'max_activations',
        'file_path',
        'file_url',
        'is_active',
    ];

    protected $hidden = [
        'file_path',
        'file_url',
    ];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'delivery_type' => 'url',
        'platform_type' => 'gdrive',
        'access_strategy' => 'public_url',
        'requires_license_key' => false,
        'max_activations' => 2,
        'is_active' => true,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'features' => 'array',
            'price' => 'float',
            'compare_at_price' => 'float',
            'requires_license_key' => 'boolean',
            'max_activations' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * @return HasMany<ProductVariationDeliverable, $this>
     */
    public function deliverables(): HasMany
    {
        return $this->hasMany(ProductVariationDeliverable::class)->orderBy('sort_order')->orderBy('id');
    }
}
