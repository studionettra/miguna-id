<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string|null $subtitle
 * @property string $scope
 * @property int|null $estimated_minutes
 * @property array<int, string>|null $requirements
 * @property string|null $intro_html
 * @property array<int, array{label: string, url: string, note?: string|null, is_recommended?: bool}>|null $comparison_blocks
 * @property array<int, array<string, mixed>> $steps
 * @property array<int, array{question: string, answer_html: string}>|null $faqs
 * @property string|null $version_label
 * @property string|null $footer_note
 * @property bool $is_published
 * @property int|null $created_by
 * @property int|null $updated_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ProductGuide extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'title',
        'slug',
        'subtitle',
        'scope',
        'estimated_minutes',
        'requirements',
        'intro_html',
        'comparison_blocks',
        'steps',
        'faqs',
        'version_label',
        'footer_note',
        'is_published',
        'created_by',
        'updated_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'estimated_minutes' => 'integer',
            'requirements' => 'array',
            'comparison_blocks' => 'array',
            'steps' => 'array',
            'faqs' => 'array',
            'is_published' => 'boolean',
        ];
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    /**
     * @return HasMany<ProductVariationDeliverable, $this>
     */
    public function deliverables(): HasMany
    {
        return $this->hasMany(ProductVariationDeliverable::class, 'product_guide_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
