<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $day_of_week
 * @property string $start_time
 * @property string $end_time
 * @property int $slot_duration_minutes
 * @property int $buffer_minutes
 * @property int $max_concurrent_bookings
 * @property bool $is_active
 */
class BookingAvailabilityRule extends Model
{
    protected $fillable = [
        'day_of_week',
        'start_time',
        'end_time',
        'slot_duration_minutes',
        'buffer_minutes',
        'max_concurrent_bookings',
        'is_active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'day_of_week' => 'integer',
            'slot_duration_minutes' => 'integer',
            'buffer_minutes' => 'integer',
            'max_concurrent_bookings' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
