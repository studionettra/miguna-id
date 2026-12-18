<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $order_id
 * @property int|null $order_item_id
 * @property int|null $entitlement_id
 * @property int|null $user_id
 * @property int $product_id
 * @property int $product_variation_id
 * @property string $license_key
 * @property int $max_activations
 * @property array<int, string>|null $bound_instances
 * @property Carbon|null $last_verified_at
 * @property Carbon|null $revoked_at
 * @property-read bool $is_active
 * @property-read int $activations_count
 */
class License extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $appends = [
        'is_active',
        'activations_count',
    ];

    protected $fillable = [
        'order_id',
        'order_item_id',
        'entitlement_id',
        'user_id',
        'product_id',
        'product_variation_id',
        'license_key',
        'max_activations',
        'bound_instances',
        'last_verified_at',
        'revoked_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'max_activations' => 'integer',
            'bound_instances' => 'array',
            'last_verified_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<OrderItem, $this>
     */
    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }

    /**
     * @return BelongsTo<Entitlement, $this>
     */
    public function entitlement(): BelongsTo
    {
        return $this->belongsTo(Entitlement::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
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
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('revoked_at');
    }

    public function isCurrentlyActive(): bool
    {
        return $this->revoked_at === null;
    }

    public function getIsActiveAttribute(): bool
    {
        return $this->isCurrentlyActive();
    }

    public function getActivationsCountAttribute(): int
    {
        return is_array($this->bound_instances) ? count($this->bound_instances) : 0;
    }
}
