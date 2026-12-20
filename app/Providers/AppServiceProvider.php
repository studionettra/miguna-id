<?php

namespace App\Providers;

use App\Enums\UserRole;
use App\Listeners\LinkGuestOrdersToUser;
use App\Models\CartItem;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\EntitlementService;
use App\Services\MetaConversionsApiService;
use Carbon\CarbonImmutable;
use Google\Client;
use Google\Service\Drive;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\QueryException;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\View;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use League\Flysystem\Filesystem;
use Masbug\Flysystem\GoogleDriveAdapter;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        Event::listen(
            Registered::class,
            LinkGuestOrdersToUser::class
        );

        Event::listen(
            Verified::class,
            function (Verified $event): void {
                if ($event->user instanceof User) {
                    app(EntitlementService::class)->mergeGuestOrders($event->user);
                }
            }
        );

        Event::listen(
            Login::class,
            function ($event): void {
                if ($event->user instanceof User) {
                    if ($event->user->hasVerifiedEmail()) {
                        app(EntitlementService::class)->mergeGuestOrders($event->user);
                    }

                    $sessionId = session()->getId();
                    if ($sessionId) {
                        $guestItems = CartItem::whereNull('user_id')
                            ->where('session_id', $sessionId)
                            ->get();

                        foreach ($guestItems as $guestItem) {
                            $existing = CartItem::where('user_id', $event->user->id)
                                ->where('product_id', $guestItem->product_id)
                                ->where('product_variation_id', $guestItem->product_variation_id)
                                ->first();

                            if ($existing) {
                                if ($guestItem->bundle_id && ! $existing->bundle_id) {
                                    $existing->update(['bundle_id' => $guestItem->bundle_id]);
                                }
                                $guestItem->delete();
                            } else {
                                $guestItem->update(['user_id' => $event->user->id]);
                            }
                        }
                    }
                }
            }
        );

        $this->configureDefaults();
        $this->configureRateLimiting();
        $this->configureAuthorizationGates();

        View::composer(['emails.*', 'mail::*'], function ($view) {
            $siteName = config('app.name', 'Miguna');
            $supportEmail = 'support@miguna.id';
            $contactPhone = '';
            $brandAddress = '';
            $brandAppUrl = rtrim((string) config('app.url', 'https://miguna.id'), '/');

            try {
                $siteName = SiteSetting::get('site_name', $siteName) ?: $siteName;
                $supportEmail = SiteSetting::get('support_email', $supportEmail) ?: $supportEmail;
                $contactPhone = (string) (SiteSetting::get('contact_phone', '') ?: '');
                $brandAddress = (string) (SiteSetting::get('address', '') ?: '');
            } catch (QueryException) {
                // Table may not exist yet before initial migrations run.
            }

            $view->with([
                'brandSiteName' => $siteName,
                'brandSupportEmail' => $supportEmail,
                'brandContactPhone' => $contactPhone,
                'brandAddress' => $brandAddress,
                'brandAppUrl' => $brandAppUrl,
            ]);
        });

        View::composer('app', function ($view): void {
            $verification = '';
            $gtmId = '';

            try {
                $verification = trim((string) (SiteSetting::get('google_site_verification', '') ?: ''));
                $gtmId = trim((string) (SiteSetting::get('gtm_id', '') ?: ''));
            } catch (QueryException) {
                // Table may not exist yet before initial migrations run.
            }

            if ($verification === '') {
                $verification = trim((string) (config('services.google.site_verification') ?? ''));
            }

            if ($gtmId === '') {
                $gtmId = trim((string) (config('services.gtm.id') ?? ''));
            }

            $metaPixelId = app(MetaConversionsApiService::class)->getPixelId();

            $view->with([
                'googleSiteVerification' => $verification,
                'gtmId' => $gtmId,
                'metaPixelId' => $metaPixelId,
            ]);
        });

        Storage::extend('google', function ($app, $config) {
            $client = new Client;

            if (! empty($config['clientId']) && ! empty($config['clientSecret']) && ! empty($config['refreshToken'])) {
                $client->setClientId($config['clientId']);
                $client->setClientSecret($config['clientSecret']);
                $client->refreshToken($config['refreshToken']);
            } else {
                $credentialsPath = $config['credentialsPath'] ?? base_path('google-credentials.json');
                if (is_string($credentialsPath) && $credentialsPath !== '' && file_exists($credentialsPath)) {
                    $client->setAuthConfig($credentialsPath);
                }
            }
            $client->addScope(Drive::DRIVE);

            $service = new Drive($client);

            $options = [];
            if (isset($config['teamDriveId'])) {
                $options['teamDriveId'] = $config['teamDriveId'];
            }

            $adapter = new GoogleDriveAdapter($service, $config['folder'] ?? '/', $options);

            return new FilesystemAdapter(
                new Filesystem($adapter),
                $adapter,
                $config
            );
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(8)
                ->letters()
                ->numbers()
            : null,
        );
    }

    /**
     * Configure named rate limiters for public and download endpoints.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('coupon-validate', function (Request $request): Limit {
            return Limit::perMinute(15)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('checkout', function (Request $request): Limit {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('downloads', function (Request $request): Limit {
            return Limit::perMinute(20)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('reviews', function (Request $request): Limit {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('track-order', function (Request $request): Limit {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('license-verify', function (Request $request): Limit {
            $key = strtoupper(trim((string) $request->input('license_key', '')));

            return Limit::perMinute(30)->by(($key !== '' ? $key.'|' : '').$request->ip());
        });
    }

    protected function configureAuthorizationGates(): void
    {
        foreach (UserRole::Admin->permissions() as $permission) {
            Gate::define($permission, fn (User $user): bool => $user->hasPermission($permission));
        }
    }
}
