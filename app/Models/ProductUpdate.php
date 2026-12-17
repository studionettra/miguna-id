<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ProductUpdate extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'version',
        'changelog',
        'email_message',
        'notify_users',
        'is_notified',
        'published_at',
    ];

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

    public function scopePublished(Builder $query): Builder
    {
        return $query->whereNotNull('published_at')
            ->where('published_at', '<=', now());
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}
