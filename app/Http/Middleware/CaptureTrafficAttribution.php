<?php

namespace App\Http\Middleware;

use App\Services\TrafficAttributionService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CaptureTrafficAttribution
{
    public function __construct(
        private readonly TrafficAttributionService $attributionService,
    ) {}

    /**
     * Persist incoming campaign source parameters in a 30-day cookie for order attribution.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (! $request->isMethod('GET') || $request->is('go/*', 'admin', 'admin/*')) {
            return $response;
        }

        $rawSource = $request->query('utm_source');
        $source = is_string($rawSource) ? $this->attributionService->sanitizeTag($rawSource) : null;

        $rawFbclid = $request->query('fbclid');
        $incomingFbclid = is_string($rawFbclid) ? $this->attributionService->sanitizeClickId($rawFbclid) : null;

        $hasGoogleClickId = false;
        foreach (['gclid', 'wbraid', 'gbraid'] as $googleParam) {
            $rawGoogleClick = $request->query($googleParam);
            if (is_string($rawGoogleClick) && $this->attributionService->sanitizeClickId($rawGoogleClick) !== null) {
                $hasGoogleClickId = true;
                break;
            }
        }

        if ($source === null && $incomingFbclid === null && ! $hasGoogleClickId) {
            return $response;
        }

        $rawMedium = $request->query('utm_medium');
        $rawCampaign = $request->query('utm_campaign');
        $medium = $this->attributionService->sanitizeTag(is_string($rawMedium) ? $rawMedium : null);
        $campaign = $this->attributionService->sanitizeTag(is_string($rawCampaign) ? $rawCampaign : null);

        if ($source === null) {
            if ($incomingFbclid !== null) {
                $source = 'meta_ads';
                $medium = $medium ?: 'cpc';
            } elseif ($hasGoogleClickId) {
                $source = 'google_ads';
                $medium = $medium ?: 'cpc';
            }
        }

        $existing = $this->attributionService->readFromRequest($request);
        $existingClick = $this->attributionService->readClickContextFromRequest($request);
        $shareLinkId = null;

        if (
            $existing['share_link_id'] !== null
            && $existing['utm_source'] === $source
            && $existing['utm_medium'] === $medium
            && $existing['utm_campaign'] === $campaign
        ) {
            $shareLinkId = $existing['share_link_id'];
        }

        $fbclid = $incomingFbclid ?? $existingClick['fbclid'];
        $fbclidAtMs = $incomingFbclid !== null
            ? (int) round(microtime(true) * 1000)
            : $existingClick['fbclid_at_ms'];

        $response->headers->setCookie(
            $this->attributionService->makeCookie([
                'share_link_id' => $shareLinkId,
                'utm_source' => $source,
                'utm_medium' => $medium,
                'utm_campaign' => $campaign,
                'fbclid' => $fbclid,
                'fbclid_at_ms' => $fbclidAtMs,
            ], $request)
        );

        return $response;
    }
}
