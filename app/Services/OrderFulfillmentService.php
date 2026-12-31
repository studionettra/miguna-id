<?php

namespace App\Services;

use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\SendGa4PurchaseEventJob;
use App\Jobs\SendMetaPurchaseEventJob;
use App\Models\Order;
use App\Models\ProductVariationDeliverable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class OrderFulfillmentService
{
    public function __construct(
        private readonly EntitlementService $entitlementService,
        private readonly LicenseService $licenseService,
        private readonly OrderNotificationService $orderNotificationService,
    ) {}

    /**
     * Mark an order as paid atomically, grant entitlements, issue licenses, and dispatch notifications/Drive access.
     */
    public function markAsPaid(Order $order, ?string $channelId = null, bool $allowClosedOrders = false, string $source = 'payment_gateway'): void
    {
        $blockedClosedStatus = null;

        $becamePaid = DB::transaction(function () use ($order, $channelId, $allowClosedOrders, &$blockedClosedStatus): bool {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (! $lockedOrder || $lockedOrder->status === 'paid') {
                return false;
            }

            if (! $allowClosedOrders && in_array($lockedOrder->status, ['expired', 'cancelled', 'refunded', 'failed'], true)) {
                $blockedClosedStatus = $lockedOrder->status;

                return false;
            }

            $updateData = [
                'status' => 'paid',
                'paid_at' => now(),
            ];

            if ($channelId !== null && $channelId !== '') {
                $updateData['payment_method'] = $channelId;
            }

            $lockedOrder->update($updateData);
            $this->entitlementService->grantForOrder($lockedOrder);
            $this->licenseService->issueForOrder($lockedOrder);

            // Auto-initialize fulfillment tracking on order items that include a booking/assisted-deploy service.
            $lockedOrder->loadMissing('items.productVariation.deliverables');
            foreach ($lockedOrder->items as $orderItem) {
                $hasBooking = $orderItem->productVariation?->deliverables
                    ->contains(fn (ProductVariationDeliverable $d): bool => $d->is_active && $d->type === ProductVariationDeliverable::TYPE_BOOKING) ?? false;

                if ($hasBooking && $orderItem->fulfillment_status === null) {
                    $orderItem->update(['fulfillment_status' => 'awaiting_schedule']);
                }
            }

            return true;
        });

        if ($blockedClosedStatus !== null) {
            Log::warning('Paid notification received for closed order; automatic activation blocked', [
                'source' => $source,
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $blockedClosedStatus,
                'external_id' => $order->external_id,
                'channel_id' => $channelId,
            ]);

            app(AdminAuditService::class)->raiseAlert(
                type: 'late_payment_closed_order',
                severity: 'critical',
                title: "Pembayaran Terlambat pada Pesanan #{$order->order_number} ({$blockedClosedStatus})",
                message: "DOKU mengirim status lunas untuk pesanan #{$order->order_number} yang sudah berstatus {$blockedClosedStatus}. Tinjau manual untuk aktivasi atau refund.",
                context: [
                    'source' => $source,
                    'order_id' => $order->id,
                    'order_number' => $order->order_number,
                    'status' => $blockedClosedStatus,
                    'external_id' => $order->external_id,
                    'channel_id' => $channelId,
                ]
            );

            return;
        }

        if ($becamePaid) {
            $order->refresh();
            $this->orderNotificationService->sendPaidNotifications($order);
            app(ReferralService::class)->issueRewardForOrder($order);
            app(FunnelAnalyticsService::class)->record('order_paid', orderId: $order->id, userId: $order->user_id);

            if ($order->items()->whereHas('productVariation', fn ($q) => $q->where('access_strategy', 'gdrive_restricted'))->exists()) {
                GrantGoogleDriveAccessJob::dispatch($order->id);
            }

            if ($order->meta_consent_granted && app(MetaConversionsApiService::class)->isEnabled()) {
                SendMetaPurchaseEventJob::dispatch($order->id);
            }

            if ($order->meta_consent_granted && app(Ga4MeasurementProtocolService::class)->isEnabled()) {
                SendGa4PurchaseEventJob::dispatch($order->id);
            }
        }
    }
}
