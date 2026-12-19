<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\EntitlementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;

class GoogleAuthController extends Controller
{
    public function redirect(): RedirectResponse|SymfonyRedirectResponse
    {
        if (! filled(config('services.google.client_id')) || ! filled(config('services.google.client_secret'))) {
            return redirect()->route('login')
                ->with('error', 'Login dengan Google belum dikonfigurasi pada sistem ini.');
        }

        return Socialite::driver('google')->redirect();
    }

    public function callback(EntitlementService $entitlementService): RedirectResponse
    {
        if (! filled(config('services.google.client_id')) || ! filled(config('services.google.client_secret'))) {
            return redirect()->route('login')
                ->with('error', 'Login dengan Google belum dikonfigurasi pada sistem ini.');
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (\Throwable $e) {
            Log::warning('Google OAuth callback failed.', [
                'error' => $e->getMessage(),
            ]);

            return redirect()->route('login')
                ->with('error', 'Gagal masuk dengan Google. Silakan coba lagi.');
        }

        $googleId = (string) $googleUser->getId();
        $googleEmail = mb_strtolower(trim((string) $googleUser->getEmail()));
        $name = trim((string) ($googleUser->getName() ?: Str::before($googleEmail, '@')));

        if ($googleId === '' || $googleEmail === '') {
            return redirect()->route('login')
                ->with('error', 'Akun Google Anda tidak menyediakan alamat email yang valid.');
        }

        $user = User::query()
            ->where('google_id', $googleId)
            ->orWhereRaw('LOWER(email) = ?', [$googleEmail])
            ->first();

        if (! $user) {
            $user = new User([
                'name' => $name !== '' ? $name : 'Pengguna Google',
                'email' => $googleEmail,
                'password' => Hash::make(Str::random(32)),
            ]);
            $user->forceFill([
                'role' => 'member',
                'has_password' => false,
                'google_id' => $googleId,
                'google_email' => $googleEmail,
                'email_verified_at' => now(),
            ]);
            $user->save();
        } else {
            $updates = [
                'google_id' => $googleId,
                'google_email' => $googleEmail,
            ];
            if ($user->email_verified_at === null) {
                $updates['email_verified_at'] = now();
            }
            $user->forceFill($updates)->save();
        }

        Auth::login($user, true);
        request()->session()->regenerate();

        $entitlementService->mergeGuestOrders($user);

        return redirect()->intended(route('dashboard'))
            ->with('success', 'Berhasil masuk menggunakan akun Google.');
    }
}
