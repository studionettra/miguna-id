<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAlert;
use App\Models\Coupon;
use App\Models\Download;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Referral;
use App\Models\User;
use App\Services\FunnelAnalyticsService;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $canFinance = (bool) $user?->hasPermission('manage-finance');
        $canOrders = (bool) $user?->hasPermission('manage-orders');
        $canOperations = (bool) $user?->hasPermission('manage-operations');
        $canMembers = (bool) $user?->hasPermission('manage-members');

        $range = $this->queryString($request, 'range', '30d');
        $startDateInput = $this->queryString($request, 'start_date');
        $endDateInput = $this->queryString($request, 'end_date');

        [$startDate, $endDate, $activeRange] = $this->resolveDateRange($range, $startDateInput, $endDateInput);

        $paidOrdersQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '>', 0);
        $this->applyPaidDateFilter($paidOrdersQuery, $startDate, $endDate);

        $totalOrders = (clone $paidOrdersQuery)->count();
        $totalRevenue = $canFinance ? (float) (clone $paidOrdersQuery)->sum('total_amount') : null;
        $averageOrderValue = $canFinance
            ? ($totalOrders > 0 ? round(((float) $totalRevenue) / $totalOrders) : 0.0)
            : null;

        $freeClaimsQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '<=', 0);
        $this->applyPaidDateFilter($freeClaimsQuery, $startDate, $endDate);
        $freeClaimsCount = $freeClaimsQuery->count();

        $totalRefunded = null;
        if ($canFinance) {
            $refundedAmountQuery = Order::query()->where('status', 'refunded');
            $this->applyRefundedDateFilter($refundedAmountQuery, $startDate, $endDate);
            $totalRefunded = (float) $refundedAmountQuery->sum(DB::raw('COALESCE(refund_amount, total_amount)'));
        }

        $totalMembers = User::where('role', 'member')->count();
        $newMembers = $this->countNewMembers($startDate, $endDate);
        $totalDownloads = $this->countDownloads($startDate, $endDate);

        $statusBreakdown = null;
        if ($canOrders) {
            $statusCountsRaw = Order::query()
                ->whereNotIn('status', ['paid', 'refunded'])
                ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
                ->selectRaw('status, COUNT(*) as aggregate')
                ->groupBy('status')
                ->pluck('aggregate', 'status');

            $refundedCountQuery = Order::query()->where('status', 'refunded');
            $this->applyRefundedDateFilter($refundedCountQuery, $startDate, $endDate);
            $refundedCount = $refundedCountQuery->count();

            $statusBreakdown = [
                'paid' => $totalOrders,
                'free' => $freeClaimsCount,
                'pending' => (int) ($statusCountsRaw['pending'] ?? 0),
                'failed' => (int) ($statusCountsRaw['failed'] ?? 0),
                'expired' => (int) ($statusCountsRaw['expired'] ?? 0),
                'cancelled' => (int) ($statusCountsRaw['cancelled'] ?? 0),
                'refunded' => $refundedCount,
            ];
        }

        $periodComparison = $this->buildPeriodComparison(
            $startDate,
            $endDate,
            $canFinance,
            $totalRevenue,
            $totalOrders,
            $averageOrderValue,
            $newMembers,
            $totalDownloads,
        );

        $revenueChart = $canFinance ? $this->buildRevenueChart($startDate, $endDate) : [];

        $topProducts = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->where('orders.status', 'paid')
            ->where('orders.total_amount', '>', 0)
            ->when($startDate, function ($q) use ($startDate): void {
                $q->where(function ($sub) use ($startDate): void {
                    $sub->where('orders.paid_at', '>=', $startDate)
                        ->orWhere(fn ($fallback) => $fallback->whereNull('orders.paid_at')->where('orders.created_at', '>=', $startDate));
                });
            })
            ->when($endDate, function ($q) use ($endDate): void {
                $q->where(function ($sub) use ($endDate): void {
                    $sub->where('orders.paid_at', '<=', $endDate)
                        ->orWhere(fn ($fallback) => $fallback->whereNull('orders.paid_at')->where('orders.created_at', '<=', $endDate));
                });
            })
            ->selectRaw('products.id, products.title, products.slug, SUM(order_items.quantity) as units_sold, SUM(order_items.price * order_items.quantity) as total_revenue')
            ->groupBy('products.id', 'products.title', 'products.slug')
            ->orderByDesc('units_sold')
            ->limit(5)
            ->toBase()
            ->get()
            ->map(function ($row) use ($canFinance): array {
                return [
                    'id' => (int) $row->id,
                    'title' => (string) $row->title,
                    'slug' => (string) $row->slug,
                    'units_sold' => (int) $row->units_sold,
                    'total_revenue' => $canFinance ? (float) $row->total_revenue : null,
                ];
            });

        $canViewPersonalCoupons = $canFinance || $canOrders || $canMembers;
        $topCouponsQuery = Order::query()
            ->where('status', 'paid')
            ->whereNotNull('coupon_code')
            ->where('coupon_code', '!=', '');
        if (! $canViewPersonalCoupons && Schema::hasTable('coupons')) {
            $topCouponsQuery->whereNotIn(
                'coupon_code',
                Coupon::query()->whereNotNull('owner_user_id')->select('code')
            );
        }
        $this->applyPaidDateFilter($topCouponsQuery, $startDate, $endDate);

        $topCoupons = $topCouponsQuery
            ->selectRaw('coupon_code, COUNT(*) as uses_count, SUM(discount_amount) as total_discount')
            ->groupBy('coupon_code')
            ->orderByDesc('uses_count')
            ->limit(5)
            ->toBase()
            ->get()
            ->map(function ($row) use ($canFinance): array {
                return [
                    'coupon_code' => (string) $row->coupon_code,
                    'uses_count' => (int) $row->uses_count,
                    'total_discount' => $canFinance ? (float) $row->total_discount : null,
                ];
            });

        $referralSummary = null;
        if ($canViewPersonalCoupons) {
            $referralOrdersQuery = Order::query()
                ->where('status', 'paid')
                ->whereNotNull('referral_code')
                ->where('referral_code', '!=', '');
            $this->applyPaidDateFilter($referralOrdersQuery, $startDate, $endDate);

            $referralOrdersCount = (clone $referralOrdersQuery)->count();
            $referralRevenue = $canFinance ? (float) (clone $referralOrdersQuery)->sum('total_amount') : null;
            $referralDiscount = $canFinance ? (float) (clone $referralOrdersQuery)->sum('discount_amount') : null;

            $rewardsIssued = Schema::hasTable('referrals')
                ? Referral::query()
                    ->where('status', 'rewarded')
                    ->when($startDate, fn (Builder $q) => $q->where('rewarded_at', '>=', $startDate))
                    ->when($endDate, fn (Builder $q) => $q->where('rewarded_at', '<=', $endDate))
                    ->count()
                : 0;

            $referralSummary = [
                'orders_count' => $referralOrdersCount,
                'revenue' => $referralRevenue,
                'discount' => $referralDiscount,
                'rewards_issued' => $rewardsIssued,
            ];
        }

        $bundleSummary = null;
        if ($canFinance || $canOrders) {
            $bundleQuery = OrderItem::query()
                ->join('orders', 'order_items.order_id', '=', 'orders.id')
                ->where('orders.status', 'paid')
                ->where('orders.total_amount', '>', 0)
                ->whereNotNull('order_items.bundle_id')
                ->when($startDate, function ($q) use ($startDate): void {
                    $q->where(function ($sub) use ($startDate): void {
                        $sub->where('orders.paid_at', '>=', $startDate)
                            ->orWhere(fn ($fallback) => $fallback->whereNull('orders.paid_at')->where('orders.created_at', '>=', $startDate));
                    });
                })
                ->when($endDate, function ($q) use ($endDate): void {
                    $q->where(function ($sub) use ($endDate): void {
                        $sub->where('orders.paid_at', '<=', $endDate)
                            ->orWhere(fn ($fallback) => $fallback->whereNull('orders.paid_at')->where('orders.created_at', '<=', $endDate));
                    });
                });

            $bundleAgg = $bundleQuery
                ->selectRaw('COUNT(DISTINCT orders.id) as orders_count, COALESCE(SUM(order_items.quantity), 0) as items_count, COALESCE(SUM(order_items.price * order_items.quantity), 0) as gross_revenue')
                ->toBase()
                ->first();

            $bundleSummary = [
                'orders_count' => (int) ($bundleAgg->orders_count ?? 0),
                'items_count' => (int) ($bundleAgg->items_count ?? 0),
                'gross_revenue' => $canFinance ? (float) ($bundleAgg->gross_revenue ?? 0.0) : null,
            ];
        }

        $recentOrders = $canOrders
            ? Order::with('user')->latest()->limit(5)->get()
            : [];

        $operationalAlerts = $canOperations
            ? [
                'unresolved_alerts' => Schema::hasTable('admin_alerts')
                    ? AdminAlert::whereNull('resolved_at')->count()
                    : 0,
                'failed_jobs' => Schema::hasTable('failed_jobs')
                    ? DB::table('failed_jobs')->count()
                    : 0,
                'suspicious_items' => OrderItem::whereNotNull('suspicious_flagged_at')->count()
                    + Entitlement::whereNotNull('suspicious_flagged_at')->count(),
            ]
            : null;

        $funnelAnalytics = app(FunnelAnalyticsService::class);
        $funnelSummary = $funnelAnalytics->summarize($startDate, $endDate);
        $productFunnel = $funnelAnalytics->productFunnel($startDate, $endDate, 5);

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'revenue' => $totalRevenue,
                'total_refunded' => $totalRefunded,
                'orders' => $totalOrders,
                'free_claims' => $freeClaimsCount,
                'members' => $totalMembers,
                'new_members' => $newMembers,
                'average_order_value' => $averageOrderValue,
                'total_downloads' => $totalDownloads,
                'status_breakdown' => $statusBreakdown,
                'repeat_customer_rate' => $funnelSummary['repeat_customer_rate'],
            ],
            'periodComparison' => $periodComparison,
            'funnelSummary' => $funnelSummary,
            'productFunnel' => $productFunnel,
            'referralSummary' => $referralSummary,
            'bundleSummary' => $bundleSummary,
            'revenueChart' => $revenueChart,
            'topProducts' => $topProducts,
            'topCoupons' => $topCoupons,
            'recentOrders' => $recentOrders,
            'operationalAlerts' => $operationalAlerts,
            'filters' => [
                'range' => $activeRange,
                'start_date' => $startDate ? $startDate->toDateString() : '',
                'end_date' => $endDate ? $endDate->toDateString() : '',
            ],
        ]);
    }

    /**
     * @return array{0: CarbonImmutable|null, 1: CarbonImmutable|null, 2: string}
     */
    private function resolveDateRange(string $range, string $startDateInput, string $endDateInput): array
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
     * @param  Builder<Order>  $query
     */
    private function applyRefundedDateFilter(Builder $query, ?CarbonImmutable $startDate, ?CarbonImmutable $endDate): void
    {
        if ($startDate) {
            $query->where(function (Builder $q) use ($startDate): void {
                $q->where('refunded_at', '>=', $startDate)
                    ->orWhere(fn (Builder $fallback) => $fallback->whereNull('refunded_at')->where('created_at', '>=', $startDate));
            });
        }

        if ($endDate) {
            $query->where(function (Builder $q) use ($endDate): void {
                $q->where('refunded_at', '<=', $endDate)
                    ->orWhere(fn (Builder $fallback) => $fallback->whereNull('refunded_at')->where('created_at', '<=', $endDate));
            });
        }
    }

    private function countNewMembers(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): int
    {
        return User::query()
            ->where('role', 'member')
            ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
            ->count();
    }

    private function countDownloads(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): int
    {
        return Download::query()
            ->when($startDate, fn (Builder $q) => $q->where('downloaded_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('downloaded_at', '<=', $endDate))
            ->count();
    }

    /**
     * @return array<string, array{previous: float|int, change_pct: float|null, direction: string}>|null
     */
    private function buildPeriodComparison(
        ?CarbonImmutable $startDate,
        ?CarbonImmutable $endDate,
        bool $canFinance,
        ?float $currentRevenue,
        int $currentOrders,
        ?float $currentAov,
        int $currentNewMembers,
        int $currentDownloads,
    ): ?array {
        if ($startDate === null || $endDate === null) {
            return null;
        }

        $spanDays = (int) $startDate->startOfDay()->diffInDays($endDate->startOfDay()) + 1;
        $prevEnd = $startDate->subDay()->endOfDay();
        $prevStart = $prevEnd->subDays(max(0, $spanDays - 1))->startOfDay();

        $prevPaidQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '>', 0);
        $this->applyPaidDateFilter($prevPaidQuery, $prevStart, $prevEnd);

        $prevOrders = (clone $prevPaidQuery)->count();
        $prevRevenue = $canFinance ? (float) (clone $prevPaidQuery)->sum('total_amount') : null;
        $prevAov = $canFinance
            ? ($prevOrders > 0 ? round(((float) $prevRevenue) / $prevOrders) : 0.0)
            : null;
        $prevNewMembers = $this->countNewMembers($prevStart, $prevEnd);
        $prevDownloads = $this->countDownloads($prevStart, $prevEnd);

        $comparison = [
            'orders' => $this->computeDelta($currentOrders, $prevOrders),
            'new_members' => $this->computeDelta($currentNewMembers, $prevNewMembers),
            'total_downloads' => $this->computeDelta($currentDownloads, $prevDownloads),
        ];

        if ($canFinance && $currentRevenue !== null) {
            $comparison['revenue'] = $this->computeDelta($currentRevenue, (float) $prevRevenue);
        }

        if ($canFinance && $currentAov !== null) {
            $comparison['average_order_value'] = $this->computeDelta($currentAov, (float) $prevAov);
        }

        return $comparison;
    }

    /**
     * @return array{previous: float|int, change_pct: float|null, direction: string}
     */
    private function computeDelta(float|int $current, float|int $previous): array
    {
        if ((float) $previous === 0.0) {
            if ((float) $current === 0.0) {
                return [
                    'previous' => $previous,
                    'change_pct' => 0.0,
                    'direction' => 'flat',
                ];
            }

            return [
                'previous' => $previous,
                'change_pct' => null,
                'direction' => $current > 0 ? 'up' : 'down',
            ];
        }

        $pct = round((($current - $previous) / $previous) * 100, 1);

        return [
            'previous' => $previous,
            'change_pct' => $pct,
            'direction' => $pct > 0 ? 'up' : ($pct < 0 ? 'down' : 'flat'),
        ];
    }

    /**
     * @return array<int, array{key: string, label: string, revenue: float, orders: int}>
     */
    private function buildRevenueChart(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): array
    {
        $chartEnd = $endDate ?? CarbonImmutable::now()->endOfDay();

        if ($startDate === null) {
            $earliestRaw = Order::query()
                ->where('status', 'paid')
                ->where('total_amount', '>', 0)
                ->selectRaw('MIN(COALESCE(paid_at, created_at)) as min_date')
                ->value('min_date');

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
        $monthsSpan = $chartStart->diffInMonths($chartEnd);

        if ($monthsSpan > 36) {
            $granularity = 'yearly';
        } elseif ($daysSpan > 92 || $startDate === null) {
            $granularity = 'monthly';
        } else {
            $granularity = 'daily';
        }

        $driver = DB::connection()->getDriverName();

        $ordersQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '>', 0);
        $this->applyPaidDateFilter($ordersQuery, $chartStart, $chartEnd);

        $groupedRows = $ordersQuery
            ->selectRaw(match ($driver) {
                'sqlite' => match ($granularity) {
                    'yearly' => "strftime('%Y', COALESCE(paid_at, created_at)) as bucket_key",
                    'monthly' => "strftime('%Y-%m', COALESCE(paid_at, created_at)) as bucket_key",
                    default => "strftime('%Y-%m-%d', COALESCE(paid_at, created_at)) as bucket_key",
                },
                'pgsql' => match ($granularity) {
                    'yearly' => "to_char(COALESCE(paid_at, created_at), 'YYYY') as bucket_key",
                    'monthly' => "to_char(COALESCE(paid_at, created_at), 'YYYY-MM') as bucket_key",
                    default => "to_char(COALESCE(paid_at, created_at), 'YYYY-MM-DD') as bucket_key",
                },
                default => match ($granularity) {
                    'yearly' => "DATE_FORMAT(COALESCE(paid_at, created_at), '%Y') as bucket_key",
                    'monthly' => "DATE_FORMAT(COALESCE(paid_at, created_at), '%Y-%m') as bucket_key",
                    default => "DATE_FORMAT(COALESCE(paid_at, created_at), '%Y-%m-%d') as bucket_key",
                },
            })
            ->selectRaw('COALESCE(SUM(total_amount), 0) as revenue_sum, COUNT(*) as orders_count')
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
                'revenue' => (float) $row->revenue_sum,
                'orders' => (int) $row->orders_count,
            ];
        }

        $series = [];
        if ($granularity === 'yearly') {
            $interval = '1 year';
            $periodStart = $chartStart->startOfYear();
            $periodEnd = $chartEnd->startOfYear();
            $keyFormat = 'Y';
        } elseif ($granularity === 'monthly') {
            $interval = '1 month';
            $periodStart = $chartStart->startOfMonth();
            $periodEnd = $chartEnd->startOfMonth();
            $keyFormat = 'Y-m';
        } else {
            $interval = '1 day';
            $periodStart = $chartStart->startOfDay();
            $periodEnd = $chartEnd->startOfDay();
            $keyFormat = 'Y-m-d';
        }

        foreach (CarbonPeriod::create($periodStart, $interval, $periodEnd) as $date) {
            $key = $date->format($keyFormat);
            $label = match ($granularity) {
                'yearly' => $date->format('Y'),
                'monthly' => $date->translatedFormat('M Y'),
                default => $date->format('d/m'),
            };

            $series[] = [
                'key' => $key,
                'label' => $label,
                'revenue' => round($grouped[$key]['revenue'] ?? 0.0),
                'orders' => $grouped[$key]['orders'] ?? 0,
            ];
        }

        return $series;
    }
}
