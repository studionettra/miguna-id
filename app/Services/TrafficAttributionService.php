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
     * Social media & messaging preview fetchers that request Open Graph metadata.
     *
     * @var array<int, string>
     */
    private const SOCIAL_PREVIEW_USER_AGENT_TOKENS = [
        'whatsapp',
        'facebookexternalhit',
        'facebot',
        'meta-externalagent',
        'twitterbot',
        'telegrambot',
        'linkedinbot',
        'slackbot',
        'discordbot',
        'pinterest',
        'applebot',
        'skypeuripreview',
        'viber',
        'line/',
    ];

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
     * @param  array{share_link_id?: int|null, utm_source?: string|null, utm_medium?: string|null, utm_campaign?: string|null, fbclid?: string|null, fbclid_at_ms?: int|null}  $payload
     */
    public function makeCookie(array $payload, Request $request): Cookie
    {
        $fbclid = $this->sanitizeClickId($payload['fbclid'] ?? null);
        $fbclidAtMs = null;
        if ($fbclid !== null) {
            $rawMs = $payload['fbclid_at_ms'] ?? null;
            $fbclidAtMs = (is_int($rawMs) && $rawMs > 0)
                ? $rawMs
                : (int) round(microtime(true) * 1000);
        }

        $normalized = [
            'share_link_id' => isset($payload['share_link_id']) && (int) $payload['share_link_id'] > 0
                ? (int) $payload['share_link_id']
                : null,
            'utm_source' => $this->sanitizeTag($payload['utm_source'] ?? null),
            'utm_medium' => $this->sanitizeTag($payload['utm_medium'] ?? null),
            'utm_campaign' => $this->sanitizeTag($payload['utm_campaign'] ?? null),
            'fbclid' => $fbclid,
            'fbclid_at_ms' => $fbclidAtMs,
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
     * Read and sanitize order-column attribution payload from the incoming request cookie.
     *
     * @return array{share_link_id: ?int, utm_source: ?string, utm_medium: ?string, utm_campaign: ?string}
     */
    public function readFromRequest(Request $request): array
    {
        $decoded = $this->decodeCookie($request);
        if ($decoded === null) {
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
     * Read stored Meta click identifier context from the encrypted attribution cookie.
     *
     * @return array{fbclid: ?string, fbclid_at_ms: ?int}
     */
    public function readClickContextFromRequest(Request $request): array
    {
        $decoded = $this->decodeCookie($request);
        if ($decoded === null) {
            return ['fbclid' => null, 'fbclid_at_ms' => null];
        }

        $fbclid = $this->sanitizeClickId(isset($decoded['fbclid']) && is_string($decoded['fbclid']) ? $decoded['fbclid'] : null);
        $rawMs = $decoded['fbclid_at_ms'] ?? null;
        $fbclidAtMs = is_numeric($rawMs) && (int) $rawMs > 0 ? (int) $rawMs : null;

        if ($fbclid === null || $fbclidAtMs === null) {
            return ['fbclid' => null, 'fbclid_at_ms' => null];
        }

        return [
            'fbclid' => $fbclid,
            'fbclid_at_ms' => $fbclidAtMs,
        ];
    }

    /**
     * Build a Meta-formatted fallback _fbc value from current query fbclid or first-party cookie.
     */
    public function buildFallbackFbc(Request $request): ?string
    {
        $rawQueryFbclid = $request->query('fbclid');
        $queryFbclid = is_string($rawQueryFbclid) ? $this->sanitizeClickId($rawQueryFbclid) : null;
        if ($queryFbclid !== null) {
            return 'fb.1.'.((int) round(microtime(true) * 1000)).'.'.$queryFbclid;
        }

        $clickContext = $this->readClickContextFromRequest($request);
        if ($clickContext['fbclid'] !== null && $clickContext['fbclid_at_ms'] !== null) {
            return 'fb.1.'.$clickContext['fbclid_at_ms'].'.'.$clickContext['fbclid'];
        }

        return null;
    }

    /**
     * Extract Meta Pixel / CAPI and GA4 attribution fields only when cookie consent was granted.
     *
     * @return array{
     *     meta_consent_granted: bool,
     *     meta_fbp: ?string,
     *     meta_fbc: ?string,
     *     ga_client_id: ?string,
     *     meta_client_ip: ?string,
     *     meta_user_agent: ?string
     * }
     */
    public function extractTrackingContext(Request $request, bool $consentGranted): array
    {
        if (! $consentGranted) {
            return [
                'meta_consent_granted' => false,
                'meta_fbp' => null,
                'meta_fbc' => null,
                'ga_client_id' => null,
                'meta_client_ip' => null,
                'meta_user_agent' => null,
            ];
        }

        $rawFbp = $request->cookie('_fbp');
        $rawFbc = $request->cookie('_fbc');
        $fbp = is_string($rawFbp) ? trim($rawFbp) : '';
        $fbc = is_string($rawFbc) ? trim($rawFbc) : '';

        if ($fbc === '') {
            $fbc = (string) ($this->buildFallbackFbc($request) ?? '');
        }

        $userAgent = trim((string) ($request->userAgent() ?? ''));

        return [
            'meta_consent_granted' => true,
            'meta_fbp' => $fbp !== '' ? mb_substr($fbp, 0, 255) : null,
            'meta_fbc' => $fbc !== '' ? mb_substr($fbc, 0, 255) : null,
            'ga_client_id' => $this->extractGaClientId($request),
            'meta_client_ip' => $request->ip(),
            'meta_user_agent' => $userAgent !== '' ? mb_substr($userAgent, 0, 1000) : null,
        ];
    }

    /**
     * Sanitize ad click identifiers (fbclid, gclid, wbraid, gbraid, ttclid).
     */
    public function sanitizeClickId(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        $cleaned = preg_replace('/[^A-Za-z0-9._-]+/', '', $trimmed) ?? '';
        if ($cleaned === '') {
            return null;
        }

        return mb_substr($cleaned, 0, 200);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function decodeCookie(Request $request): ?array
    {
        $raw = $request->cookie(self::COOKIE_NAME);
        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : null;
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

        if ($this->isSocialPreviewCrawler($normalized)) {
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
     * Detect social media and chat link-preview crawlers (WhatsApp, Facebook, X, Telegram, etc.).
     */
    public function isSocialPreviewCrawler(?string $userAgent): bool
    {
        $normalized = strtolower(trim((string) $userAgent));
        if ($normalized === '') {
            return false;
        }

        foreach (self::SOCIAL_PREVIEW_USER_AGENT_TOKENS as $token) {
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
