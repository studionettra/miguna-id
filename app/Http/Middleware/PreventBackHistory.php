<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class PreventBackHistory
{
    /**
     * Handle an incoming request.
     * Prevents browser and Inertia SPA history from exposing authenticated pages
     * when the Back button is pressed after logout.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($this->supportsHistoryEncryption($request)) {
            Inertia::encryptHistory();
        }

        $response = $next($request);

        $response->headers->set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');

        return $response;
    }

    /**
     * Inertia history encryption uses Web Crypto API (crypto.subtle),
     * which browsers only expose in secure contexts (HTTPS or localhost).
     */
    private function supportsHistoryEncryption(Request $request): bool
    {
        return $request->isSecure()
            || str_starts_with((string) config('app.url'), 'https://')
            || in_array($request->getHost(), ['localhost', '127.0.0.1'], true);
    }
}
