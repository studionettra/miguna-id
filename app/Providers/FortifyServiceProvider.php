<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Http\Requests\TurnstileLoginRequest;
use App\Http\Requests\TurnstilePasswordResetLinkRequest;
use App\Models\User;
use App\Support\MaintenanceMode;
use Illuminate\Auth\Events\Logout;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LoginResponse;
use Laravel\Fortify\Contracts\LogoutResponse;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;
use Laravel\Fortify\Http\Requests\LoginRequest;
use Laravel\Fortify\Http\Requests\SendPasswordResetLinkRequest;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            LoginRequest::class,
            TurnstileLoginRequest::class
        );

        $this->app->bind(
            SendPasswordResetLinkRequest::class,
            TurnstilePasswordResetLinkRequest::class
        );

        $this->app->singleton(
            LoginResponse::class,
            \App\Http\Responses\LoginResponse::class
        );

        $this->app->singleton(
            TwoFactorLoginResponse::class,
            \App\Http\Responses\LoginResponse::class
        );

        $this->app->singleton(
            LogoutResponse::class,
            \App\Http\Responses\LogoutResponse::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureAuthentication();
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
        $this->configureLogoutContext();
    }

    /**
     * Block non-staff logins during maintenance mode only after verifying credentials
     * so account existence is never leaked and 2FA members are stopped before challenge.
     */
    private function configureAuthentication(): void
    {
        Fortify::authenticateUsing(function (Request $request): ?User {
            $usernameField = Fortify::username();
            $email = Str::lower(trim((string) $request->input($usernameField)));
            $password = (string) $request->input('password');

            if ($email === '' || $password === '') {
                return null;
            }

            $user = User::query()
                ->whereRaw('LOWER(email) = ?', [$email])
                ->first();

            if (! $user || ! Hash::check($password, $user->password)) {
                return null;
            }

            if (MaintenanceMode::isEnabled() && ! $user->isStaff()) {
                throw ValidationException::withMessages([
                    $usernameField => 'Toko sedang dalam pemeliharaan. Saat ini hanya tim pengelola yang dapat masuk.',
                ]);
            }

            return $user;
        });
    }

    /**
     * Preserve whether the logging-out user was staff before Fortify clears the auth guard.
     */
    private function configureLogoutContext(): void
    {
        Event::listen(Logout::class, function (Logout $event): void {
            if ($event->user instanceof User && $event->user->isStaff()) {
                request()->attributes->set('logout_was_staff', true);
            }
        });
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'status' => $request->session()->get('status'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::registerView(fn () => Inertia::render('auth/register', [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));

        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', function (Request $request): Limit {
            $throttleKey = Str::transliterate(Str::lower((string) $request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        RateLimiter::for('two-factor', function (Request $request): array {
            $loginId = (string) $request->session()->get('login.id', '');

            return [
                Limit::perMinute(5)->by($loginId.'|'.$request->ip()),
                Limit::perMinute(15)->by($request->ip()),
            ];
        });

        RateLimiter::for('register', function (Request $request): Limit {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('confirm-password', function (Request $request): Limit {
            return Limit::perMinute(6)->by(($request->user()?->id ?: 'guest').'|'.$request->ip());
        });

        RateLimiter::for('password-reset', function (Request $request): Limit {
            return Limit::perMinute(6)->by($request->ip());
        });

        $this->app->booted(function (): void {
            $routeLimiters = [
                'register.store' => 'throttle:register',
                'password.confirm.store' => 'throttle:confirm-password',
                'password.email' => 'throttle:password-reset',
                'password.update' => 'throttle:password-reset',
            ];

            foreach ($routeLimiters as $routeName => $middleware) {
                $route = Route::getRoutes()->getByName($routeName);
                if ($route && ! in_array($middleware, $route->middleware(), true)) {
                    $route->middleware($middleware);
                }
            }
        });
    }
}
