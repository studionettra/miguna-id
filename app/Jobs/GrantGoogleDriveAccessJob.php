<?php

namespace App\Jobs;

use App\Models\Entitlement;
use App\Models\Order;
use App\Services\AdminAuditService;
use App\Services\GoogleDrivePermissionService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class GrantGoogleDriveAccessJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /**
     * @var array<int, int>
     */
    public array $backoff = [10, 60, 300];

    public function __construct(
        public ?int $orderId = null,
        public ?int $entitlementId = null
    ) {}

    public function handle(GoogleDrivePermissionService $driveService): void
    {
        if ($this->entitlementId !== null) {
            $this->handleSingleEntitlement($driveService, $this->entitlementId);

            return;
        }

        if ($this->orderId === null) {
            return;
        }

        $order = Order::with(['items.productVariation', 'user'])->find($this->orderId);

        if (! $order || $order->status !== 'paid') {
            return;
        }

        $targetEmail = mb_strtolower(trim((string) ($order->google_email ?: $order->customer_email ?: $order->user?->email)));
        if ($targetEmail === '') {
            return;
        }

        foreach ($order->items as $item) {
            $variation = $item->productVariation;
            if (! $variation || $variation->access_strategy !== 'gdrive_restricted' || empty($variation->file_url)) {
                continue;
            }

            if ($item->drive_permission_id && $item->drive_access_email === $targetEmail) {
                $this->syncEntitlementPermission($order, $item->product_id, $item->product_variation_id, $item->drive_permission_id, $targetEmail);

                continue;
            }

            $permissionId = $driveService->grantReaderAccess($variation->file_url, $targetEmail);

            if ($permissionId !== null && $permissionId !== '') {
                $item->update([
                    'drive_permission_id' => $permissionId,
                    'drive_access_email' => $targetEmail,
                    'drive_granted_at' => now(),
                ]);

                $this->syncEntitlementPermission($order, $item->product_id, $item->product_variation_id, $permissionId, $targetEmail);
            }
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('Failed to grant Google Drive access', [
            'order_id' => $this->orderId,
            'entitlement_id' => $this->entitlementId,
            'error' => $exception?->getMessage(),
        ]);

        app(AdminAuditService::class)->raiseAlert(
            type: 'drive_grant_failed',
            severity: 'critical',
            title: 'Pemberian Akses Google Drive Gagal',
            message: 'Job GrantGoogleDriveAccessJob gagal setelah seluruh percobaan ulang.',
            context: [
                'order_id' => $this->orderId,
                'entitlement_id' => $this->entitlementId,
                'error' => $exception?->getMessage(),
            ]
        );
    }

    private function handleSingleEntitlement(GoogleDrivePermissionService $driveService, int $entitlementId): void
    {
        $entitlement = Entitlement::with(['productVariation', 'order', 'user'])->find($entitlementId);

        if (! $entitlement || $entitlement->revoked_at !== null) {
            return;
        }

        $variation = $entitlement->productVariation;
        if (! $variation || $variation->access_strategy !== 'gdrive_restricted' || empty($variation->file_url)) {
            return;
        }

        $targetEmail = mb_strtolower(trim((string) (
            $entitlement->drive_access_email
                ?: $entitlement->order?->google_email
                ?: $entitlement->order?->customer_email
                ?: $entitlement->user?->email
        )));

        if ($targetEmail === '') {
            return;
        }

        if ($entitlement->drive_permission_id && $entitlement->drive_access_email === $targetEmail) {
            return;
        }

        $permissionId = $driveService->grantReaderAccess($variation->file_url, $targetEmail);

        if ($permissionId !== null && $permissionId !== '') {
            $grantedAt = now();

            $entitlement->update([
                'drive_permission_id' => $permissionId,
                'drive_access_email' => $targetEmail,
                'drive_granted_at' => $grantedAt,
            ]);

            if ($entitlement->order_id) {
                $entitlement->order?->items()
                    ->where('product_id', $entitlement->product_id)
                    ->where('product_variation_id', $entitlement->product_variation_id)
                    ->update([
                        'drive_permission_id' => $permissionId,
                        'drive_access_email' => $targetEmail,
                        'drive_granted_at' => $grantedAt,
                    ]);
            }
        }
    }

    private function syncEntitlementPermission(
        Order $order,
        int $productId,
        int $variationId,
        string $permissionId,
        string $email
    ): void {
        if (! $order->user_id) {
            return;
        }

        Entitlement::where('user_id', $order->user_id)
            ->where('product_id', $productId)
            ->where('product_variation_id', $variationId)
            ->update([
                'drive_permission_id' => $permissionId,
                'drive_access_email' => $email,
                'drive_granted_at' => now(),
            ]);
    }
}
