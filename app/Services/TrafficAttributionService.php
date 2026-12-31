<?php

namespace App\Services;

use App\Models\ShareLink;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Cookie;

class TrafficAttributionService
{
    public const COOKIE_NAME = 'miguna_attribution';

    public const COOKIE_DAYS = 30;

    /**
     * @var array<int, string>
     */
    private const BOT_USER_AGENT_TOKENS = [
        'whatsapp',
        'facebookexternalhit',
        'facebot',
        'twitterbot',
        'telegrambot',
        'linkedinbot',
        'slackbot',
        'discordbot',
        'googlebot',
        'bingbot',
        'yandex',
        'baiduspider',
        'duckduckbot',
        'applebot',
        'pinterest',
        'headlesschrome',
        'curl/',
        'wget/',
        'python-requests',
        'go-http-client',
        'crawler',
        'spider',
        'preview',
        'bot/',
        ' bot',
    ];

    /**
     * Build an encrypted attribution cookie storing first-party campaign source for 30 days.
     *
     * @param  array{share_link_id?: int|null, utm_source?: string|null, utm_medium?: string|null, utm_campaign?: string|null}  $payload
     */
    public function makeCookie(array $payload, Request $request): Cookie
    {
        $normalized = [
            'share_link_id' => isset($payload['share_link_id']) && (int) $payload['share_link_id'] > 0
                ? (int) $payload['share_link_id']
                : null,
            'utm_source' => $this->sanitizeTag($payload['utm_source'] ?? null),
            'utm_medium' => $this->sanitizeTag($payload['utm_medium'] ?? null),
            'utm_campaign' => $this->sanitizeTag($payload['utm_campaign'] ?? null),
        ];

        $minutes = self::COOKIE_DAYS * 24 * 60;

        return cookie(
            self::COOKIE_NAME,
            json_encode($normalized, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}',
            $minutes,
            '/',
            null,
            $request->isSecure(),
            true,
            false,
            'Lax'
        );
    }

    /**
     * Read and sanitize attribution payload from the incoming request cookie.
     *
     * @return array{share_link_id: ?int, utm_source: ?string, utm_medium: ?string, utm_campaign: ?string}
     */
    public function readFromRequest(Request $request): array
    {
        $raw = $request->cookie(self::COOKIE_NAME);
        if (! is_string($raw) || trim($raw) === '') {
            return $this->emptyAttribution();
        }

        $decoded = json_decode($raw, true);
        if (! is_array($decoded)) {
            return $this->emptyAttribution();
        }

        $shareLinkId = isset($decoded['share_link_id']) && (int) $decoded['share_link_id'] > 0
            ? (int) $decoded['share_link_id']
            : null;

        if ($shareLinkId !== null && Schema::hasTable('share_links') && ! ShareLink::query()->whereKey($shareLinkId)->exists()) {
            $shareLinkId = null;
        }

        return [
            'share_link_id' => $shareLinkId,
            'utm_source' => $this->sanitizeTag(isset($decoded['utm_source']) && is_string($decoded['utm_source']) ? $decoded['utm_source'] : null),
            'utm_medium' => $this->sanitizeTag(isset($decoded['utm_medium']) && is_string($decoded['utm_medium']) ? $decoded['utm_medium'] : null),
            'utm_campaign' => $this->sanitizeTag(isset($decoded['utm_campaign']) && is_string($decoded['utm_campaign']) ? $decoded['utm_campaign'] : null),
        ];
    }

    /**
     * Normalize UTM tag values to safe lowercase strings capped at 100 characters.
     */
    public function sanitizeTag(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = strtolower(trim($value));
        if ($trimmed === '') {
            return null;
        }

        $cleaned = preg_replace('/[^a-z0-9._-]+/', '_', $trimmed) ?? '';
        $cleaned = trim($cleaned, '_.-');
        if ($cleaned === '') {
            return null;
        }

        return mb_substr($cleaned, 0, 100);
    }

    /**
     * Extract GA4 client_id from Google's plain _ga cookie (e.g. GA1.1.1234567890.1678901234).
     */
    public function extractGaClientId(Request $request): ?string
    {
        $raw = $request->cookie('_ga');
        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }

        $trimmed = trim($raw);
        if (preg_match('/^GA\d+\.\d+\.(\d+\.\d+)$/', $trimmed, $matches) === 1) {
            return mb_substr($matches[1], 0, 100);
        }

        if (preg_match('/^\d+\.\d+$/', $trimmed) === 1) {
            return mb_substr($trimmed, 0, 100);
        }

        return null;
    }

    /**
     * Detect link preview fetchers and crawlers so share previews do not inflate click counts.
     */
    public function isBotUserAgent(?string $userAgent): bool
    {
        $normalized = strtolower(trim((string) $userAgent));
        if ($normalized === '') {
            return true;
        }

        foreach (self::BOT_USER_AGENT_TOKENS as $token) {
            if (str_contains($normalized, $token)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array{share_link_id: null, utm_source: null, utm_medium: null, utm_campaign: null}
     */
    private function emptyAttribution(): array
    {
        return [
            'share_link_id' => null,
            'utm_source' => null,
            'utm_medium' => null,
            'utm_campaign' => null,
        ];
    }
}
