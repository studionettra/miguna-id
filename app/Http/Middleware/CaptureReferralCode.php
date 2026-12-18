<?php

namespace App\Http\Middleware;

use App\Services\ReferralService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CaptureReferralCode
{
    public function __construct(
        private readonly ReferralService $referralService,
    ) {}

    /**
     * Capture ?ref=CODE query parameter and persist it in a cookie for checkout attribution.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $rawCode = $request->query('ref');
        if (! is_string($rawCode) || trim($rawCode) === '') {
            return $response;
        }

        $config = $this->referralService->getConfig();
        if (! $config['enabled']) {
            return $response;
        }

        $referrer = $this->referralService->findReferrerByCode($rawCode);
        if (! $referrer || ! $referrer->referral_code) {
            return $response;
        }

        // Do not overwrite cookie if the authenticated user is clicking their own link
        if ($request->user() && $request->user()->id === $referrer->id) {
            return $response;
        }

        $minutes = $config['cookie_days'] * 24 * 60;

        $response->headers->setCookie(
            cookie(
                ReferralService::COOKIE_NAME,
                $referrer->referral_code,
                $minutes,
                '/',
                null,
                $request->isSecure(),
                false,
                false,
                'Lax'
            )
        );

        return $response;
    }
}
