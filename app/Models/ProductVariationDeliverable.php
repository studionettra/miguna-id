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
 * @property int $product_variation_id
 * @property string $type
 * @property string $label
 * @property string|null $description
 * @property string|null $target_url
 * @property int|null $product_guide_id
 * @property string|null $file_path
 * @property string|null $file_original_name
 * @property int|null $file_size_bytes
 * @property string|null $booking_channel
 * @property string|null $booking_instructions
 * @property int $sort_order
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read ProductVariation|null $variation
 * @property-read ProductGuide|null $guide
 */
class ProductVariationDeliverable extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    public const TYPE_URL = 'url';

    public const TYPE_GUIDE = 'guide';

    public const TYPE_PRIVATE_FILE = 'private_file';

    public const TYPE_BOOKING = 'booking';

    /**
     * @var array<int, string>
     */
    public const TYPES = [
        self::TYPE_URL,
        self::TYPE_GUIDE,
        self::TYPE_PRIVATE_FILE,
        self::TYPE_BOOKING,
    ];

    /**
     * @var array<int, string>
     */
    public const BOOKING_CHANNELS = [
        'ticket',
        'whatsapp',
        'external_url',
    ];

    protected $fillable = [
        'product_variation_id',
        'type',
        'label',
        'description',
        'target_url',
        'product_guide_id',
        'file_path',
        'file_original_name',
        'file_size_bytes',
        'booking_channel',
        'booking_instructions',
        'sort_order',
        'is_active',
    ];

    protected $hidden = [
        'target_url',
        'file_path',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'file_size_bytes' => 'integer',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * @return BelongsTo<ProductVariation, $this>
     */
    public function variation(): BelongsTo
    {
        return $this->belongsTo(ProductVariation::class, 'product_variation_id');
    }

    /**
     * @return BelongsTo<ProductGuide, $this>
     */
    public function guide(): BelongsTo
    {
        return $this->belongsTo(ProductGuide::class, 'product_guide_id');
    }
}
