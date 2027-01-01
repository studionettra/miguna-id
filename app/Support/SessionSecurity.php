<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class SessionSecurity
{
    /**
     * Route patterns where third-party analytics scripts and token-bearing canonical URLs must be suppressed.
     *
     * @var array<int, string>
     */
    private const SENSITIVE_TELEMETRY_PATTERNS = [
        'reset-password',
        'reset-password/*',
        'forgot-password',
        'two-factor-challenge',
        'email/verify',
        'email/verify/*',
        'user/confirm-password',
        'checkout/*/status/*',
        'admin',
        'admin/*',
        'settings',
        'settings/*',
        'member',
        'member/*',
    ];

    public static function isSensitiveTelemetryRequest(?Request $request): bool
    {
        if (! $request) {
            return false;
        }

        if ($request->is('checkout/*/status') && $request->filled('token')) {
            return true;
        }

        return $request->is(...self::SENSITIVE_TELEMETRY_PATTERNS);
    }

    /**
     * Rotate remember_token and delete active database sessions for the given user.
     */
    public static function invalidateUserSessions(User $user, ?string $exceptSessionId = null, bool $rotateRememberToken = true): void
    {
        if ($rotateRememberToken) {
            $user->forceFill([
                'remember_token' => Str::random(60),
            ])->save();
        }

        if (config('session.driver') !== 'database') {
            return;
        }

        $table = (string) config('session.table', 'sessions');
        if ($table === '' || ! Schema::hasTable($table)) {
            return;
        }

        $query = DB::table($table)->where('user_id', $user->id);

        if ($exceptSessionId !== null && $exceptSessionId !== '') {
            $query->where('id', '!=', $exceptSessionId);
        }

        $query->delete();
    }

    /**
     * Redact sensitive query parameters such as access_token from transport error messages.
     */
    public static function sanitizeErrorMessage(string $message): string
    {
        $sanitized = preg_replace('/([?&](?:access_token|token|api_key|key|secret)=)[^&\s"\']+/i', '$1[REDACTED]', $message);

        return is_string($sanitized) ? $sanitized : $message;
    }
}
