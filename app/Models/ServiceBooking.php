<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $order_item_id
 * @property int|null $user_id
 * @property Carbon $starts_at
 * @property Carbon $ends_at
 * @property string $timezone
 * @property string $status
 * @property int $reschedule_sequence
 * @property int $reschedule_count
 * @property string|null $customer_note
 * @property string|null $cancelled_by
 * @property string|null $google_event_id
 * @property Carbon|null $google_synced_at
 * @property-read OrderItem|null $orderItem
 * @property-read User|null $user
 */
class ServiceBooking extends Model
{
    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_RESCHEDULED = 'rescheduled';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_COMPLETED = 'completed';

    protected $fillable = [
        'order_item_id',
        'user_id',
        'starts_at',
        'ends_at',
        'timezone',
        'status',
        'reschedule_sequence',
        'reschedule_count',
        'customer_note',
        'cancelled_by',
        'google_event_id',
        'google_synced_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'reschedule_sequence' => 'integer',
            'reschedule_count' => 'integer',
            'google_synced_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<OrderItem, $this>
     */
    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_CONFIRMED);
    }
}
