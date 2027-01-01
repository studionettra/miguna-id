<?php

namespace App\Services;

use App\Models\FunnelEvent;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class FunnelAnalyticsService
{
    public function record(string $eventType, ?int $productId = null, ?int $orderId = null, ?int $userId = null): void
    {
        if (! Schema::hasTable('funnel_events')) {
            return;
        }

        $sessionId = session()->isStarted() ? session()->getId() : '';
        $sessionHash = $sessionId !== '' ? hash('sha256', $sessionId) : null;

        if (in_array($eventType, ['product_view', 'add_to_cart'], true) && $productId !== null && ($userId !== null || $sessionHash !== null)) {
            $alreadyRecordedToday = FunnelEvent::query()
                ->where('event_type', $eventType)
                ->where('product_id', $productId)
                ->where(function ($q) use ($userId, $sessionHash): void {
                    if ($userId !== null) {
                        $q->where('user_id', $userId);
                    } elseif ($sessionHash !== null) {
                        $q->where('session_hash', $sessionHash);
                    }
                })
                ->where('created_at', '>=', now()->startOfDay())
                ->exists();

            if ($alreadyRecordedToday) {
                return;
            }
        }

        if (in_array($eventType, ['checkout_started', 'order_paid'], true) && $orderId !== null) {
            $alreadyRecordedForOrder = FunnelEvent::query()
                ->where('event_type', $eventType)
                ->where('order_id', $orderId)
                ->exists();

            if ($alreadyRecordedForOrder) {
                return;
            }
        }

        FunnelEvent::create([
            'event_type' => $eventType,
            'product_id' => $productId,
            'order_id' => $orderId,
            'user_id' => $userId,
            'session_hash' => $sessionHash,
            'created_at' => now(),
        ]);
    }

    /**
     * @return array{
     *     product_views: int,
     *     add_to_carts: int,
     *     checkouts: int,
     *     paid_orders: int,
     *     free_claims: int,
     *     view_to_cart_rate: float,
     *     cart_to_checkout_rate: float,
     *     checkout_to_paid_rate: float,
     *     repeat_customer_rate: float,
     *     repeat_buyers_count: int,
     *     unique_buyers_count: int
     * }
     */
    public function summarize(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): array
    {
        $views = 0;
        $carts = 0;
        $checkouts = 0;
        $paid = 0;

        if (Schema::hasTable('funnel_events')) {
            $views = $this->baseDateQuery('product_view', $startDate, $endDate)->count();
            $carts = $this->baseDateQuery('add_to_cart', $startDate, $endDate)->count();

            $checkouts = $this->baseDateQuery('checkout_started', $startDate, $endDate)
                ->where(function (Builder $q): void {
                    $q->whereNull('order_id')
                        ->orWhereHas('order', fn (Builder $orderQuery) => $orderQuery->where('total_amount', '>', 0));
                })
                ->count();

            $paid = $this->baseDateQuery('order_paid', $startDate, $endDate)
                ->where(function (Builder $q): void {
                    $q->whereNull('order_id')
                        ->orWhereHas('order', fn (Builder $orderQuery) => $orderQuery
                            ->where('status', 'paid')
                            ->where('total_amount', '>', 0));
                })
                ->count();
        }

        $freeClaimsQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '<=', 0);
        $this->applyPaidDateFilter($freeClaimsQuery, $startDate, $endDate);
        $freeClaims = $freeClaimsQuery->count();

        $periodBuyersQuery = Order::query()
            ->where('status', 'paid')
            ->where('total_amount', '>', 0)
            ->whereNotNull('customer_email')
            ->where('customer_email', '!=', '');
        $this->applyPaidDateFilter($periodBuyersQuery, $startDate, $endDate);

        $periodBuyerEmails = $periodBuyersQuery
            ->selectRaw('DISTINCT LOWER(customer_email) as email_key')
            ->pluck('email_key')
            ->filter(fn ($email): bool => is_string($email) && $email !== '')
            ->values();

        $uniqueBuyers = $periodBuyerEmails->count();
        $repeatBuyers = 0;

        if ($uniqueBuyers > 0) {
            $cumulativeQuery = Order::query()
                ->where('status', 'paid')
                ->where('total_amount', '>', 0)
                ->whereIn(DB::raw('LOWER(customer_email)'), $periodBuyerEmails->all());

            if ($endDate) {
                $this->applyPaidDateFilter($cumulativeQuery, null, $endDate);
            }

            $cumulativeRows = $cumulativeQuery
                ->selectRaw('customer_email, COUNT(*) as orders_count')
                ->groupBy('customer_email')
                ->toBase()
                ->get();

            $cumulativeByEmail = [];
            foreach ($cumulativeRows as $row) {
                $emailKey = strtolower(trim((string) ($row->customer_email ?? '')));
                if ($emailKey === '') {
                    continue;
                }
                $cumulativeByEmail[$emailKey] = ($cumulativeByEmail[$emailKey] ?? 0) + (int) $row->orders_count;
            }

            $repeatBuyers = collect($cumulativeByEmail)->filter(fn (int $cnt): bool => $cnt >= 2)->count();
        }

        $repeatRate = $uniqueBuyers > 0 ? round(($repeatBuyers / $uniqueBuyers) * 100, 1) : 0.0;

        return [
            'product_views' => $views,
            'add_to_carts' => $carts,
            'checkouts' => $checkouts,
            'paid_orders' => $paid,
            'free_claims' => $freeClaims,
            'view_to_cart_rate' => $views > 0 ? round(($carts / $views) * 100, 1) : 0.0,
            'cart_to_checkout_rate' => $carts > 0 ? round(($checkouts / $carts) * 100, 1) : 0.0,
            'checkout_to_paid_rate' => $checkouts > 0 ? round(($paid / $checkouts) * 100, 1) : 0.0,
            'repeat_customer_rate' => $repeatRate,
            'repeat_buyers_count' => $repeatBuyers,
            'unique_buyers_count' => $uniqueBuyers,
        ];
    }

    /**
     * Build per-product conversion funnel metrics combining funnel_events with paid order_items.
     *
     * @return array<int, array{id: int, title: string, slug: string, views: int, carts: int, paid_units: int, view_to_cart_rate: float, view_to_paid_rate: float}>
     */
    public function productFunnel(?CarbonImmutable $startDate, ?CarbonImmutable $endDate, int $limit = 5): array
    {
        if (! Schema::hasTable('funnel_events')) {
            return [];
        }

        $viewsByProduct = $this->baseDateQuery('product_view', $startDate, $endDate)
            ->whereNotNull('product_id')
            ->selectRaw('product_id, COUNT(*) as aggregate')
            ->groupBy('product_id')
            ->pluck('aggregate', 'product_id');

        $cartsByProduct = $this->baseDateQuery('add_to_cart', $startDate, $endDate)
            ->whereNotNull('product_id')
            ->selectRaw('product_id, COUNT(*) as aggregate')
            ->groupBy('product_id')
            ->pluck('aggregate', 'product_id');

        $paidByProduct = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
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
            ->selectRaw('order_items.product_id, SUM(order_items.quantity) as units_sold')
            ->groupBy('order_items.product_id')
            ->pluck('units_sold', 'order_items.product_id');

        $candidateIds = collect($viewsByProduct->keys())
            ->merge($cartsByProduct->keys())
            ->merge($paidByProduct->keys())
            ->map(fn ($id): int => (int) $id)
            ->unique()
            ->values();

        if ($candidateIds->isEmpty()) {
            return [];
        }

        $products = Product::query()
            ->whereIn('id', $candidateIds->all())
            ->get(['id', 'title', 'slug'])
            ->keyBy('id');

        $rows = [];
        foreach ($candidateIds as $productId) {
            $product = $products->get($productId);
            if (! $product) {
                continue;
            }

            $views = (int) ($viewsByProduct[$productId] ?? 0);
            $carts = (int) ($cartsByProduct[$productId] ?? 0);
            $paidUnits = (int) ($paidByProduct[$productId] ?? 0);

            $rows[] = [
                'id' => $productId,
                'title' => (string) $product->title,
                'slug' => (string) $product->slug,
                'views' => $views,
                'carts' => $carts,
                'paid_units' => $paidUnits,
                'view_to_cart_rate' => $views > 0 ? round(($carts / $views) * 100, 1) : 0.0,
                'view_to_paid_rate' => $views > 0 ? round(($paidUnits / $views) * 100, 1) : 0.0,
            ];
        }

        usort(
            $rows,
            static fn (array $a, array $b): int => [$b['views'], $b['carts'], $b['paid_units']] <=> [$a['views'], $a['carts'], $a['paid_units']]
        );

        return array_slice($rows, 0, $limit);
    }

    /**
     * @return Builder<FunnelEvent>
     */
    private function baseDateQuery(string $eventType, ?CarbonImmutable $startDate, ?CarbonImmutable $endDate): Builder
    {
        return FunnelEvent::query()
            ->where('event_type', $eventType)
            ->when($startDate, fn (Builder $q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn (Builder $q) => $q->where('created_at', '<=', $endDate));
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
}
