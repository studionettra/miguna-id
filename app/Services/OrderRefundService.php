<?php

namespace App\Services;

use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Mail\OrderRefundedMail;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderRefundService
{
    public function __construct(
        private readonly AdminAuditService $auditService,
    ) {}

    /**
     * Process a full or partial refund for a paid order, revoking entitlements, licenses, and Google Drive access.
     * Coupon usage is intentionally kept consumed to prevent coupon abuse.
     *
     * @return array{success: bool, message: string}
     */
    public function refund(Order $order, ?float $refundAmount, string $reason, ?int $adminId = null): array
    {
        $driveRevocations = [];
        $refundedOrder = null;

        $result = DB::transaction(function () use ($order, $refundAmount, $reason, $adminId, &$driveRevocations, &$refundedOrder): array {
            $lockedOrder = Order::query()
                ->with(['items.productVariation', 'user'])
                ->whereKey($order->id)
                ->lockForUpdate()
                ->first();

            if (! $lockedOrder) {
                return ['success' => false, 'message' => 'Pesanan tidak ditemukan.'];
            }

            if ($lockedOrder->status !== 'paid') {
                return ['success' => false, 'message' => 'Hanya pesanan berstatus lunas yang dapat diproses pengembalian dananya.'];
            }

            $amount = $refundAmount !== null ? round($refundAmount, 2) : (float) $lockedOrder->total_amount;
            if ($amount < 0 || $amount > (float) $lockedOrder->total_amount) {
                return ['success' => false, 'message' => 'Nominal pengembalian dana tidak valid.'];
            }

            $now = now();

            $lockedOrder->update([
                'status' => 'refunded',
                'refunded_at' => $now,
                'refund_amount' => $amount,
                'refund_reason' => trim($reason),
                'refunded_by' => $adminId,
            ]);

            $entitlements = Entitlement::query()
                ->with('productVariation')
                ->where('order_id', $lockedOrder->id)
                ->get();

            foreach ($entitlements as $entitlement) {
                if ($entitlement->revoked_at === null) {
                    $entitlement->update(['revoked_at' => $now]);
                }

                if ($entitlement->drive_permission_id && $entitlement->productVariation?->file_url) {
                    $driveRevocations[] = [
                        'file_url' => $entitlement->productVariation->file_url,
                        'permission_id' => $entitlement->drive_permission_id,
                        'entitlement_id' => $entitlement->id,
                    ];
                }
            }

            foreach ($lockedOrder->items as $item) {
                if ($item->drive_permission_id && $item->productVariation?->file_url) {
                    $alreadyQueued = collect($driveRevocations)->contains(
                        fn (array $entry): bool => $entry['permission_id'] === $item->drive_permission_id
                    );

                    if (! $alreadyQueued) {
                        $driveRevocations[] = [
                            'file_url' => $item->productVariation->file_url,
                            'permission_id' => $item->drive_permission_id,
                            'entitlement_id' => null,
                        ];
                    }
                }
            }

            License::query()
                ->where('order_id', $lockedOrder->id)
                ->whereNull('revoked_at')
                ->update(['revoked_at' => $now]);

            app(ReferralService::class)->revokeRewardForOrder($lockedOrder);

            $refundedOrder = $lockedOrder;

            return ['success' => true, 'message' => 'Pengembalian dana berhasil dicatat dan seluruh hak akses telah dicabut.'];
        });

        if (! $result['success'] || ! $refundedOrder) {
            return $result;
        }

        app(BookingSlotService::class)->cancelForRefundedOrder($refundedOrder);

        foreach ($driveRevocations as $revocation) {
            RevokeGoogleDriveAccessJob::dispatch(
                $revocation['file_url'],
                $revocation['permission_id'],
                $revocation['entitlement_id']
            );
        }

        $this->auditService->recordAudit(
            'order.refund',
            $refundedOrder,
            "Memproses pengembalian dana pesanan #{$refundedOrder->order_number} sebesar Rp".number_format((float) $refundedOrder->refund_amount, 0, ',', '.').'.',
            [
                'order_number' => $refundedOrder->order_number,
                'refund_amount' => $refundedOrder->refund_amount,
                'refund_reason' => $refundedOrder->refund_reason,
                'drive_revocations_dispatched' => count($driveRevocations),
            ]
        );

        $recipientEmail = $refundedOrder->customer_email ?: $refundedOrder->user?->email;
        if (is_string($recipientEmail) && trim($recipientEmail) !== '') {
            try {
                Mail::to($recipientEmail)->queue(new OrderRefundedMail($refundedOrder));
            } catch (\Throwable $e) {
                Log::error('Gagal menjadwalkan email konfirmasi refund.', [
                    'order_id' => $refundedOrder->id,
                    'email' => $recipientEmail,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $result;
    }
}
