<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $provider
 * @property string $event_type
 * @property string|null $external_id
 * @property string|null $request_id
 * @property array<string, mixed>|null $payload
 * @property string $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class PaymentWebhookEvent extends Model
{
    protected $fillable = [
        'provider',
        'event_type',
        'external_id',
        'request_id',
        'payload',
        'status',
    ];

    protected $casts = [
        'payload' => 'array',
    ];
}
