<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $event_type
 * @property int|null $product_id
 * @property int|null $order_id
 * @property int|null $user_id
 * @property string|null $session_hash
 * @property Carbon|null $created_at
 */
class FunnelEvent extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'event_type',
        'product_id',
        'order_id',
        'user_id',
        'session_hash',
        'created_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }
}
