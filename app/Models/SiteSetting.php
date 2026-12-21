<?php

namespace App\Models;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

class SiteSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'group',
        'type',
    ];

    /**
     * Get a setting value by key.
     * Caches the database lookup forever until it is updated, without freezing dynamic defaults.
     */
    public static function get(string $key, mixed $default = null): mixed
    {
        /** @var array{found: bool, value: string|null} $cached */
        $cached = Cache::rememberForever("site_setting.{$key}", function () use ($key): array {
            $setting = self::where('key', $key)->first();

            return [
                'found' => $setting !== null,
                'value' => $setting?->value,
            ];
        });

        if ($cached['found']) {
            return $cached['value'];
        }

        return $default;
    }

    /**
     * Set a setting value by key.
     */
    public static function set(string $key, mixed $value, string $group = 'general', string $type = 'text'): self
    {
        $setting = self::updateOrCreate(
            ['key' => $key],
            [
                'value' => $value,
                'group' => $group,
                'type' => $type,
            ]
        );

        Cache::forget("site_setting.{$key}");

        return $setting;
    }

    /**
     * Get a JSON setting value decoded as an associative array with fallback default.
     *
     * @param  array<string, mixed>  $default
     * @return array<string, mixed>
     */
    public static function getJson(string $key, array $default = []): array
    {
        $raw = self::get($key);

        if (is_array($raw)) {
            return $raw;
        }

        if (! is_string($raw) || trim($raw) === '') {
            return $default;
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : $default;
    }

    /**
     * Encode and store an array as a JSON setting value.
     *
     * @param  array<string, mixed>  $value
     */
    public static function setJson(string $key, array $value, string $group = 'general'): self
    {
        return self::set(
            $key,
            json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}',
            $group,
            'json'
        );
    }

    /**
     * Encrypt and store a sensitive setting value.
     */
    public static function setSecret(string $key, ?string $value, string $group = 'general'): self
    {
        $trimmed = trim((string) ($value ?? ''));
        $stored = $trimmed === '' ? '' : Crypt::encryptString($trimmed);

        return self::set($key, $stored, $group, 'secret');
    }

    /**
     * Retrieve and decrypt a sensitive setting value, with plain-text fallback for legacy records.
     */
    public static function getSecret(string $key, ?string $default = null): string
    {
        $raw = self::get($key);

        if (! is_string($raw) || trim($raw) === '') {
            return (string) ($default ?? '');
        }

        $trimmed = trim($raw);

        try {
            return trim(Crypt::decryptString($trimmed));
        } catch (DecryptException) {
            if (self::looksLikeEncryptedPayload($trimmed)) {
                Log::warning('Failed to decrypt encrypted SiteSetting secret.', [
                    'key' => $key,
                ]);

                return (string) ($default ?? '');
            }

            return $trimmed;
        }
    }

    private static function looksLikeEncryptedPayload(string $value): bool
    {
        $decoded = base64_decode($value, true);
        if (! is_string($decoded) || $decoded === '') {
            return false;
        }

        $payload = json_decode($decoded, true);

        return is_array($payload)
            && isset($payload['iv'], $payload['value'], $payload['mac'])
            && is_string($payload['iv'])
            && is_string($payload['value'])
            && is_string($payload['mac']);
    }

    /**
     * Remove a setting by key and invalidate its cache.
     */
    public static function forget(string $key): void
    {
        self::where('key', $key)->first()?->delete();
        Cache::forget("site_setting.{$key}");
    }

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::saved(function ($setting) {
            Cache::forget("site_setting.{$setting->key}");
        });

        static::deleted(function ($setting) {
            Cache::forget("site_setting.{$setting->key}");
        });
    }
}
