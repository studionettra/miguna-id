<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Services\UserAccountDeletionService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'canDeleteAccount' => ! $user->isStaff() && $user->hasVerifiedEmail(),
            'hasPassword' => (bool) ($user->has_password ?? true),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->forceFill([
                'email_verified_at' => null,
                'google_id' => null,
                'google_email' => null,
            ]);
        }

        $request->user()->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profil berhasil diperbarui.']);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request, UserAccountDeletionService $deletionService): SymfonyResponse
    {
        $user = $request->user();

        if ($user->isStaff()) {
            abort(403, 'Akun staf hanya dapat dikelola melalui menu Manajemen Staf.');
        }

        Auth::logout();

        $deletionService->deleteMember($user);

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        Inertia::clearHistory();
        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Akun Anda berhasil dihapus.',
        ]);

        if ($request->inertia()) {
            return Inertia::location(route('home'));
        }

        return redirect()->to(route('home'));
    }
}
