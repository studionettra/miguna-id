<?php

use App\Http\Controllers\SitemapController;
use App\Http\Middleware\CaptureReferralCode;
use App\Http\Middleware\CaptureTrafficAttribution;
use App\Http\Middleware\CheckMaintenanceMode;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\PreventBackHistory;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function () {
            Route::middleware(SecurityHeaders::class)->group(function (): void {
                Route::get('/sitemap.xml', [SitemapController::class, 'index']);
                Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');
            });

            Route::middleware('web')
                ->group(base_path('routes/admin.php'));
        }
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(
            headers: Request::HEADER_X_FORWARDED_FOR
                | Request::HEADER_X_FORWARDED_PORT
                | Request::HEADER_X_FORWARDED_PROTO
                | Request::HEADER_X_FORWARDED_PREFIX
                | Request::HEADER_X_FORWARDED_AWS_ELB,
        );

        $middleware->trustHosts(at: function (): array {
            $hosts = [];
            $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);

            if (is_string($appHost) && $appHost !== '') {
                $hosts[] = '^'.preg_quote($appHost, '/').'$';
            }

            $extraHosts = config('trustedproxy.hosts');
            if (is_string($extraHosts) && trim($extraHosts) !== '') {
                foreach (explode(',', $extraHosts) as $host) {
                    $host = trim($host);
                    if ($host !== '') {
                        $hosts[] = $host;
                    }
                }
            }

            return $hosts;
        }, subdomains: false);

        $middleware->authenticateSessions();

        $middleware->encryptCookies(except: ['appearance', 'sidebar_state', '_fbp', '_fbc', '_ga', 'miguna_ref_code']);

        $middleware->prependToPriorityList(
            before: AuthenticatesRequests::class,
            prepend: CheckMaintenanceMode::class,
        );

        $middleware->web(append: [
            SecurityHeaders::class,
            CaptureReferralCode::class,
            CaptureTrafficAttribution::class,
            HandleAppearance::class,
            CheckMaintenanceMode::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'prevent.back' => PreventBackHistory::class,
            'admin' => EnsureUserIsAdmin::class,
        ]);

        $middleware->validateCsrfTokens(except: [
            '/webhook/doku',
            '/api/licenses/verify',
            '/api/licenses/deactivate',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) {
            if ($request->is('api/*') || ($request->expectsJson() && ! $request->inertia())) {
                return $response;
            }

            if (! app()->environment(['local', 'testing']) && in_array($response->getStatusCode(), [400, 401, 403, 404, 408, 500, 502, 503, 504])) {
                return Inertia::render('Error', ['status' => $response->getStatusCode()])
                    ->toResponse($request)
                    ->setStatusCode($response->getStatusCode());
            } elseif (app()->environment('local') && in_array($response->getStatusCode(), [400, 401, 403, 404, 408, 502, 503, 504])) {
                // In local mode, still render custom UI for non-500 errors. Keep Laravel's default for 500 (Ignition).
                return Inertia::render('Error', ['status' => $response->getStatusCode()])
                    ->toResponse($request)
                    ->setStatusCode($response->getStatusCode());
            } elseif ($response->getStatusCode() === 419) {
                return back()->with([
                    'message' => 'Halaman telah kedaluwarsa, silakan coba lagi.',
                ]);
            }

            return $response;
        });

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
