<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $share_link_id
 * @property string $visitor_hash
 * @property string|null $referrer_host
 * @property Carbon|null $created_at
 */
class ShareLinkClick extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'share_link_id',
        'visitor_hash',
        'referrer_host',
        'created_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'share_link_id' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ShareLink, $this>
     */
    public function shareLink(): BelongsTo
    {
        return $this->belongsTo(ShareLink::class);
    }
}
