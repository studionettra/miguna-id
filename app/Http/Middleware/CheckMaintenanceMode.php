<?php

namespace App\Http\Middleware;

use App\Models\SiteSetting;
use App\Support\MaintenanceMode;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    /**
     * Route patterns allowed through while storefront maintenance mode is enabled.
     * Registration and Google OAuth are intentionally excluded so guests cannot sign up pre-launch.
     *
     * @var array<int, string>
     */
    private const WHITELIST_PATTERNS = [
        'login',
        'logout',
        'two-factor-challenge',
        'forgot-password',
        'reset-password',
        'reset-password/*',
        'user/confirm-password',
        'user/confirmed-password-status',
        'admin',
        'admin/*',
        'up',
        'webhook/doku',
        'api/licenses/verify',
        'api/licenses/deactivate',
        'robots.txt',
    ];

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! MaintenanceMode::isEnabled()) {
            return $next($request);
        }

        if ($request->isMethodSafe() && $request->boolean(MaintenanceMode::EXIT_PREVIEW_QUERY_PARAM)) {
            $cleanUrl = $this->buildCleanUrl($request, [
                MaintenanceMode::EXIT_PREVIEW_QUERY_PARAM,
                MaintenanceMode::PREVIEW_QUERY_PARAM,
            ]);

            $response = redirect()->to($cleanUrl)->withCookie(
                Cookie::forget(
                    MaintenanceMode::PREVIEW_COOKIE_NAME,
                    '/',
                    config('session.domain'),
                )
            );

            return MaintenanceMode::applyNoCacheHeaders($response);
        }

        if ($request->isMethodSafe() && $request->query->has(MaintenanceMode::PREVIEW_QUERY_PARAM)) {
            $candidateToken = $request->query(MaintenanceMode::PREVIEW_QUERY_PARAM);
            if (is_string($candidateToken) && MaintenanceMode::verifyPreviewToken($candidateToken)) {
                $cleanUrl = $this->buildCleanUrl($request, [
                    MaintenanceMode::PREVIEW_QUERY_PARAM,
                ]);

                $cookie = cookie(
                    name: MaintenanceMode::PREVIEW_COOKIE_NAME,
                    value: trim($candidateToken),
                    minutes: MaintenanceMode::PREVIEW_COOKIE_TTL_MINUTES,
                    path: '/',
                    domain: config('session.domain'),
                    secure: $request->isSecure() || (bool) config('session.secure', false),
                    httpOnly: true,
                    raw: false,
                    sameSite: (string) (config('session.same_site') ?: 'lax'),
                );

                return MaintenanceMode::applyNoCacheHeaders(
                    redirect()->to($cleanUrl)->withCookie($cookie)
                );
            }
        }

        $isStaff = $request->user()?->isStaff() === true;
        $hasPreviewCookie = ! $isStaff && MaintenanceMode::hasValidPreviewCookie($request);

        if ($this->isWhitelisted($request) || $isStaff || $hasPreviewCookie) {
            $response = $next($request);

            return MaintenanceMode::applyNoCacheHeaders($response);
        }

        $retryAfter = MaintenanceMode::retryAfterHeaderValue();

        if ($request->inertia()) {
            return MaintenanceMode::applyNoCacheHeaders(
                Inertia::location($request->fullUrl())
            );
        }

        if ($request->expectsJson()) {
            return MaintenanceMode::applyNoCacheHeaders(
                response()->json([
                    'message' => 'Situs sedang dalam pemeliharaan. Silakan coba lagi nanti.',
                ], 503, [
                    'Retry-After' => $retryAfter,
                ])
            );
        }

        $maintenance = MaintenanceMode::resolve();
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $supportEmail = SiteSetting::get('support_email', 'support@miguna.id') ?: 'support@miguna.id';
        $contactPhone = trim((string) (SiteSetting::get('contact_phone', '') ?: ''));
        $appearance = $request->cookie('appearance', 'system');

        return MaintenanceMode::applyNoCacheHeaders(
            response()->view('maintenance', [
                'maintenance' => $maintenance,
                'siteName' => $siteName,
                'supportEmail' => $supportEmail,
                'contactPhone' => $contactPhone,
                'appearance' => is_string($appearance) ? $appearance : 'system',
            ], 503, [
                'Retry-After' => $retryAfter,
            ])
        );
    }

    private function isWhitelisted(Request $request): bool
    {
        return $request->is(...self::WHITELIST_PATTERNS);
    }

    /**
     * Build a clean path + query URL without specified parameters so secret tokens do not remain in browser history.
     *
     * @param  array<int, string>  $exceptParams
     */
    private function buildCleanUrl(Request $request, array $exceptParams): string
    {
        $query = $request->query();
        foreach ($exceptParams as $param) {
            unset($query[$param]);
        }

        $path = '/'.ltrim($request->path(), '/');
        if ($path === '//') {
            $path = '/';
        }

        if ($query === []) {
            return $path;
        }

        return $path.'?'.http_build_query($query);
    }
}
