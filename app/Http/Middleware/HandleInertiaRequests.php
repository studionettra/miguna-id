<?php

namespace App\Http\Middleware;

use App\Models\AdminAlert;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\ProductQuestion;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\SupportTicket;
use App\Services\MetaConversionsApiService;
use App\Services\ReferralService;
use App\Support\CookieConsentDefaults;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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

        $hasSiteSettingsTable = Schema::hasTable('site_settings');
        $flashSaleEndsAtRaw = $hasSiteSettingsTable
            ? trim((string) SiteSetting::get('flash_sale_ends_at', ''))
            : '';
        $flashSaleEnabled = $hasSiteSettingsTable
            ? filter_var(SiteSetting::get('flash_sale_active', '1'), FILTER_VALIDATE_BOOLEAN)
            : false;
        $flashSaleEndsAt = null;
        $flashSaleEndsAtIso = null;
        $isFlashSaleExpired = true;

        if ($flashSaleEndsAtRaw !== '') {
            try {
                $parsedEndsAt = CarbonImmutable::parse($flashSaleEndsAtRaw);
                $flashSaleEndsAt = $flashSaleEndsAtRaw;
                $flashSaleEndsAtIso = $parsedEndsAt->toIso8601String();
                $isFlashSaleExpired = $parsedEndsAt->isPast();
            } catch (\Throwable) {
                $flashSaleEndsAt = null;
                $flashSaleEndsAtIso = null;
                $isFlashSaleExpired = true;
            }
        }

        $isFlashSaleActive = $flashSaleEnabled && $flashSaleEndsAt !== null && ! $isFlashSaleExpired;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
                'permissions' => $request->user()?->permissions() ?? [],
                'google_oauth_enabled' => filled(config('services.google.client_id')) && filled(config('services.google.client_secret')),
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
            'admin_badges' => fn (): ?array => $this->resolveAdminBadges($request),
            'site_settings' => [
                'site_name' => $hasSiteSettingsTable
                    ? (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna')
                    : (config('app.name', 'Miguna') ?: 'Miguna'),
                'titlebar_brand' => $hasSiteSettingsTable ? TitlebarHelper::getBrand() : (config('app.name', 'Miguna') ?: 'Miguna'),
                'titlebar_separator' => $hasSiteSettingsTable ? TitlebarHelper::getSeparator() : TitlebarHelper::DEFAULT_SEPARATOR,
                'logo_url' => $hasSiteSettingsTable ? SiteSetting::get('logo_url') : null,
                'support_email' => $hasSiteSettingsTable ? SiteSetting::get('support_email') : null,
                'contact_phone' => $hasSiteSettingsTable ? SiteSetting::get('contact_phone') : null,
                'address' => $hasSiteSettingsTable ? SiteSetting::get('address') : null,
                'gtm_id' => $this->resolveGtmId(),
                'meta_pixel_id' => $hasSiteSettingsTable ? app(MetaConversionsApiService::class)->getPixelId() : null,
                'cookie_consent' => $hasSiteSettingsTable ? CookieConsentDefaults::resolve() : CookieConsentDefaults::defaults(),
                'footer' => $hasSiteSettingsTable ? HomeContentDefaults::getSection('footer') : [],
                'flash_sale' => [
                    'is_active' => $isFlashSaleActive,
                    'title' => $hasSiteSettingsTable ? SiteSetting::get('flash_sale_title', 'Promo Terbatas Miguna') : 'Promo Terbatas Miguna',
                    'ends_at' => $flashSaleEndsAt,
                    'ends_at_iso' => $flashSaleEndsAtIso,
                    'discount_percentage' => $hasSiteSettingsTable ? (int) SiteSetting::get('flash_sale_discount_percentage', '30') : 30,
                    'coupon_code' => $hasSiteSettingsTable ? SiteSetting::get('flash_sale_coupon_code', '') : '',
                    'auto_apply' => $hasSiteSettingsTable ? filter_var(SiteSetting::get('flash_sale_auto_apply', '0'), FILTER_VALIDATE_BOOLEAN) : false,
                ],
                'referral' => $this->resolveReferralProps($request),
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

    /**
     * @return array{enabled: bool, friend_discount_percentage: int, referrer_discount_percentage: int, min_purchase: float, captured_code: string|null}
     */
    private function resolveReferralProps(Request $request): array
    {
        $referralService = app(ReferralService::class);
        $config = $referralService->getConfig();
        $rawCookie = $request->cookie(ReferralService::COOKIE_NAME);
        $capturedCode = is_string($rawCookie) && trim($rawCookie) !== ''
            ? mb_strtoupper(trim($rawCookie))
            : null;

        return [
            'enabled' => $config['enabled'],
            'friend_discount_percentage' => $config['friend_discount_percentage'],
            'referrer_discount_percentage' => $config['referrer_discount_percentage'],
            'min_purchase' => $config['min_purchase'],
            'captured_code' => $config['enabled'] ? $capturedCode : null,
        ];
    }

    /**
     * @return array{orders: int, tickets: int, questions: int, reviews: int, operations: int}|null
     */
    private function resolveAdminBadges(Request $request): ?array
    {
        $user = $request->user();

        if (! $user || ! $user->isStaff() || ! $request->is('admin', 'admin/*')) {
            return null;
        }

        $orders = 0;
        $tickets = 0;
        $questions = 0;
        $reviews = 0;
        $operations = 0;

        if ($user->hasPermission('manage-orders') && Schema::hasTable('orders')) {
            $orders = Order::where('status', 'pending')->count();
        }

        if ($user->hasPermission('manage-tickets') && Schema::hasTable('support_tickets')) {
            $tickets = SupportTicket::where('status', 'open')->count();
        }

        if ($user->hasPermission('manage-reviews')) {
            if (Schema::hasTable('product_questions')) {
                $questions = ProductQuestion::whereNull('answer')->count();
            }

            if (Schema::hasTable('reviews')) {
                $reviews = Review::where('is_approved', false)->count();
            }
        }

        if ($user->hasPermission('manage-operations')) {
            if (Schema::hasTable('admin_alerts')) {
                $operations += AdminAlert::whereNull('resolved_at')->count();
            }

            if (Schema::hasTable('failed_jobs')) {
                $operations += DB::table('failed_jobs')->count();
            }
        }

        return [
            'orders' => $orders,
            'tickets' => $tickets,
            'questions' => $questions,
            'reviews' => $reviews,
            'operations' => $operations,
        ];
    }
}
