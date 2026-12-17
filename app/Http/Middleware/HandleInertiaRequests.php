<?php

namespace App\Http\Middleware;

use App\Models\CartItem;
use App\Models\SiteSetting;
use App\Services\MetaConversionsApiService;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $cartItemCount = 0;
        if (auth()->check()) {
            $cartItemCount = CartItem::where('user_id', auth()->id())->count();
        } else {
            $cartItemCount = CartItem::whereNull('user_id')->where('session_id', session()->getId())->count();
        }

        $flashSaleEndsAtRaw = trim((string) SiteSetting::get('flash_sale_ends_at', ''));
        $flashSaleEnabled = filter_var(SiteSetting::get('flash_sale_active', '1'), FILTER_VALIDATE_BOOLEAN);
        $flashSaleEndsAt = null;
        $isFlashSaleExpired = true;

        if ($flashSaleEndsAtRaw !== '') {
            try {
                $parsedEndsAt = CarbonImmutable::parse($flashSaleEndsAtRaw);
                $flashSaleEndsAt = $flashSaleEndsAtRaw;
                $isFlashSaleExpired = $parsedEndsAt->isPast();
            } catch (\Throwable) {
                $flashSaleEndsAt = null;
                $isFlashSaleExpired = true;
            }
        }

        $isFlashSaleActive = $flashSaleEnabled && $flashSaleEndsAt !== null && ! $isFlashSaleExpired;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'message' => fn () => $request->session()->get('message'),
                'status' => fn () => $request->session()->get('status'),
                'toast' => fn () => $request->session()->get('toast'),
                'meta_event' => fn () => $request->session()->get('meta_event'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'cartItemCount' => $cartItemCount,
            'site_settings' => [
                'site_name' => SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna',
                'titlebar_brand' => TitlebarHelper::getBrand(),
                'titlebar_separator' => TitlebarHelper::getSeparator(),
                'logo_url' => SiteSetting::get('logo_url'),
                'support_email' => SiteSetting::get('support_email'),
                'contact_phone' => SiteSetting::get('contact_phone'),
                'address' => SiteSetting::get('address'),
                'gtm_id' => $this->resolveGtmId(),
                'meta_pixel_id' => app(MetaConversionsApiService::class)->getPixelId(),
                'footer' => HomeContentDefaults::getSection('footer'),
                'flash_sale' => [
                    'is_active' => $isFlashSaleActive,
                    'title' => SiteSetting::get('flash_sale_title', 'Promo Terbatas Miguna'),
                    'ends_at' => $flashSaleEndsAt,
                    'discount_percentage' => (int) SiteSetting::get('flash_sale_discount_percentage', '30'),
                    'coupon_code' => SiteSetting::get('flash_sale_coupon_code', ''),
                ],
            ],
        ];
    }

    private function resolveGtmId(): string
    {
        $fromDb = Schema::hasTable('site_settings')
            ? trim((string) (SiteSetting::get('gtm_id', '') ?: ''))
            : '';

        if ($fromDb !== '') {
            return $fromDb;
        }

        return trim((string) (config('services.gtm.id') ?? ''));
    }
}
