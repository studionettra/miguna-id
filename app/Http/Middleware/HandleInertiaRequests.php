<?php

namespace App\Http\Middleware;

use App\Models\AdminAlert;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductQuestion;
use App\Models\ProductUpdate;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\SupportTicket;
use App\Services\Ga4MeasurementProtocolService;
use App\Services\MetaConversionsApiService;
use App\Services\ReferralService;
use App\Support\CookieConsentDefaults;
use App\Support\HomeContentDefaults;
use App\Support\MaintenanceMode;
use App\Support\SessionSecurity;
use App\Support\TitlebarHelper;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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
        $hasSiteSettingsTable = Schema::hasTable('site_settings');
        $isMaintenanceMode = MaintenanceMode::isEnabled();
        $isMinimizedMaintenanceAuthPage = $this->isMinimizedMaintenanceAuthPage($request, $isMaintenanceMode);

        if ($isMinimizedMaintenanceAuthPage) {
            return [
                ...parent::share($request),
                'name' => config('app.name'),
                'auth' => [
                    'user' => null,
                    'permissions' => [],
                    'google_oauth_enabled' => false,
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
                'cartItemCount' => 0,
                'nav_categories' => [],
                'admin_badges' => null,
                'member_badges' => null,
                'is_maintenance_mode' => true,
                'maintenance_banner' => null,
                'site_settings' => [
                    'site_name' => $hasSiteSettingsTable
                        ? (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna')
                        : (config('app.name', 'Miguna') ?: 'Miguna'),
                    'titlebar_brand' => $hasSiteSettingsTable ? TitlebarHelper::getBrand() : (config('app.name', 'Miguna') ?: 'Miguna'),
                    'titlebar_separator' => $hasSiteSettingsTable ? TitlebarHelper::getSeparator() : TitlebarHelper::DEFAULT_SEPARATOR,
                    'logo_url' => $hasSiteSettingsTable ? SiteSetting::get('logo_url') : null,
                ],
            ];
        }

        $cartItemCount = 0;
        if (auth()->check()) {
            $cartItemCount = CartItem::where('user_id', auth()->id())->count();
        } else {
            $cartItemCount = CartItem::whereNull('user_id')->where('session_id', session()->getId())->count();
        }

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
        $flashSaleCouponCode = $hasSiteSettingsTable
            ? strtoupper(trim((string) SiteSetting::get('flash_sale_coupon_code', '')))
            : '';
        $flashSaleBadgeLabel = $this->resolveFlashSaleBadgeLabel(
            $hasSiteSettingsTable,
            $isFlashSaleActive,
            $flashSaleCouponCode
        );
        $isSensitiveRoute = SessionSecurity::isSensitiveTelemetryRequest($request);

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
            'nav_categories' => fn (): array => $this->resolveNavCategories(),
            'admin_badges' => fn (): ?array => $this->resolveAdminBadges($request),
            'payment_mode_warning' => fn (): ?array => $this->resolvePaymentModeWarning($request, $isMaintenanceMode),
            'member_badges' => fn (): ?array => $this->resolveMemberBadges($request),
            'is_maintenance_mode' => $isMaintenanceMode,
            'maintenance_banner' => fn (): ?array => $this->resolveMaintenanceBanner($request),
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
                'gtm_id' => $isSensitiveRoute ? '' : $this->resolveGtmId(),
                'meta_pixel_id' => (! $isSensitiveRoute && $hasSiteSettingsTable)
                    ? app(MetaConversionsApiService::class)->getPixelId()
                    : null,
                'ga4_mp_active' => $hasSiteSettingsTable
                    ? app(Ga4MeasurementProtocolService::class)->isEnabled()
                    : false,
                'cookie_consent' => $hasSiteSettingsTable ? CookieConsentDefaults::resolve() : CookieConsentDefaults::defaults(),
                'header_nav' => $hasSiteSettingsTable ? HomeContentDefaults::getSection('header_nav') : HomeContentDefaults::defaults()['header_nav'],
                'footer' => $hasSiteSettingsTable ? HomeContentDefaults::getSection('footer') : [],
                'flash_sale' => [
                    'is_active' => $isFlashSaleActive,
                    'title' => $hasSiteSettingsTable ? SiteSetting::get('flash_sale_title', 'Promo Terbatas Miguna') : 'Promo Terbatas Miguna',
                    'ends_at' => $flashSaleEndsAt,
                    'ends_at_iso' => $flashSaleEndsAtIso,
                    'badge_label' => $flashSaleBadgeLabel,
                    'discount_percentage' => $hasSiteSettingsTable ? (int) SiteSetting::get('flash_sale_discount_percentage', '30') : 30,
                    'coupon_code' => $flashSaleCouponCode,
                    'auto_apply' => $hasSiteSettingsTable ? filter_var(SiteSetting::get('flash_sale_auto_apply', '0'), FILTER_VALIDATE_BOOLEAN) : false,
                ],
                'referral' => $this->resolveReferralProps($request),
            ],
        ];
    }

    private function resolveFlashSaleBadgeLabel(
        bool $hasSiteSettingsTable,
        bool $isFlashSaleActive,
        string $couponCode
    ): string {
        if (! $hasSiteSettingsTable || ! $isFlashSaleActive) {
            return 'Promo Terbatas';
        }

        $customText = trim((string) SiteSetting::get('flash_sale_badge_text', ''));
        if ($customText !== '') {
            return $customText;
        }

        if ($couponCode !== '') {
            $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [$couponCode])->first();
            if ($coupon && $coupon->isValid()) {
                return $coupon->bannerBadgeLabel();
            }
        }

        return 'Promo Terbatas';
    }

    private function isMinimizedMaintenanceAuthPage(Request $request, bool $isMaintenanceMode): bool
    {
        if (! $isMaintenanceMode || $request->user()?->isStaff() === true) {
            return false;
        }

        return $request->is(
            'login',
            'two-factor-challenge',
            'forgot-password',
            'reset-password',
            'reset-password/*',
        );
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
     * Warn staff inside admin panel when the store is open publicly while DOKU is still in sandbox mode.
     *
     * @return array{is_sandbox: bool, message: string}|null
     */
    private function resolvePaymentModeWarning(Request $request, bool $isMaintenanceMode): ?array
    {
        $user = $request->user();

        if (! $user || ! $user->isStaff() || ! $request->is('admin', 'admin/*')) {
            return null;
        }

        if ($isMaintenanceMode || (bool) config('services.doku.is_production', false)) {
            return null;
        }

        return [
            'is_sandbox' => true,
            'message' => 'Toko sudah dibuka untuk umum, tetapi pembayaran DOKU masih dalam mode Uji Coba. Transaksi belum memotong saldo pelanggan.',
        ];
    }

    /**
     * @return array{orders: int, bookings: int, tickets: int, questions: int, reviews: int, operations: int}|null
     */
    private function resolveAdminBadges(Request $request): ?array
    {
        $user = $request->user();

        if (! $user || ! $user->isStaff() || ! $request->is('admin', 'admin/*')) {
            return null;
        }

        $orders = 0;
        $bookings = 0;
        $tickets = 0;
        $questions = 0;
        $reviews = 0;
        $operations = 0;

        if ($user->hasPermission('manage-orders') && Schema::hasTable('orders')) {
            $orders = Order::where('status', 'pending')->count();
        }

        if ($user->hasPermission('manage-order-fulfillment') && Schema::hasTable('order_items') && Schema::hasColumn('order_items', 'fulfillment_status')) {
            $bookings = OrderItem::query()
                ->where('fulfillment_status', 'awaiting_schedule')
                ->whereHas('order', fn ($q) => $q->where('status', 'paid'))
                ->count();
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
            'bookings' => $bookings,
            'tickets' => $tickets,
            'questions' => $questions,
            'reviews' => $reviews,
            'operations' => $operations,
        ];
    }

    /**
     * @return array{pending_orders: int, answered_tickets: int, unread_updates: int}|null
     */
    private function resolveMemberBadges(Request $request): ?array
    {
        $user = $request->user();

        if (! $user || ! $request->is('member', 'member/*', 'settings', 'settings/*')) {
            return null;
        }

        $pendingOrders = 0;
        $answeredTickets = 0;
        $unreadUpdates = 0;

        if (Schema::hasTable('orders')) {
            $pendingOrders = Order::where('user_id', $user->id)
                ->where('status', 'pending')
                ->count();
        }

        if (Schema::hasTable('support_tickets')) {
            $answeredTickets = SupportTicket::where('user_id', $user->id)
                ->where('status', 'answered')
                ->count();
        }

        if (Schema::hasTable('entitlements') && Schema::hasTable('product_updates')) {
            $activeEntitlements = $user->entitlements()->active()->get(['product_id', 'product_variation_id']);
            if ($activeEntitlements->isNotEmpty()) {
                /** @var array<int, array<int, int>> $ownedVariationsByProduct */
                $ownedVariationsByProduct = [];
                foreach ($activeEntitlements as $entitlement) {
                    $ownedVariationsByProduct[(int) $entitlement->product_id][] = (int) $entitlement->product_variation_id;
                }

                $updatesQuery = ProductUpdate::query()
                    ->visibleForOwnedVariations($ownedVariationsByProduct)
                    ->published();

                if ($user->updates_read_at !== null) {
                    $updatesQuery->where('published_at', '>', $user->updates_read_at);
                }

                $unreadUpdates = $updatesQuery->count();
            }
        }

        return [
            'pending_orders' => $pendingOrders,
            'answered_tickets' => $answeredTickets,
            'unread_updates' => $unreadUpdates,
        ];
    }

    /**
     * Resolve persistent banner info when maintenance mode is active for staff or preview bypass sessions.
     *
     * @return array{active: bool, mode: string, eta_formatted: string|null, settings_url: string|null, exit_preview_url: string|null}|null
     */
    private function resolveMaintenanceBanner(Request $request): ?array
    {
        if (! MaintenanceMode::isEnabled()) {
            return null;
        }

        $isStaff = $request->user()?->isStaff() === true;
        $hasPreviewCookie = ! $isStaff && MaintenanceMode::hasValidPreviewCookie($request);

        if (! $isStaff && ! $hasPreviewCookie) {
            return null;
        }

        $resolved = MaintenanceMode::resolve();

        return [
            'active' => true,
            'mode' => $isStaff ? 'staff' : 'preview',
            'eta_formatted' => $resolved['eta_formatted'],
            'settings_url' => $isStaff ? '/admin/settings?tab=maintenance' : null,
            'exit_preview_url' => $hasPreviewCookie ? '/?'.MaintenanceMode::EXIT_PREVIEW_QUERY_PARAM.'=1' : null,
        ];
    }

    /**
     * Resolve active product categories for global storefront navigation.
     *
     * @return array<int, array{id: int, name: string, slug: string, icon: string|null, products_count: int}>
     */
    private function resolveNavCategories(): array
    {
        if (! Schema::hasTable('categories') || ! Schema::hasTable('products')) {
            return [];
        }

        return Cache::remember(Category::NAV_CATEGORIES_CACHE_KEY, now()->addMinutes(10), function (): array {
            return Category::query()
                ->where('is_active', true)
                ->whereHas('products', fn ($query) => $query->where('is_active', true))
                ->withCount(['products' => fn ($query) => $query->where('is_active', true)])
                ->orderByDesc('products_count')
                ->orderBy('name')
                ->get(['id', 'name', 'slug', 'icon'])
                ->map(fn (Category $category): array => [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'icon' => $category->icon,
                    'products_count' => (int) ($category->products_count ?? 0),
                ])
                ->values()
                ->all();
        });
    }
}
