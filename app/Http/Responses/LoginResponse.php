<?php

namespace App\Http\Responses;

use App\Support\MaintenanceMode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse as TwoFactorLoginResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

class LoginResponse implements LoginResponseContract, TwoFactorLoginResponseContract
{
    /**
     * Create an HTTP response that represents the object.
     *
     * @param  Request  $request
     * @return Response
     */
    public function toResponse($request)
    {
        $user = Auth::user();

        if (MaintenanceMode::isEnabled() && (! $user || ! $user->isStaff())) {
            Auth::logout();
            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            $message = 'Toko sedang dalam pemeliharaan. Saat ini hanya tim pengelola yang dapat masuk.';

            if ($request->wantsJson()) {
                return response()->json(['message' => $message], 403);
            }

            return redirect()->route('login')->withErrors([
                Fortify::username() => $message,
            ]);
        }

        $home = $user?->isStaff()
            ? '/admin/dashboard'
            : '/member/dashboard';

        return $request->wantsJson()
                    ? response()->json(['two_factor' => false])
                    : redirect()->intended($home);
    }
}
