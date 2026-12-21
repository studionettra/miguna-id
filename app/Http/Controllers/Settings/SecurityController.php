<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use App\Http\Requests\Settings\TwoFactorAuthenticationRequest;
use App\Support\SessionSecurity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;

class SecurityController extends Controller
{
    /**
     * Show the user's security settings page.
     */
    public function edit(TwoFactorAuthenticationRequest $request): Response
    {
        $canManageTwoFactor = Features::canManageTwoFactorAuthentication();
        $user = $request->user();

        $props = [
            'canManageTwoFactor' => $canManageTwoFactor,
            'hasPassword' => (bool) ($user->has_password ?? true),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ];

        if ($canManageTwoFactor) {
            $request->ensureStateIsValid();

            $props['twoFactorEnabled'] = $user->hasEnabledTwoFactorAuthentication();
            $props['requiresConfirmation'] = Features::optionEnabled(Features::twoFactorAuthentication(), 'confirm');
            $props['twoFactorPendingConfirmation'] = ! $props['twoFactorEnabled'] && ! is_null($user->two_factor_secret);
        }

        return Inertia::render('settings/security', $props);
    }

    /**
     * Update the user's password.
     */
    public function update(PasswordUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $wasSettingFirstPassword = ! ($user->has_password ?? true);

        $user->forceFill([
            'password' => $request->password,
            'has_password' => true,
        ])->save();

        SessionSecurity::invalidateUserSessions($user, $request->session()->getId(), true);

        $request->session()->put('auth.password_confirmed_at', time());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $wasSettingFirstPassword
                ? 'Kata sandi akun berhasil dibuat.'
                : 'Kata sandi berhasil diperbarui.',
        ]);

        return back();
    }
}
