<?php

namespace App\Http\Responses;

use App\Support\MaintenanceMode;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LogoutResponse as LogoutResponseContract;
use Symfony\Component\HttpFoundation\Response;

class LogoutResponse implements LogoutResponseContract
{
    /**
     * Create an HTTP response that represents the object.
     *
     * @param  Request  $request
     */
    public function toResponse($request): Response
    {
        if ($request->wantsJson()) {
            return new JsonResponse('', 204);
        }

        $wasStaff = (bool) $request->attributes->get('logout_was_staff', false);

        if (MaintenanceMode::isEnabled()) {
            $targetUrl = MaintenanceMode::hasValidPreviewCookie($request)
                ? route('login')
                : route('home');
        } else {
            $targetUrl = $wasStaff ? route('login') : route('home');
        }

        if ($request->hasSession()) {
            Inertia::clearHistory();
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'Anda telah berhasil keluar dari akun.',
            ]);
        }

        if ($request->inertia()) {
            return Inertia::location($targetUrl);
        }

        return redirect()->to($targetUrl);
    }
}
