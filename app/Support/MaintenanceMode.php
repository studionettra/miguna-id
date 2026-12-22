<?php

namespace App\Support;

use App\Models\SiteSetting;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class MaintenanceMode
{
    public const PREVIEW_COOKIE_NAME = 'miguna_maintenance_preview';

    public const PREVIEW_COOKIE_TTL_MINUTES = 240;

    public const PREVIEW_QUERY_PARAM = 'preview_access';

    public const EXIT_PREVIEW_QUERY_PARAM = 'exit_preview';

    public const PREVIEW_TOKEN_KEY = 'maintenance_preview_token';

    public const DISPLAY_TIMEZONE = 'Asia/Jakarta';

    /**
     * Mapping between public keys and persisted SiteSetting keys.
     *
     * @var array<string, string>
     */
    public const SETTING_KEYS = [
        'enabled' => 'maintenance_enabled',
        'title' => 'maintenance_title',
        'message' => 'maintenance_message',
        'eta' => 'maintenance_eta',
    ];

    /**
     * Return default Indonesian copy for the maintenance/coming-soon screen.
     *
     * @return array{title: string, message: string}
     */
    public static function defaults(): array
    {
        return [
            'title' => 'Sesuatu yang baru, segera hadir.',
            'message' => 'Website Miguna sedang dalam tahap persiapan peluncuran dan pemeliharaan sistem. Kami akan segera hadir kembali untuk Anda.',
        ];
    }

    /**
     * Determine whether application-level storefront maintenance mode is active.
     */
    public static function isEnabled(): bool
    {
        if ((bool) config('app.maintenance.force_off', false)) {
            return false;
        }

        if (! Schema::hasTable('site_settings')) {
            return false;
        }

        return filter_var(
            SiteSetting::get(self::SETTING_KEYS['enabled'], '0'),
            FILTER_VALIDATE_BOOLEAN
        );
    }

    /**
     * Return raw values stored in site_settings for admin form hydration.
     *
     * @return array{maintenance_enabled: bool, maintenance_title: string, maintenance_message: string, maintenance_eta: string}
     */
    public static function getRaw(): array
    {
        if (! Schema::hasTable('site_settings')) {
            return [
                'maintenance_enabled' => false,
                'maintenance_title' => '',
                'maintenance_message' => '',
                'maintenance_eta' => '',
            ];
        }

        $rawEta = trim((string) (SiteSetting::get(self::SETTING_KEYS['eta'], '') ?: ''));
        $formattedEta = '';
        if ($rawEta !== '') {
            $parsedEta = self::parseEta($rawEta);
            if ($parsedEta !== null) {
                $formattedEta = $parsedEta->format('Y-m-d\TH:i');
            }
        }

        return [
            'maintenance_enabled' => filter_var(
                SiteSetting::get(self::SETTING_KEYS['enabled'], '0'),
                FILTER_VALIDATE_BOOLEAN
            ),
            'maintenance_title' => trim((string) (SiteSetting::get(self::SETTING_KEYS['title'], '') ?: '')),
            'maintenance_message' => trim((string) (SiteSetting::get(self::SETTING_KEYS['message'], '') ?: '')),
            'maintenance_eta' => $formattedEta,
        ];
    }

    /**
     * Resolve effective maintenance state and copy with defaults.
     *
     * @return array{enabled: bool, title: string, message: string, eta: string|null, eta_iso: string|null, eta_formatted: string|null}
     */
    public static function resolve(): array
    {
        $defaults = self::defaults();
        $raw = self::getRaw();

        $parsedEta = $raw['maintenance_eta'] !== ''
            ? self::parseEta($raw['maintenance_eta'])
            : null;

        $etaFormatted = null;
        if ($parsedEta !== null) {
            $localizedEta = $parsedEta->locale('id');
            $etaFormatted = ($localizedEta instanceof CarbonImmutable ? $localizedEta : $parsedEta)
                ->translatedFormat('d F Y, H:i').' WIB';
        }

        return [
            'enabled' => self::isEnabled(),
            'title' => $raw['maintenance_title'] !== '' ? $raw['maintenance_title'] : $defaults['title'],
            'message' => $raw['maintenance_message'] !== '' ? $raw['maintenance_message'] : $defaults['message'],
            'eta' => $parsedEta?->format('Y-m-d\TH:i'),
            'eta_iso' => $parsedEta?->toIso8601String(),
            'eta_formatted' => $etaFormatted,
        ];
    }

    /**
     * Retrieve the stored preview bypass token (empty string if none).
     */
    public static function getPreviewToken(): string
    {
        if (! Schema::hasTable('site_settings')) {
            return '';
        }

        return trim(SiteSetting::getSecret(self::PREVIEW_TOKEN_KEY, ''));
    }

    /**
     * Ensure a preview bypass token exists and return it.
     */
    public static function ensurePreviewToken(): string
    {
        $existing = self::getPreviewToken();
        if ($existing !== '') {
            return $existing;
        }

        return self::rotatePreviewToken();
    }

    /**
     * Generate and persist a new cryptographically secure preview bypass token.
     */
    public static function rotatePreviewToken(): string
    {
        $token = bin2hex(random_bytes(24));

        if (Schema::hasTable('site_settings')) {
            SiteSetting::setSecret(self::PREVIEW_TOKEN_KEY, $token, 'maintenance');
        }

        return $token;
    }

    /**
     * Constant-time verification of a preview bypass token.
     */
    public static function verifyPreviewToken(?string $candidate): bool
    {
        $expected = self::getPreviewToken();
        if ($expected === '' || ! is_string($candidate)) {
            return false;
        }

        $trimmed = trim($candidate);
        if ($trimmed === '') {
            return false;
        }

        return hash_equals($expected, $trimmed);
    }

    /**
     * Check whether the incoming request carries a valid encrypted preview bypass cookie.
     */
    public static function hasValidPreviewCookie(Request $request): bool
    {
        $cookieValue = $request->cookie(self::PREVIEW_COOKIE_NAME);

        return is_string($cookieValue) && self::verifyPreviewToken($cookieValue);
    }

    /**
     * Build the full preview bypass URL for the storefront root.
     */
    public static function buildPreviewUrl(?string $token = null): ?string
    {
        $resolvedToken = $token !== null ? trim($token) : self::getPreviewToken();
        if ($resolvedToken === '') {
            return null;
        }

        $baseUrl = rtrim((string) config('app.url', ''), '/');
        if ($baseUrl === '') {
            $baseUrl = rtrim(url('/'), '/');
        }

        return $baseUrl.'/?'.http_build_query([
            self::PREVIEW_QUERY_PARAM => $resolvedToken,
        ]);
    }

    /**
     * Build the Retry-After HTTP header value (RFC 7231 HTTP-date when ETA is in the future, otherwise 3600 seconds).
     */
    public static function retryAfterHeaderValue(): string
    {
        $raw = self::getRaw();
        if ($raw['maintenance_eta'] !== '') {
            $parsed = self::parseEta($raw['maintenance_eta']);
            if ($parsed !== null && $parsed->isFuture()) {
                return $parsed->utc()->format('D, d M Y H:i:s').' GMT';
            }
        }

        return '3600';
    }

    /**
     * Enable maintenance mode and optionally update its display metadata.
     */
    public static function enable(?string $title = null, ?string $message = null, ?string $eta = null): void
    {
        SiteSetting::set(self::SETTING_KEYS['enabled'], '1', 'maintenance', 'boolean');

        if ($title !== null) {
            SiteSetting::set(self::SETTING_KEYS['title'], trim($title), 'maintenance');
        }

        if ($message !== null) {
            SiteSetting::set(self::SETTING_KEYS['message'], trim($message), 'maintenance');
        }

        if ($eta !== null) {
            $trimmedEta = trim($eta);
            $parsedEta = $trimmedEta !== '' ? self::parseEta($trimmedEta) : null;
            SiteSetting::set(
                self::SETTING_KEYS['eta'],
                $parsedEta !== null ? $parsedEta->format('Y-m-d\TH:i') : '',
                'maintenance'
            );
        }

        self::ensurePreviewToken();
    }

    /**
     * Disable maintenance mode.
     */
    public static function disable(): void
    {
        SiteSetting::set(self::SETTING_KEYS['enabled'], '0', 'maintenance', 'boolean');
    }

    /**
     * Parse an ETA date/time string in Asia/Jakarta timezone.
     */
    public static function parseEta(string $value): ?CarbonImmutable
    {
        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        try {
            return CarbonImmutable::parse($trimmed, self::DISPLAY_TIMEZONE)->setTimezone(self::DISPLAY_TIMEZONE);
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Attach strict anti-CDN-cache headers while maintenance mode is active.
     *
     * @template TResponse of Response
     *
     * @param  TResponse  $response
     * @return TResponse
     */
    public static function applyNoCacheHeaders(Response $response): Response
    {
        $response->headers->set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');

        $existingVary = trim((string) $response->headers->get('Vary', ''));
        if ($existingVary === '') {
            $response->headers->set('Vary', 'Cookie');
        } elseif (! str_contains(strtolower($existingVary), 'cookie')) {
            $response->headers->set('Vary', $existingVary.', Cookie');
        }

        return $response;
    }
}
