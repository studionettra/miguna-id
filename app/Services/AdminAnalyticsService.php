<?php

namespace App\Services;

use App\Models\AbandonedCartReminder;
use App\Models\CartItem;
use App\Models\Download;
use App\Models\ExternalAnalyticsSnapshot;
use App\Models\License;
use App\Models\MarketingCampaign;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentWebhookEvent;
use App\Models\ProductBundle;
use App\Models\ProductOrderBump;
use App\Models\ProductQuestion;
use App\Models\Referral;
use App\Models\Review;
use App\Models\ShareLink;
use App\Models\ShareLinkClick;
use App\Models\SiteSetting;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\Wishlist;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AdminAnalyticsService
{
    /**
     * @return array{0: CarbonImmutable|null, 1: CarbonImmutable|null, 2: string}
     */
    public function resolveDateRange(string $range, string $startDateInput, string $endDateInput): array
    {
        if ($startDateInput !== '' || $endDateInput !== '') {
            try {
                $start = $startDateInput !== '' ? CarbonImmutable::parse($startDateInput)->startOfDay() : null;
                $end = $endDateInput !== '' ? CarbonImmutable::parse($endDateInput)->endOfDay() : CarbonImmutable::now()->endOfDay();

                if ($start && $start->gt($end)) {
                    [$start, $end] = [$end->startOfDay(), $start->endOfDay()];
                }

                return [$start, $end, 'custom'];
            } catch (\Throwable) {
                // Fall back to preset range if custom date input is invalid.
            }
        }

        $now = CarbonImmutable::now();

        return match ($range) {
            '7d' => [$now->subDays(6)->startOfDay(), $now->endOfDay(), '7d'],
            '90d' => [$now->subDays(89)->startOfDay(), $now->endOfDay(), '90d'],
            'all' => [null, null, 'all'],
            default => [$now->subDays(29)->startOfDay(), $now->endOfDay(), '30d'],
        };
    }

    /**
     * @return array<string, mixed>
     */
    public function salesBreakdownAnalytics(?CarbonImmutable $startDate, ?CarbonImmutable $endDate, bool $canFinance): array
    {
        $methodRows = Order::query()
            ->where('total_amount', '>', 0)
            ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
            ->selectRaw("COALESCE(NULLIF(payment_method, ''), 'doku') as method_name")
            ->selectRaw('COUNT(*) as total_orders')
            ->selectRaw("SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid_orders")
            ->selectRaw("SUM(CASE WHEN status IN ('failed', 'expired', 'cancelled') THEN 1 ELSE 0 END) as failed_orders")
            ->selectRaw("SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as paid_revenue")
            ->groupBy('method_name')
            ->orderByDesc('paid_orders')
            ->orderByDesc('total_orders')
            ->toBase()
            ->get()
            ->map(function (object $row) use ($canFinance): array {
                $total = (int) $row->total_orders;
                $paid = (int) $row->paid_orders;

                return [
                    'method' => (string) $row->method_name,
                    'total_orders' => $total,
                    'paid_orders' => $paid,
                    'failed_orders' => (int) $row->failed_orders,
                    'success_rate' => $total > 0 ? round(($paid / $total) * 100, 1) : 0.0,
                    'revenue' => $canFinance ? (float) $row->paid_revenue : null,
                ];
            })
            ->values()
            ->all();

        $paidItemsBase = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.status', 'paid')
            ->where('orders.total_amount', '>', 0);
        $this->applyJoinedPaidDateFilter($paidItemsBase, $startDate, $endDate);

        $bundleAgg = (clone $paidItemsBase)
            ->whereNotNull('order_items.bundle_id')
            ->selectRaw('COUNT(DISTINCT orders.id) as orders_count, COALESCE(SUM(order_items.quantity), 0) as items_count, COALESCE(SUM(order_items.price * order_items.quantity), 0) as gross_revenue')
            ->toBase()
            ->first();

        $standaloneAgg = (clone $paidItemsBase)
            ->whereNull('order_items.bundle_id')
            ->selectRaw('COUNT(DISTINCT orders.id) as orders_count, COALESCE(SUM(order_items.quantity), 0) as items_count, COALESCE(SUM(order_items.price * order_items.quantity), 0) as gross_revenue')
            ->toBase()
            ->first();

        $topBundles = (clone $paidItemsBase)
            ->join('product_bundles', 'order_items.bundle_id', '=', 'product_bundles.id')
            ->whereNotNull('order_items.bundle_id')
            ->selectRaw('product_bundles.id, product_bundles.name, COUNT(DISTINCT orders.id) as orders_count, SUM(order_items.quantity) as items_count, SUM(order_items.price * order_items.quantity) as gross_revenue')
            ->groupBy('product_bundles.id', 'product_bundles.name')
            ->orderByDesc('orders_count')
            ->limit(5)
            ->toBase()
            ->get()
            ->map(fn (object $row): array => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'orders_count' => (int) $row->orders_count,
                'items_count' => (int) $row->items_count,
                'gross_revenue' => $canFinance ? (float) $row->gross_revenue : null,
            ])
            ->values()
            ->all();

        $bumpAgg = (clone $paidItemsBase)
            ->where('order_items.is_order_bump', true)
            ->selectRaw('COUNT(DISTINCT orders.id) as bump_orders_count, COALESCE(SUM(order_items.quantity), 0) as bump_items_count, COALESCE(SUM(order_items.price * order_items.quantity), 0) as bump_revenue')
            ->toBase()
            ->first();

        $sourceProductIds = ProductOrderBump::query()
            ->distinct()
            ->pluck('source_product_id')
            ->map(fn ($id): int => (int) $id)
            ->all();

        $eligibleSourceOrders = 0;
        if ($sourceProductIds !== []) {
            $eligibleSourceOrders = (int) (clone $paidItemsBase)
                ->whereIn('order_items.product_id', $sourceProductIds)
                ->where('order_items.is_order_bump', false)
                ->distinct('orders.id')
                ->count('orders.id');
        }

        $bumpOrdersCount = (int) ($bumpAgg->bump_orders_count ?? 0);
        $topBumps = (clone $paidItemsBase)
            ->join('products as bump_prod', 'order_items.product_id', '=', 'bump_prod.id')
            ->leftJoin('products as source_prod', 'order_items.bump_source_product_id', '=', 'source_prod.id')
            ->where('order_items.is_order_bump', true)
            ->selectRaw('bump_prod.title as bump_title, source_prod.title as source_title, SUM(order_items.quantity) as units_sold, SUM(order_items.price * order_items.quantity) as revenue')
            ->groupBy('bump_prod.title', 'source_prod.title')
            ->orderByDesc('units_sold')
            ->limit(5)
            ->toBase()
            ->get()
            ->map(fn (object $row): array => [
                'bump_title' => (string) $row->bump_title,
                'source_title' => $row->source_title ? (string) $row->source_title : null,
                'units_sold' => (int) $row->units_sold,
                'revenue' => $canFinance ? (float) $row->revenue : null,
            ])
            ->values()
            ->all();

        $topVariations = (clone $paidItemsBase)
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->join('product_variations', 'order_items.product_variation_id', '=', 'product_variations.id')
            ->selectRaw('product_variations.id, products.title as product_title, products.slug as product_slug, product_variations.name as variation_name, product_variations.platform_type, SUM(order_items.quantity) as units_sold, SUM(order_items.price * order_items.quantity) as revenue')
            ->groupBy('product_variations.id', 'products.title', 'products.slug', 'product_variations.name', 'product_variations.platform_type')
            ->orderByDesc('units_sold')
            ->limit(8)
            ->toBase()
            ->get()
            ->map(fn (object $row): array => [
                'id' => (int) $row->id,
                'product_title' => (string) $row->product_title,
                'product_slug' => (string) $row->product_slug,
                'variation_name' => (string) $row->variation_name,
                'platform_type' => (string) $row->platform_type,
                'units_sold' => (int) $row->units_sold,
                'revenue' => $canFinance ? (float) $row->revenue : null,
            ])
            ->values()
            ->all();

        return [
            'payment_methods' => $methodRows,
            'bundle_vs_standalone' => [
                'bundle' => [
                    'orders_count' => (int) ($bundleAgg->orders_count ?? 0),
                    'items_count' => (int) ($bundleAgg->items_count ?? 0),
                    'revenue' => $canFinance ? (float) ($bundleAgg->gross_revenue ?? 0.0) : null,
                ],
                'standalone' => [
                    'orders_count' => (int) ($standaloneAgg->orders_count ?? 0),
                    'items_count' => (int) ($standaloneAgg->items_count ?? 0),
                    'revenue' => $canFinance ? (float) ($standaloneAgg->gross_revenue ?? 0.0) : null,
                ],
                'top_bundles' => $topBundles,
            ],
            'order_bumps' => [
                'orders_count' => $bumpOrdersCount,
                'items_count' => (int) ($bumpAgg->bump_items_count ?? 0),
                'revenue' => $canFinance ? (float) ($bumpAgg->bump_revenue ?? 0.0) : null,
                'eligible_source_orders' => $eligibleSourceOrders,
                'take_rate' => $eligibleSourceOrders > 0 ? round(($bumpOrdersCount / $eligibleSourceOrders) * 100, 1) : 0.0,
                'top_bumps' => $topBumps,
            ],
            'top_variations' => $topVariations,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function referralAndRecoveryAnalytics(?CarbonImmutable $startDate, ?CarbonImmutable $endDate, bool $canFinance): array
    {
        $statusCountsRaw = Schema::hasTable('referrals')
            ? Referral::query()
                ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
                ->selectRaw('status, COUNT(*) as aggregate')
                ->groupBy('status')
                ->pluck('aggregate', 'status')
            : collect();

        $topReferrers = Schema::hasTable('referrals')
            ? Referral::query()
                ->join('users', 'referrals.referrer_user_id', '=', 'users.id')
                ->join('orders', 'referrals.referred_order_id', '=', 'orders.id')
                ->leftJoin('coupons', 'referrals.reward_coupon_id', '=', 'coupons.id')
                ->when($startDate, fn (Builder $q) => $q->where('referrals.created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('referrals.created_at', '<=', $endDate))
                ->selectRaw('users.id, users.name, users.email, users.referral_code')
                ->selectRaw('COUNT(referrals.id) as total_referrals')
                ->selectRaw("SUM(CASE WHEN referrals.status = 'rewarded' THEN 1 ELSE 0 END) as rewarded_count")
                ->selectRaw("SUM(CASE WHEN referrals.status = 'revoked' THEN 1 ELSE 0 END) as revoked_count")
                ->selectRaw("SUM(CASE WHEN orders.status = 'paid' THEN orders.total_amount ELSE 0 END) as generated_revenue")
                ->selectRaw('SUM(CASE WHEN coupons.used_count > 0 THEN 1 ELSE 0 END) as used_rewards_count')
                ->groupBy('users.id', 'users.name', 'users.email', 'users.referral_code')
                ->orderByDesc('rewarded_count')
                ->orderByDesc('total_referrals')
                ->limit(10)
                ->toBase()
                ->get()
                ->map(fn (object $row): array => [
                    'id' => (int) $row->id,
                    'name' => (string) $row->name,
                    'email' => (string) $row->email,
                    'referral_code' => $row->referral_code ? (string) $row->referral_code : '-',
                    'total_referrals' => (int) $row->total_referrals,
                    'rewarded_count' => (int) $row->rewarded_count,
                    'revoked_count' => (int) $row->revoked_count,
                    'used_rewards_count' => (int) $row->used_rewards_count,
                    'revenue' => $canFinance ? (float) $row->generated_revenue : null,
                ])
                ->values()
                ->all()
            : [];

        $recentReferrals = Schema::hasTable('referrals')
            ? Referral::query()
                ->with(['referrer:id,name', 'referredOrder:id,order_number,total_amount,status'])
                ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
                ->latest()
                ->limit(10)
                ->get()
                ->map(fn (Referral $ref): array => [
                    'id' => $ref->id,
                    'referrer_name' => $ref->referrer->name ?? '-',
                    'referred_email' => $ref->referred_email,
                    'referral_code' => $ref->referral_code,
                    'status' => $ref->status,
                    'order_id' => $ref->referred_order_id,
                    'order_number' => $ref->referredOrder?->order_number,
                    'order_total' => $canFinance && $ref->referredOrder ? (float) $ref->referredOrder->total_amount : null,
                    'created_at' => $ref->created_at?->toIso8601String(),
                ])
                ->values()
                ->all()
            : [];

        $delayHours = max(1, min(72, (int) (Schema::hasTable('site_settings') ? SiteSetting::get('abandoned_cart_delay_hours', '2') : '2')));
        $abandonedCutoff = now()->subHours($delayHours);

        $abandonedUserCarts = CartItem::query()
            ->where('updated_at', '<=', $abandonedCutoff)
            ->whereNotNull('user_id')
            ->distinct('user_id')
            ->count('user_id');

        $abandonedGuestCarts = CartItem::query()
            ->where('updated_at', '<=', $abandonedCutoff)
            ->whereNull('user_id')
            ->whereNotNull('session_id')
            ->distinct('session_id')
            ->count('session_id');

        $activeAbandonedCarts = $abandonedUserCarts + $abandonedGuestCarts;

        $remindersSentCount = Schema::hasTable('abandoned_cart_reminders')
            ? AbandonedCartReminder::query()
                ->when($startDate, fn (Builder $q) => $q->where('sent_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('sent_at', '<=', $endDate))
                ->count()
            : 0;

        $recoveredCartQuery = Order::query()
            ->where('status', 'paid')
            ->whereNotNull('abandoned_reminder_sent_at');
        $this->applyPaidDateFilter($recoveredCartQuery, $startDate, $endDate);
        $recoveredCartOrders = (clone $recoveredCartQuery)->count();
        $recoveredCartRevenue = $canFinance ? (float) (clone $recoveredCartQuery)->sum('total_amount') : null;

        $paymentRemindedQuery = Order::query()
            ->whereNotNull('payment_reminder_sent_at')
            ->when($startDate, fn (Builder $q) => $q->where('payment_reminder_sent_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('payment_reminder_sent_at', '<=', $endDate));

        $paymentRemindedTotal = (clone $paymentRemindedQuery)->count();
        $paymentRemindedPaid = (clone $paymentRemindedQuery)->where('status', 'paid')->count();
        $paymentRemindedPending = (clone $paymentRemindedQuery)->where('status', 'pending')->count();
        $paymentRemindedClosed = (clone $paymentRemindedQuery)->whereIn('status', ['expired', 'failed', 'cancelled'])->count();
        $paymentRemindedRevenue = $canFinance
            ? (float) (clone $paymentRemindedQuery)->where('status', 'paid')->sum('total_amount')
            : null;

        $reviewRemindedQuery = Order::query()
            ->whereNotNull('review_reminder_sent_at')
            ->when($startDate, fn (Builder $q) => $q->where('review_reminder_sent_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('review_reminder_sent_at', '<=', $endDate));
        $reviewRemindedTotal = (clone $reviewRemindedQuery)->count();
        $reviewConvertedCount = (clone $reviewRemindedQuery)
            ->whereHas('items.review')
            ->count();

        return [
            'referrals' => [
                'status_counts' => [
                    'pending' => (int) ($statusCountsRaw['pending'] ?? 0),
                    'rewarded' => (int) ($statusCountsRaw['rewarded'] ?? 0),
                    'revoked' => (int) ($statusCountsRaw['revoked'] ?? 0),
                ],
                'top_referrers' => $topReferrers,
                'recent_referrals' => $recentReferrals,
            ],
            'abandoned_cart' => [
                'active_abandoned_carts' => (int) $activeAbandonedCarts,
                'reminders_sent' => $remindersSentCount,
                'recovered_orders' => $recoveredCartOrders,
                'recovered_revenue' => $recoveredCartRevenue,
                'recovery_rate' => $remindersSentCount > 0 ? round(($recoveredCartOrders / $remindersSentCount) * 100, 1) : 0.0,
            ],
            'payment_reminder' => [
                'reminded_total' => $paymentRemindedTotal,
                'recovered_paid' => $paymentRemindedPaid,
                'still_pending' => $paymentRemindedPending,
                'expired_or_failed' => $paymentRemindedClosed,
                'recovered_revenue' => $paymentRemindedRevenue,
                'recovery_rate' => $paymentRemindedTotal > 0 ? round(($paymentRemindedPaid / $paymentRemindedTotal) * 100, 1) : 0.0,
            ],
            'review_reminder' => [
                'reminded_total' => $reviewRemindedTotal,
                'converted_orders' => $reviewConvertedCount,
                'conversion_rate' => $reviewRemindedTotal > 0 ? round(($reviewConvertedCount / $reviewRemindedTotal) * 100, 1) : 0.0,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function downloadAndWishlistAnalytics(?CarbonImmutable $startDate, ?CarbonImmutable $endDate, bool $includeLicenses): array
    {
        $downloadTrend = $this->buildDownloadTrend($startDate, $endDate);

        $topDownloadedProducts = Download::query()
            ->leftJoin('order_items', 'downloads.order_item_id', '=', 'order_items.id')
            ->leftJoin('entitlements', 'downloads.entitlement_id', '=', 'entitlements.id')
            ->join('products', DB::raw('COALESCE(order_items.product_id, entitlements.product_id)'), '=', 'products.id')
            ->when($startDate, fn (Builder $q) => $q->where('downloads.downloaded_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('downloads.downloaded_at', '<=', $endDate))
            ->selectRaw('products.id, products.title, products.slug')
            ->selectRaw('COUNT(downloads.id) as total_downloads')
            ->selectRaw('SUM(CASE WHEN downloads.entitlement_id IS NOT NULL THEN 1 ELSE 0 END) as member_downloads')
            ->selectRaw('SUM(CASE WHEN downloads.order_item_id IS NOT NULL THEN 1 ELSE 0 END) as guest_downloads')
            ->groupBy('products.id', 'products.title', 'products.slug')
            ->orderByDesc('total_downloads')
            ->limit(8)
            ->toBase()
            ->get()
            ->map(fn (object $row): array => [
                'id' => (int) $row->id,
                'title' => (string) $row->title,
                'slug' => (string) $row->slug,
                'total_downloads' => (int) $row->total_downloads,
                'member_downloads' => (int) $row->member_downloads,
                'guest_downloads' => (int) $row->guest_downloads,
            ])
            ->values()
            ->all();

        $deviceCounts = ['Desktop' => 0, 'Mobile / Tablet' => 0, 'Bot / Lainnya' => 0];
        $browserCounts = ['Chrome' => 0, 'Safari' => 0, 'Edge' => 0, 'Firefox' => 0, 'Lainnya' => 0];

        Download::query()
            ->when($startDate, fn (Builder $q) => $q->where('downloaded_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('downloaded_at', '<=', $endDate))
            ->select(['id', 'user_agent'])
            ->chunkById(500, function ($rows) use (&$deviceCounts, &$browserCounts): void {
                foreach ($rows as $row) {
                    $ua = (string) ($row->user_agent ?? '');
                    [$device, $browser] = $this->parseUserAgent($ua);
                    $deviceCounts[$device] = ($deviceCounts[$device] ?? 0) + 1;
                    $browserCounts[$browser] = ($browserCounts[$browser] ?? 0) + 1;
                }
            });

        $deviceBreakdown = collect($deviceCounts)
            ->map(fn (int $count, string $label): array => ['label' => $label, 'count' => $count])
            ->values()
            ->all();
        $browserBreakdown = collect($browserCounts)
            ->map(fn (int $count, string $label): array => ['label' => $label, 'count' => $count])
            ->sortByDesc('count')
            ->values()
            ->all();

        $wishlistTotals = Schema::hasTable('wishlists')
            ? Wishlist::query()
                ->selectRaw('COUNT(*) as total_wishlists, SUM(CASE WHEN price_drop_notified_at IS NOT NULL THEN 1 ELSE 0 END) as notified_count')
                ->toBase()
                ->first()
            : null;

        $topWishlists = [];
        if (Schema::hasTable('wishlists')) {
            $wishlistTopProducts = Wishlist::query()
                ->join('products', 'wishlists.product_id', '=', 'products.id')
                ->when($startDate, fn (Builder $q) => $q->where('wishlists.created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('wishlists.created_at', '<=', $endDate))
                ->selectRaw('products.id, products.title, products.slug, COUNT(wishlists.id) as wishlist_count, SUM(CASE WHEN wishlists.price_drop_notified_at IS NOT NULL THEN 1 ELSE 0 END) as notified_count')
                ->groupBy('products.id', 'products.title', 'products.slug')
                ->orderByDesc('wishlist_count')
                ->limit(10)
                ->toBase()
                ->get();

            $wishlistProductIds = $wishlistTopProducts->pluck('id')->map(fn ($id): int => (int) $id)->all();
            $buyersByProduct = $wishlistProductIds !== []
                ? OrderItem::query()
                    ->join('orders', 'order_items.order_id', '=', 'orders.id')
                    ->where('orders.status', 'paid')
                    ->where('orders.total_amount', '>', 0)
                    ->whereIn('order_items.product_id', $wishlistProductIds)
                    ->selectRaw('order_items.product_id, COUNT(DISTINCT orders.id) as paid_orders_count')
                    ->groupBy('order_items.product_id')
                    ->pluck('paid_orders_count', 'order_items.product_id')
                : collect();

            $topWishlists = $wishlistTopProducts
                ->map(function (\stdClass $row) use ($buyersByProduct): array {
                    $wishlistCount = (int) $row->wishlist_count;
                    $paidOrders = (int) ($buyersByProduct[$row->id] ?? 0);

                    return [
                        'id' => (int) $row->id,
                        'title' => (string) $row->title,
                        'slug' => (string) $row->slug,
                        'wishlist_count' => $wishlistCount,
                        'notified_count' => (int) $row->notified_count,
                        'paid_orders_count' => $paidOrders,
                    ];
                })
                ->values()
                ->all();
        }

        $licenseSummary = null;
        if ($includeLicenses && Schema::hasTable('licenses')) {
            $allLicenses = License::query()->get(['id', 'max_activations', 'bound_instances', 'last_verified_at', 'revoked_at']);
            $activeCount = $allLicenses->whereNull('revoked_at')->count();
            $revokedCount = $allLicenses->whereNotNull('revoked_at')->count();
            $fullQuotaCount = $allLicenses
                ->whereNull('revoked_at')
                ->filter(fn (License $license): bool => $license->activations_count >= max(1, (int) $license->max_activations))
                ->count();
            $verifiedRecently = $allLicenses
                ->filter(fn (License $license): bool => $license->last_verified_at !== null && $license->last_verified_at->gte(now()->subDays(30)))
                ->count();

            $licenseSummary = [
                'total' => $allLicenses->count(),
                'active' => $activeCount,
                'revoked' => $revokedCount,
                'full_quota' => $fullQuotaCount,
                'verified_30d' => $verifiedRecently,
            ];
        }

        return [
            'download_trend' => $downloadTrend,
            'top_downloaded_products' => $topDownloadedProducts,
            'device_breakdown' => $deviceBreakdown,
            'browser_breakdown' => $browserBreakdown,
            'wishlist_summary' => [
                'total_wishlists' => (int) ($wishlistTotals->total_wishlists ?? 0),
                'notified_count' => (int) ($wishlistTotals->notified_count ?? 0),
            ],
            'top_wishlists' => $topWishlists,
            'license_summary' => $licenseSummary,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function trackingAndWebhookAnalytics(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): array
    {
        $ordersInPeriod = Order::query()
            ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate));

        $totalOrders = (clone $ordersInPeriod)->count();
        $consentedOrders = (clone $ordersInPeriod)->where('meta_consent_granted', true)->count();

        $paidConsentedQuery = Order::query()
            ->where('status', 'paid')
            ->where('meta_consent_granted', true);
        $this->applyPaidDateFilter($paidConsentedQuery, $startDate, $endDate);

        $paidConsentedCount = (clone $paidConsentedQuery)->count();
        $capiSentCount = (clone $paidConsentedQuery)->whereNotNull('meta_capi_sent_at')->count();
        $capiPendingCount = (clone $paidConsentedQuery)->whereNull('meta_capi_sent_at')->count();

        $pendingCapiOrders = (clone $paidConsentedQuery)
            ->whereNull('meta_capi_sent_at')
            ->latest('paid_at')
            ->limit(10)
            ->get(['id', 'order_number', 'customer_name', 'total_amount', 'paid_at'])
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->customer_name ?: 'Tanpa Akun',
                'paid_at' => $order->paid_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        $ga4SentCount = (clone $paidConsentedQuery)->whereNotNull('ga4_purchase_sent_at')->count();
        $ga4PendingCount = (clone $paidConsentedQuery)->whereNull('ga4_purchase_sent_at')->count();

        $pendingGa4Orders = (clone $paidConsentedQuery)
            ->whereNull('ga4_purchase_sent_at')
            ->latest('paid_at')
            ->limit(10)
            ->get(['id', 'order_number', 'customer_name', 'total_amount', 'paid_at'])
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->customer_name ?: 'Tanpa Akun',
                'paid_at' => $order->paid_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        $webhookSummary = Schema::hasTable('payment_webhook_events')
            ? PaymentWebhookEvent::query()
                ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
                ->selectRaw('provider, status, COUNT(*) as aggregate')
                ->groupBy('provider', 'status')
                ->orderByDesc('aggregate')
                ->toBase()
                ->get()
                ->map(fn (object $row): array => [
                    'provider' => (string) $row->provider,
                    'status' => (string) $row->status,
                    'count' => (int) $row->aggregate,
                ])
                ->values()
                ->all()
            : [];

        $recentWebhooks = Schema::hasTable('payment_webhook_events')
            ? PaymentWebhookEvent::query()
                ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
                ->latest()
                ->limit(10)
                ->get(['id', 'provider', 'event_type', 'external_id', 'status', 'created_at'])
                ->map(fn (PaymentWebhookEvent $event): array => [
                    'id' => $event->id,
                    'provider' => $event->provider,
                    'event_type' => $event->event_type,
                    'external_id' => $event->external_id,
                    'status' => $event->status,
                    'created_at' => $event->created_at?->toIso8601String(),
                ])
                ->values()
                ->all()
            : [];

        return [
            'meta_tracking' => [
                'total_orders' => $totalOrders,
                'consented_orders' => $consentedOrders,
                'opt_in_rate' => $totalOrders > 0 ? round(($consentedOrders / $totalOrders) * 100, 1) : 0.0,
                'paid_consented_orders' => $paidConsentedCount,
                'capi_sent_count' => $capiSentCount,
                'capi_pending_count' => $capiPendingCount,
                'capi_success_rate' => $paidConsentedCount > 0 ? round(($capiSentCount / $paidConsentedCount) * 100, 1) : 0.0,
                'pending_capi_orders' => $pendingCapiOrders,
            ],
            'ga4_tracking' => [
                'paid_consented_orders' => $paidConsentedCount,
                'sent_count' => $ga4SentCount,
                'pending_count' => $ga4PendingCount,
                'success_rate' => $paidConsentedCount > 0 ? round(($ga4SentCount / $paidConsentedCount) * 100, 1) : 0.0,
                'pending_orders' => $pendingGa4Orders,
            ],
            'webhook_health' => [
                'summary' => $webhookSummary,
                'recent' => $recentWebhooks,
            ],
        ];
    }

    /**
     * @return array{
     *     total: int,
     *     approved: int,
     *     pending: int,
     *     verified: int,
     *     replied: int,
     *     average_rating: float,
     *     distribution: array<int, array{rating: int, count: int, pct: float}>
     * }
     */
    public function reviewModuleStats(): array
    {
        $total = Review::query()->count();
        $approved = Review::query()->where('is_approved', true)->count();
        $pending = $total - $approved;
        $verified = Review::query()->where('is_verified_buyer', true)->count();
        $replied = Review::query()->whereNotNull('admin_replied_at')->count();
        $avgRating = $total > 0 ? round((float) Review::query()->avg('rating'), 2) : 0.0;

        $ratingCounts = Review::query()
            ->selectRaw('rating, COUNT(*) as aggregate')
            ->groupBy('rating')
            ->pluck('aggregate', 'rating');

        $distribution = [];
        foreach ([5, 4, 3, 2, 1] as $star) {
            $count = (int) ($ratingCounts[$star] ?? 0);
            $distribution[] = [
                'rating' => $star,
                'count' => $count,
                'pct' => $total > 0 ? round(($count / $total) * 100, 1) : 0.0,
            ];
        }

        return [
            'total' => $total,
            'approved' => $approved,
            'pending' => $pending,
            'verified' => $verified,
            'replied' => $replied,
            'average_rating' => $avgRating,
            'distribution' => $distribution,
        ];
    }

    /**
     * @return array{
     *     open: int,
     *     answered: int,
     *     closed: int,
     *     high_priority_open: int,
     *     overdue_24h: int,
     *     avg_first_response_minutes: float|null
     * }
     */
    public function ticketSlaStats(): array
    {
        $statusCounts = SupportTicket::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $highPriorityOpen = SupportTicket::query()
            ->where('status', 'open')
            ->where('priority', 'high')
            ->count();

        $overdue24h = SupportTicket::query()
            ->where('status', 'open')
            ->where('created_at', '<=', now()->subHours(24))
            ->count();

        $firstStaffReplies = SupportTicketReply::query()
            ->join('support_tickets', 'support_ticket_replies.support_ticket_id', '=', 'support_tickets.id')
            ->where('support_ticket_replies.is_staff', true)
            ->selectRaw('support_tickets.id, support_tickets.created_at as ticket_created_at, MIN(support_ticket_replies.created_at) as first_reply_at')
            ->groupBy('support_tickets.id', 'support_tickets.created_at')
            ->toBase()
            ->get();

        $totalMinutes = 0.0;
        $sampleCount = 0;
        foreach ($firstStaffReplies as $row) {
            if (! $row->ticket_created_at || ! $row->first_reply_at) {
                continue;
            }
            $created = CarbonImmutable::parse((string) $row->ticket_created_at);
            $replied = CarbonImmutable::parse((string) $row->first_reply_at);
            if ($replied->gte($created)) {
                $totalMinutes += $created->diffInMinutes($replied);
                $sampleCount++;
            }
        }

        return [
            'open' => (int) ($statusCounts['open'] ?? 0),
            'answered' => (int) ($statusCounts['answered'] ?? 0),
            'closed' => (int) ($statusCounts['closed'] ?? 0),
            'high_priority_open' => $highPriorityOpen,
            'overdue_24h' => $overdue24h,
            'avg_first_response_minutes' => $sampleCount > 0 ? round($totalMinutes / $sampleCount, 1) : null,
        ];
    }

    /**
     * @return array{total: int, unanswered: int, answered: int, published: int, avg_answer_hours: float|null}
     */
    public function questionModuleStats(): array
    {
        $total = ProductQuestion::query()->count();
        $unanswered = ProductQuestion::query()->whereNull('answer')->count();
        $answered = $total - $unanswered;
        $published = ProductQuestion::query()->where('is_published', true)->count();

        $answeredRows = ProductQuestion::query()
            ->whereNotNull('answered_at')
            ->get(['created_at', 'answered_at']);

        $totalHours = 0.0;
        $samples = 0;
        foreach ($answeredRows as $row) {
            if ($row->created_at && $row->answered_at && $row->answered_at->gte($row->created_at)) {
                $totalHours += $row->created_at->diffInMinutes($row->answered_at) / 60;
                $samples++;
            }
        }

        return [
            'total' => $total,
            'unanswered' => $unanswered,
            'answered' => $answered,
            'published' => $published,
            'avg_answer_hours' => $samples > 0 ? round($totalHours / $samples, 1) : null,
        ];
    }

    /**
     * @return array{total_campaigns: int, total_targeted: int, total_sent: int, delivery_rate: float}
     */
    public function campaignModuleStats(): array
    {
        $agg = MarketingCampaign::query()
            ->selectRaw('COUNT(*) as total_campaigns, COALESCE(SUM(recipients_count), 0) as total_targeted, COALESCE(SUM(sent_count), 0) as total_sent')
            ->toBase()
            ->first();

        $targeted = (int) ($agg->total_targeted ?? 0);
        $sent = (int) ($agg->total_sent ?? 0);

        return [
            'total_campaigns' => (int) ($agg->total_campaigns ?? 0),
            'total_targeted' => $targeted,
            'total_sent' => $sent,
            'delivery_rate' => $targeted > 0 ? round(($sent / $targeted) * 100, 1) : 0.0,
        ];
    }

    /**
     * @return array{active_bundles: int, orders_count: int, items_sold: int, gross_revenue: float|null}
     */
    public function bundleModuleStats(bool $canFinance): array
    {
        $activeBundles = ProductBundle::query()->where('is_active', true)->count();

        $agg = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.status', 'paid')
            ->where('orders.total_amount', '>', 0)
            ->whereNotNull('order_items.bundle_id')
            ->selectRaw('COUNT(DISTINCT orders.id) as orders_count, COALESCE(SUM(order_items.quantity), 0) as items_sold, COALESCE(SUM(order_items.price * order_items.quantity), 0) as gross_revenue')
            ->toBase()
            ->first();

        return [
            'active_bundles' => $activeBundles,
            'orders_count' => (int) ($agg->orders_count ?? 0),
            'items_sold' => (int) ($agg->items_sold ?? 0),
            'gross_revenue' => $canFinance ? (float) ($agg->gross_revenue ?? 0.0) : null,
        ];
    }

    /**
     * @return array<int, array{key: string, label: string, total: int, member: int, guest: int}>
     */
    private function buildDownloadTrend(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): array
    {
        $chartEnd = $endDate ?? CarbonImmutable::now()->endOfDay();

        if ($startDate === null) {
            $earliestRaw = Download::query()->min('downloaded_at');
            $chartStart = is_string($earliestRaw) && trim($earliestRaw) !== ''
                ? CarbonImmutable::parse($earliestRaw)->startOfMonth()
                : $chartEnd->subMonths(5)->startOfMonth();
        } else {
            $chartStart = $startDate;
        }

        if ($chartStart->gt($chartEnd)) {
            $chartStart = $chartEnd->startOfMonth();
        }

        $daysSpan = $chartStart->diffInDays($chartEnd);
        $useMonthly = $daysSpan > 92 || $startDate === null;
        $driver = DB::connection()->getDriverName();

        $groupedRows = Download::query()
            ->where('downloaded_at', '>=', $chartStart)
            ->where('downloaded_at', '<=', $chartEnd)
            ->selectRaw(match ($driver) {
                'sqlite' => $useMonthly
                    ? "strftime('%Y-%m', downloaded_at) as bucket_key"
                    : "strftime('%Y-%m-%d', downloaded_at) as bucket_key",
                'pgsql' => $useMonthly
                    ? "to_char(downloaded_at, 'YYYY-MM') as bucket_key"
                    : "to_char(downloaded_at, 'YYYY-MM-DD') as bucket_key",
                default => $useMonthly
                    ? "DATE_FORMAT(downloaded_at, '%Y-%m') as bucket_key"
                    : "DATE_FORMAT(downloaded_at, '%Y-%m-%d') as bucket_key",
            })
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('SUM(CASE WHEN entitlement_id IS NOT NULL THEN 1 ELSE 0 END) as member_count')
            ->selectRaw('SUM(CASE WHEN order_item_id IS NOT NULL THEN 1 ELSE 0 END) as guest_count')
            ->groupBy('bucket_key')
            ->toBase()
            ->get();

        $grouped = [];
        foreach ($groupedRows as $row) {
            $key = (string) ($row->bucket_key ?? '');
            if ($key === '') {
                continue;
            }
            $grouped[$key] = [
                'total' => (int) $row->total_count,
                'member' => (int) $row->member_count,
                'guest' => (int) $row->guest_count,
            ];
        }

        $series = [];
        $interval = $useMonthly ? '1 month' : '1 day';
        $periodStart = $useMonthly ? $chartStart->startOfMonth() : $chartStart->startOfDay();
        $periodEnd = $useMonthly ? $chartEnd->startOfMonth() : $chartEnd->startOfDay();
        $keyFormat = $useMonthly ? 'Y-m' : 'Y-m-d';

        foreach (CarbonPeriod::create($periodStart, $interval, $periodEnd) as $date) {
            $key = $date->format($keyFormat);
            $label = $useMonthly ? $date->translatedFormat('M Y') : $date->format('d/m');

            $series[] = [
                'key' => $key,
                'label' => $label,
                'total' => $grouped[$key]['total'] ?? 0,
                'member' => $grouped[$key]['member'] ?? 0,
                'guest' => $grouped[$key]['guest'] ?? 0,
            ];
        }

        return $series;
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function parseUserAgent(string $userAgent): array
    {
        $ua = mb_strtolower($userAgent);

        if ($ua === '' || preg_match('/bot|crawl|spider|slurp|curl|wget|python|postman|httpclient/', $ua) === 1) {
            return ['Bot / Lainnya', 'Lainnya'];
        }

        $device = preg_match('/mobile|android|iphone|ipad|ipod|tablet/', $ua) === 1
            ? 'Mobile / Tablet'
            : 'Desktop';

        $browser = 'Lainnya';
        if (str_contains($ua, 'edg/') || str_contains($ua, 'edge/')) {
            $browser = 'Edge';
        } elseif (str_contains($ua, 'firefox/')) {
            $browser = 'Firefox';
        } elseif (str_contains($ua, 'chrome/') || str_contains($ua, 'crios/')) {
            $browser = 'Chrome';
        } elseif (str_contains($ua, 'safari/')) {
            $browser = 'Safari';
        }

        return [$device, $browser];
    }

    /**
     * Build marketing channel performance (first-party) plus cached GSC and GA4 snapshots.
     *
     * @return array<string, mixed>
     */
    public function marketingAndSeoAnalytics(?CarbonImmutable $startDate, ?CarbonImmutable $endDate, string $rangeKey, bool $canFinance, bool $canManageSettings): array
    {
        $hasShareTables = Schema::hasTable('share_links') && Schema::hasTable('share_link_clicks');
        $hasSnapshots = Schema::hasTable('external_analytics_snapshots');

        $totalClicks = 0;
        $clicksByPlatform = [];
        $clicksByLinkId = [];

        if ($hasShareTables) {
            $clickBase = ShareLinkClick::query()
                ->when($startDate, fn (Builder $q) => $q->where('share_link_clicks.created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('share_link_clicks.created_at', '<=', $endDate));

            $totalClicks = (clone $clickBase)->count();

            $clickPlatformRows = (clone $clickBase)
                ->join('share_links', 'share_link_clicks.share_link_id', '=', 'share_links.id')
                ->selectRaw('share_links.platform, COUNT(*) as clicks')
                ->groupBy('share_links.platform')
                ->toBase()
                ->get();

            foreach ($clickPlatformRows as $row) {
                $key = strtolower(trim((string) $row->platform));
                $clicksByPlatform[$key] = (int) $row->clicks;
            }

            $clickLinkRows = (clone $clickBase)
                ->selectRaw('share_link_id, COUNT(*) as clicks')
                ->groupBy('share_link_id')
                ->toBase()
                ->get();

            foreach ($clickLinkRows as $row) {
                $clicksByLinkId[(int) $row->share_link_id] = (int) $row->clicks;
            }
        }

        $paidOrdersQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '>', 0);
        $this->applyPaidDateFilter($paidOrdersQuery, $startDate, $endDate);

        $attributedOrdersQuery = (clone $paidOrdersQuery)
            ->where(function (Builder $q): void {
                $q->whereNotNull('share_link_id')
                    ->orWhereNotNull('utm_source');
            });

        $attributedPaidOrders = (clone $attributedOrdersQuery)->count();
        $attributedRevenue = $canFinance ? (float) (clone $attributedOrdersQuery)->sum('total_amount') : null;
        $conversionRate = $totalClicks > 0 ? round(($attributedPaidOrders / $totalClicks) * 100, 1) : 0.0;

        $ordersByPlatformRaw = (clone $paidOrdersQuery)
            ->selectRaw('utm_source, COUNT(*) as orders_count, SUM(total_amount) as revenue')
            ->groupBy('utm_source')
            ->toBase()
            ->get();

        $platformOrderMap = [];
        foreach ($ordersByPlatformRaw as $row) {
            $rawSource = strtolower(trim((string) ($row->utm_source ?? '')));
            $sourceKey = $rawSource !== '' ? $rawSource : 'direct';
            if (! isset($platformOrderMap[$sourceKey])) {
                $platformOrderMap[$sourceKey] = ['orders' => 0, 'revenue' => 0.0];
            }
            $platformOrderMap[$sourceKey]['orders'] += (int) $row->orders_count;
            $platformOrderMap[$sourceKey]['revenue'] += (float) $row->revenue;
        }

        $allPlatforms = collect(array_keys($clicksByPlatform))
            ->merge(array_keys($platformOrderMap))
            ->unique()
            ->values();

        $platforms = $allPlatforms->map(function (string $platformKey) use ($clicksByPlatform, $platformOrderMap, $canFinance): array {
            $clicks = (int) ($clicksByPlatform[$platformKey] ?? 0);
            $orders = (int) ($platformOrderMap[$platformKey]['orders'] ?? 0);
            $revenue = $canFinance ? (float) ($platformOrderMap[$platformKey]['revenue'] ?? 0.0) : null;
            $label = $platformKey === 'direct' ? 'Kunjungan Langsung' : ShareLink::platformLabel($platformKey);

            return [
                'platform' => $platformKey,
                'label' => $label,
                'clicks' => $clicks,
                'paid_orders' => $orders,
                'revenue' => $revenue,
                'conversion_rate' => $clicks > 0 ? round(($orders / $clicks) * 100, 1) : null,
            ];
        })
            ->sortByDesc(fn (array $row): array => [$row['paid_orders'], $row['clicks']])
            ->values()
            ->all();

        $topShareLinks = [];
        if ($hasShareTables) {
            $linkOrdersRaw = (clone $paidOrdersQuery)
                ->whereNotNull('share_link_id')
                ->selectRaw('share_link_id, COUNT(*) as orders_count, SUM(total_amount) as revenue')
                ->groupBy('share_link_id')
                ->toBase()
                ->get()
                ->keyBy('share_link_id');

            $shareLinks = ShareLink::query()
                ->orderByDesc('clicks_count')
                ->limit(25)
                ->get();

            $topShareLinks = $shareLinks->map(function (ShareLink $link) use ($clicksByLinkId, $linkOrdersRaw, $canFinance): array {
                $ordersRow = $linkOrdersRaw->get($link->id);
                $clicks = (int) ($clicksByLinkId[$link->id] ?? 0);
                $orders = (int) ($ordersRow->orders_count ?? 0);

                return [
                    'id' => $link->id,
                    'name' => $link->name,
                    'code' => $link->code,
                    'short_url' => $link->shortUrl(),
                    'platform_label' => ShareLink::platformLabel($link->platform),
                    'placement_label' => ShareLink::placementLabel($link->placement),
                    'clicks' => $clicks,
                    'paid_orders' => $orders,
                    'revenue' => $canFinance ? (float) ($ordersRow->revenue ?? 0.0) : null,
                    'conversion_rate' => $clicks > 0 ? round(($orders / $clicks) * 100, 1) : 0.0,
                    'is_active' => (bool) $link->is_active,
                ];
            })
                ->sortByDesc(fn (array $row): array => [$row['paid_orders'], $row['clicks']])
                ->take(10)
                ->values()
                ->all();
        }

        $visitorSharesRaw = (clone $paidOrdersQuery)
            ->whereIn('utm_medium', ['product_share', 'article_share'])
            ->selectRaw('utm_source, utm_medium, utm_campaign, COUNT(*) as orders_count, SUM(total_amount) as revenue')
            ->groupBy('utm_source', 'utm_medium', 'utm_campaign')
            ->orderByDesc('orders_count')
            ->limit(15)
            ->toBase()
            ->get();

        $visitorShares = $visitorSharesRaw->map(fn (object $row): array => [
            'platform_label' => ShareLink::platformLabel((string) $row->utm_source),
            'content_type_label' => $row->utm_medium === 'article_share' ? 'Artikel' : 'Produk',
            'campaign' => (string) ($row->utm_campaign ?: '-'),
            'paid_orders' => (int) $row->orders_count,
            'revenue' => $canFinance ? (float) $row->revenue : null,
        ])->values()->all();

        $snapshotRange = in_array($rangeKey, ['7d', '30d', '90d'], true) ? $rangeKey : '30d';
        $insightsConfig = app(GoogleInsightsService::class)->getConfig();
        $gscSnapshot = null;
        $ga4Snapshot = null;

        if ($hasSnapshots) {
            $gscRecord = ExternalAnalyticsSnapshot::query()
                ->where('provider', 'gsc')
                ->where('range_key', $snapshotRange)
                ->first();
            if ($gscRecord) {
                $gscSnapshot = [
                    'data' => $gscRecord->payload !== [] ? $gscRecord->payload : null,
                    'synced_at' => $gscRecord->synced_at?->toIso8601String(),
                    'error' => $gscRecord->last_error,
                ];
            }

            $ga4Record = ExternalAnalyticsSnapshot::query()
                ->where('provider', 'ga4')
                ->where('range_key', $snapshotRange)
                ->first();
            if ($ga4Record) {
                $ga4Snapshot = [
                    'data' => $ga4Record->payload !== [] ? $ga4Record->payload : null,
                    'synced_at' => $ga4Record->synced_at?->toIso8601String(),
                    'error' => $ga4Record->last_error,
                ];
            }
        }

        return [
            'summary' => [
                'total_clicks' => $totalClicks,
                'attributed_paid_orders' => $attributedPaidOrders,
                'attributed_revenue' => $attributedRevenue,
                'conversion_rate' => $conversionRate,
            ],
            'platforms' => $platforms,
            'top_share_links' => $topShareLinks,
            'visitor_shares' => $visitorShares,
            'google_insights' => [
                'connected' => $insightsConfig['connected'],
                'has_gsc_site' => $insightsConfig['gsc_site_url'] !== '',
                'has_ga4_property' => $insightsConfig['ga4_property_id'] !== '',
                'last_synced_at' => $insightsConfig['last_synced_at'],
                'last_error' => $insightsConfig['last_error'],
                'snapshot_range' => $snapshotRange,
                'can_manage_settings' => $canManageSettings,
                'gsc' => $gscSnapshot,
                'ga4' => $ga4Snapshot,
            ],
            'can_finance' => $canFinance,
        ];
    }

    /**
     * @param  Builder<Order>  $query
     */
    private function applyPaidDateFilter(Builder $query, ?CarbonImmutable $startDate, ?CarbonImmutable $endDate): void
    {
        if ($startDate) {
            $query->where(function (Builder $q) use ($startDate): void {
                $q->where('paid_at', '>=', $startDate)
                    ->orWhere(fn (Builder $fallback) => $fallback->whereNull('paid_at')->where('created_at', '>=', $startDate));
            });
        }

        if ($endDate) {
            $query->where(function (Builder $q) use ($endDate): void {
                $q->where('paid_at', '<=', $endDate)
                    ->orWhere(fn (Builder $fallback) => $fallback->whereNull('paid_at')->where('created_at', '<=', $endDate));
            });
        }
    }

    /**
     * @param  Builder<OrderItem>  $query
     */
    private function applyJoinedPaidDateFilter(Builder $query, ?CarbonImmutable $startDate, ?CarbonImmutable $endDate): void
    {
        if ($startDate) {
            $query->where(function (Builder $q) use ($startDate): void {
                $q->where('orders.paid_at', '>=', $startDate)
                    ->orWhere(fn (Builder $fallback) => $fallback->whereNull('orders.paid_at')->where('orders.created_at', '>=', $startDate));
            });
        }

        if ($endDate) {
            $query->where(function (Builder $q) use ($endDate): void {
                $q->where('orders.paid_at', '<=', $endDate)
                    ->orWhere(fn (Builder $fallback) => $fallback->whereNull('orders.paid_at')->where('orders.created_at', '<=', $endDate));
            });
        }
    }
}
