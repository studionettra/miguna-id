<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Translation\PotentiallyTranslatedString;

class TurnstileRule implements ValidationRule
{
    /**
     * Determine whether Turnstile verification must be enforced for the current environment.
     * In production, Turnstile is always required (fail-closed if misconfigured).
     */
    public static function isRequired(): bool
    {
        if (app()->isProduction()) {
            return true;
        }

        return ! app()->environment('testing') && filled(config('services.turnstile.secret_key'));
    }

    /**
     * Run the validation rule.
     *
     * @param  Closure(string): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $secretKey = config('services.turnstile.secret_key');

        if (empty($secretKey)) {
            if (app()->isProduction()) {
                Log::critical('Turnstile secret key is missing in production environment.');
                $fail('Verifikasi keamanan sedang tidak tersedia. Silakan hubungi administrator.');
            }

            return;
        }

        if (app()->environment('testing')) {
            return;
        }

        if (empty($value) || ! is_string($value)) {
            $fail('Verifikasi Turnstile diperlukan.');

            return;
        }

        try {
            $response = Http::timeout(5)
                ->asForm()
                ->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                    'secret' => $secretKey,
                    'response' => $value,
                    'remoteip' => request()->ip(),
                ]);

            if (! $response->successful() || ! $response->json('success')) {
                $fail('Verifikasi Turnstile gagal. Silakan coba lagi.');
            }
        } catch (\Throwable $e) {
            Log::warning('Turnstile verification request failed', [
                'error' => $e->getMessage(),
            ]);
            $fail('Verifikasi Turnstile gagal dihubungi. Silakan coba lagi.');
        }
    }
}
