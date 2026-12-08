<?php

namespace App\Providers;

use App\Listeners\LinkGuestOrdersToUser;
use App\Models\CartItem;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\EntitlementService;
use Carbon\CarbonImmutable;
use Google\Client;
use Google\Service\Drive;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Registered;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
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
            Login::class,
            function ($event) {
                if ($event->user instanceof User) {
                    app(EntitlementService::class)->mergeGuestOrders($event->user);

                    $sessionId = session()->getId();
                    if ($sessionId) {
                        CartItem::whereNull('user_id')
                            ->where('session_id', $sessionId)
                            ->update(['user_id' => $event->user->id]);
                    }
                }
            }
        );

        $this->configureDefaults();

        View::composer('emails.*', function ($view) {
            $siteName = config('app.name', 'Miguna');
            $supportEmail = 'support@miguna.id';

            if (Schema::hasTable('site_settings')) {
                $siteName = SiteSetting::get('site_name', $siteName) ?: $siteName;
                $supportEmail = SiteSetting::get('support_email', $supportEmail) ?: $supportEmail;
            }

            $view->with([
                'brandSiteName' => $siteName,
                'brandSupportEmail' => $supportEmail,
            ]);
        });

        Storage::extend('google', function ($app, $config) {
            $client = new Client;

            $credentialsPath = env('GOOGLE_APPLICATION_CREDENTIALS', base_path('google-credentials.json'));
            if (file_exists($credentialsPath)) {
                $client->setAuthConfig($credentialsPath);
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

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
