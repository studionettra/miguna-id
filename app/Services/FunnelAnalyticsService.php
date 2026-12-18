<?php

namespace App\Services;

use App\Models\FunnelEvent;
use App\Models\Order;
use Carbon\CarbonImmutable;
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

        if ($eventType === 'product_view' && $productId !== null && ($userId !== null || $sessionHash !== null)) {
            $alreadyViewedToday = FunnelEvent::query()
                ->where('event_type', 'product_view')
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

            if ($alreadyViewedToday) {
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
     *     view_to_cart_rate: float,
     *     cart_to_checkout_rate: float,
     *     checkout_to_paid_rate: float,
     *     repeat_customer_rate: float
     * }
     */
    public function summarize(?CarbonImmutable $startDate, ?CarbonImmutable $endDate): array
    {
        $counts = [
            'product_view' => 0,
            'add_to_cart' => 0,
            'checkout_started' => 0,
            'order_paid' => 0,
        ];

        if (Schema::hasTable('funnel_events')) {
            $raw = FunnelEvent::query()
                ->when($startDate, fn ($q) => $q->where('created_at', '>=', $startDate))
                ->when($endDate, fn ($q) => $q->where('created_at', '<=', $endDate))
                ->selectRaw('event_type, COUNT(*) as aggregate')
                ->groupBy('event_type')
                ->pluck('aggregate', 'event_type');

            foreach (array_keys($counts) as $type) {
                $counts[$type] = (int) ($raw[$type] ?? 0);
            }
        }

        $views = $counts['product_view'];
        $carts = $counts['add_to_cart'];
        $checkouts = $counts['checkout_started'];
        $paid = $counts['order_paid'];

        $buyerOrderCounts = Order::query()
            ->where('status', 'paid')
            ->whereNotNull('customer_email')
            ->where('customer_email', '!=', '')
            ->selectRaw('LOWER(customer_email) as email_key, COUNT(*) as orders_count')
            ->groupByRaw('LOWER(customer_email)')
            ->pluck('orders_count', 'email_key');

        $uniqueBuyers = $buyerOrderCounts->count();
        $repeatBuyers = $buyerOrderCounts->filter(fn ($cnt): bool => (int) $cnt >= 2)->count();
        $repeatRate = $uniqueBuyers > 0 ? round(($repeatBuyers / $uniqueBuyers) * 100, 1) : 0.0;

        return [
            'product_views' => $views,
            'add_to_carts' => $carts,
            'checkouts' => $checkouts,
            'paid_orders' => $paid,
            'view_to_cart_rate' => $views > 0 ? round(($carts / $views) * 100, 1) : 0.0,
            'cart_to_checkout_rate' => $carts > 0 ? round(($checkouts / $carts) * 100, 1) : 0.0,
            'checkout_to_paid_rate' => $checkouts > 0 ? round(($paid / $checkouts) * 100, 1) : 0.0,
            'repeat_customer_rate' => $repeatRate,
        ];
    }
}
