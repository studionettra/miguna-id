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
        if (! is_string($rawSource) || trim($rawSource) === '') {
            return $response;
        }

        $source = $this->attributionService->sanitizeTag($rawSource);
        if ($source === null) {
            return $response;
        }

        $rawMedium = $request->query('utm_medium');
        $rawCampaign = $request->query('utm_campaign');
        $medium = $this->attributionService->sanitizeTag(is_string($rawMedium) ? $rawMedium : null);
        $campaign = $this->attributionService->sanitizeTag(is_string($rawCampaign) ? $rawCampaign : null);

        $existing = $this->attributionService->readFromRequest($request);
        $shareLinkId = null;

        if (
            $existing['share_link_id'] !== null
            && $existing['utm_source'] === $source
            && $existing['utm_medium'] === $medium
            && $existing['utm_campaign'] === $campaign
        ) {
            $shareLinkId = $existing['share_link_id'];
        }

        $response->headers->setCookie(
            $this->attributionService->makeCookie([
                'share_link_id' => $shareLinkId,
                'utm_source' => $source,
                'utm_medium' => $medium,
                'utm_campaign' => $campaign,
            ], $request)
        );

        return $response;
    }
}
