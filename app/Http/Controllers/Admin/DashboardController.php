<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAlert;
use App\Models\Download;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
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

        $range = $this->queryString($request, 'range', '30d');
        $startDateInput = $this->queryString($request, 'start_date');
        $endDateInput = $this->queryString($request, 'end_date');

        [$startDate, $endDate, $activeRange] = $this->resolveDateRange($range, $startDateInput, $endDateInput);

        $paidOrdersQuery = Order::query()->where('status', 'paid');
        $this->applyPaidDateFilter($paidOrdersQuery, $startDate, $endDate);

        $totalOrders = (clone $paidOrdersQuery)->count();
        $totalRevenue = $canFinance ? (float) (clone $paidOrdersQuery)->sum('total_amount') : null;
        $averageOrderValue = $canFinance
            ? ($totalOrders > 0 ? round(((float) $totalRevenue) / $totalOrders) : 0.0)
            : null;

        $totalMembers = User::where('role', 'member')->count();
        $newMembers = User::query()
            ->where('role', 'member')
            ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
            ->count();

        $totalDownloads = Download::query()
            ->when($startDate, fn (Builder $q) => $q->where('downloaded_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('downloaded_at', '<=', $endDate))
            ->count();

        $statusBreakdown = null;
        if ($canOrders) {
            $statusCountsRaw = Order::query()
                ->where('status', '!=', 'paid')
                ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate))
                ->selectRaw('status, COUNT(*) as aggregate')
                ->groupBy('status')
                ->pluck('aggregate', 'status');

            $statusBreakdown = [
                'paid' => $totalOrders,
                'pending' => (int) ($statusCountsRaw['pending'] ?? 0),
                'failed' => (int) ($statusCountsRaw['failed'] ?? 0),
                'expired' => (int) ($statusCountsRaw['expired'] ?? 0),
                'cancelled' => (int) ($statusCountsRaw['cancelled'] ?? 0),
                'refunded' => (int) ($statusCountsRaw['refunded'] ?? 0),
            ];
        }

        $revenueChart = $canFinance ? $this->buildRevenueChart($startDate, $endDate) : [];

        $topProducts = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->where('orders.status', 'paid')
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

        $topCouponsQuery = Order::query()
            ->where('status', 'paid')
            ->whereNotNull('coupon_code')
            ->where('coupon_code', '!=', '');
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

        $funnelSummary = app(FunnelAnalyticsService::class)->summarize($startDate, $endDate);

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'revenue' => $totalRevenue,
                'orders' => $totalOrders,
                'members' => $totalMembers,
                'new_members' => $newMembers,
                'average_order_value' => $averageOrderValue,
                'total_downloads' => $totalDownloads,
                'status_breakdown' => $statusBreakdown,
                'repeat_customer_rate' => $funnelSummary['repeat_customer_rate'],
            ],
            'funnelSummary' => $funnelSummary,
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
     * @return array<int, array{key: string, label: string, revenue: float, orders: int}>
     */
    private function buildRevenueChart(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): array
    {
        $chartEnd = $endDate ?? CarbonImmutable::now()->endOfDay();
        $chartStart = $startDate ?? $chartEnd->subMonths(5)->startOfMonth();

        $daysSpan = $chartStart->diffInDays($chartEnd);
        $useMonthly = $daysSpan > 92 || $startDate === null;

        $ordersQuery = Order::query()
            ->where('status', 'paid')
            ->select(['id', 'total_amount', 'paid_at', 'created_at']);
        $this->applyPaidDateFilter($ordersQuery, $chartStart, $chartEnd);
        $orders = $ordersQuery->get();

        $grouped = [];
        foreach ($orders as $order) {
            $timestamp = $order->paid_at ?? $order->created_at;
            if (! $timestamp) {
                continue;
            }
            $bucketKey = $useMonthly ? $timestamp->format('Y-m') : $timestamp->format('Y-m-d');
            if (! isset($grouped[$bucketKey])) {
                $grouped[$bucketKey] = ['revenue' => 0.0, 'orders' => 0];
            }
            $grouped[$bucketKey]['revenue'] += (float) $order->total_amount;
            $grouped[$bucketKey]['orders']++;
        }

        $series = [];
        $interval = $useMonthly ? '1 month' : '1 day';
        $periodStart = $useMonthly ? $chartStart->startOfMonth() : $chartStart->startOfDay();
        $periodEnd = $useMonthly ? $chartEnd->startOfMonth() : $chartEnd->startOfDay();

        foreach (CarbonPeriod::create($periodStart, $interval, $periodEnd) as $date) {
            $key = $useMonthly ? $date->format('Y-m') : $date->format('Y-m-d');
            $label = $useMonthly ? $date->translatedFormat('M Y') : $date->format('d/m');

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
