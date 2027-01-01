<?php

namespace App\Http\Controllers;

use App\Models\ShareLink;
use App\Models\ShareLinkClick;
use App\Services\TrafficAttributionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ShareLinkRedirectController extends Controller
{
    public function __invoke(Request $request, string $code, TrafficAttributionService $attribution): RedirectResponse
    {
        $normalizedCode = strtolower(trim($code));
        $shareLink = ShareLink::query()
            ->whereRaw('LOWER(code) = ?', [$normalizedCode])
            ->where('is_active', true)
            ->first();

        if (! $shareLink) {
            abort(404);
        }

        $shouldRecordClick = ! $attribution->isBotUserAgent($request->userAgent())
            && ! ($request->user()?->isStaff() === true);

        if ($shouldRecordClick) {
            $visitorHash = hash(
                'sha256',
                $shareLink->id.'|'.$request->ip().'|'.($request->userAgent() ?? '').'|'.now()->toDateString()
            );

            $alreadyClickedToday = ShareLinkClick::query()
                ->where('share_link_id', $shareLink->id)
                ->where('visitor_hash', $visitorHash)
                ->where('created_at', '>=', now()->startOfDay())
                ->exists();

            $referrer = trim((string) $request->headers->get('referer', ''));
            $referrerHost = $referrer !== '' ? parse_url($referrer, PHP_URL_HOST) : null;

            ShareLinkClick::create([
                'share_link_id' => $shareLink->id,
                'visitor_hash' => $visitorHash,
                'referrer_host' => is_string($referrerHost) ? mb_substr(strtolower($referrerHost), 0, 191) : null,
                'created_at' => now(),
            ]);

            $shareLink->increment('clicks_count');
            if (! $alreadyClickedToday) {
                $shareLink->increment('unique_clicks_count');
            }
        }

        $campaign = $attribution->sanitizeTag($shareLink->promo_name ?: $shareLink->code) ?: $shareLink->code;
        $destinationUrl = $this->appendTrackingParams(
            $shareLink->resolveDestinationUrl(),
            $request,
            $shareLink->platform,
            $shareLink->placement,
            $campaign
        );

        $response = redirect()->away($destinationUrl, 302);
        $response->headers->set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        $rawFbclid = $request->query('fbclid');
        $fbclid = is_string($rawFbclid) ? $attribution->sanitizeClickId($rawFbclid) : null;

        $response->headers->setCookie(
            $attribution->makeCookie([
                'share_link_id' => $shareLink->id,
                'utm_source' => $shareLink->platform,
                'utm_medium' => $shareLink->placement,
                'utm_campaign' => $campaign,
                'fbclid' => $fbclid,
                'fbclid_at_ms' => $fbclid !== null ? (int) round(microtime(true) * 1000) : null,
            ], $request)
        );

        return $response;
    }

    private function appendTrackingParams(
        string $baseDestination,
        Request $request,
        string $platform,
        string $placement,
        string $campaign,
    ): string {
        $parts = parse_url($baseDestination);
        if (! is_array($parts)) {
            return $baseDestination;
        }

        $queryParams = [];
        if (isset($parts['query'])) {
            parse_str($parts['query'], $queryParams);
        }

        $ref = $request->query('ref');
        if (is_string($ref) && trim($ref) !== '') {
            $queryParams['ref'] = trim($ref);
        }

        foreach (['fbclid', 'gclid', 'wbraid', 'gbraid', 'ttclid'] as $clickParam) {
            $rawClick = $request->query($clickParam);
            if (is_string($rawClick) && trim($rawClick) !== '') {
                $queryParams[$clickParam] = mb_substr(trim($rawClick), 0, 255);
            }
        }

        $queryParams['utm_source'] = $platform;
        $queryParams['utm_medium'] = $placement;
        $queryParams['utm_campaign'] = $campaign;

        $scheme = isset($parts['scheme']) ? $parts['scheme'].'://' : '';
        $host = $parts['host'] ?? '';
        $port = isset($parts['port']) ? ':'.$parts['port'] : '';
        $path = $parts['path'] ?? '';
        $fragment = isset($parts['fragment']) ? '#'.$parts['fragment'] : '';

        return $scheme.$host.$port.$path.'?'.http_build_query($queryParams).$fragment;
    }
}
