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
use Illuminate\Support\Facades\DB;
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

            if ($this->isMemberEntitlementRevoked($order, $item->product_id, $item->product_variation_id)) {
                continue;
            }

            if ($item->drive_permission_id && $item->drive_access_email === $targetEmail) {
                $this->syncEntitlementPermission($order, $item->product_id, $item->product_variation_id, $item->drive_permission_id, $targetEmail);

                continue;
            }

            $existingPermissionId = $this->findExistingPermissionId($variation->file_url, $targetEmail, $item->product_id, $item->product_variation_id);
            $permissionId = $existingPermissionId ?? $driveService->grantReaderAccess($variation->file_url, $targetEmail);

            if ($permissionId !== null && $permissionId !== '') {
                $shouldCompensateRevoke = DB::transaction(function () use ($order, $item, $permissionId, $targetEmail): bool {
                    $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->first();
                    if (! $lockedOrder || $lockedOrder->status !== 'paid') {
                        return true;
                    }

                    if ($this->isMemberEntitlementRevoked($lockedOrder, $item->product_id, $item->product_variation_id)) {
                        return true;
                    }

                    $item->update([
                        'drive_permission_id' => $permissionId,
                        'drive_access_email' => $targetEmail,
                        'drive_granted_at' => now(),
                    ]);

                    $this->syncEntitlementPermission($lockedOrder, $item->product_id, $item->product_variation_id, $permissionId, $targetEmail);

                    return false;
                });

                if ($shouldCompensateRevoke && $existingPermissionId === null) {
                    RevokeGoogleDriveAccessJob::dispatch($variation->file_url, $permissionId, null);
                }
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
            $shouldCompensateRevoke = DB::transaction(function () use ($entitlement, $permissionId, $targetEmail): bool {
                $lockedEntitlement = Entitlement::query()->with('order')->whereKey($entitlement->id)->lockForUpdate()->first();
                if (
                    ! $lockedEntitlement
                    || $lockedEntitlement->revoked_at !== null
                    || ($lockedEntitlement->order && $lockedEntitlement->order->status !== 'paid')
                ) {
                    return true;
                }

                $grantedAt = now();

                $lockedEntitlement->update([
                    'drive_permission_id' => $permissionId,
                    'drive_access_email' => $targetEmail,
                    'drive_granted_at' => $grantedAt,
                ]);

                if ($lockedEntitlement->order_id) {
                    $lockedEntitlement->order?->items()
                        ->where('product_id', $lockedEntitlement->product_id)
                        ->where('product_variation_id', $lockedEntitlement->product_variation_id)
                        ->update([
                            'drive_permission_id' => $permissionId,
                            'drive_access_email' => $targetEmail,
                            'drive_granted_at' => $grantedAt,
                        ]);
                }

                return false;
            });

            if ($shouldCompensateRevoke) {
                RevokeGoogleDriveAccessJob::dispatch($variation->file_url, $permissionId, $entitlement->id);
            }
        }
    }

    private function isMemberEntitlementRevoked(Order $order, int $productId, int $variationId): bool
    {
        if (! $order->user_id) {
            return false;
        }

        return Entitlement::query()
            ->where('user_id', $order->user_id)
            ->where('product_id', $productId)
            ->where('product_variation_id', $variationId)
            ->whereNotNull('revoked_at')
            ->exists();
    }

    private function findExistingPermissionId(string $fileUrl, string $targetEmail, int $productId, int $variationId): ?string
    {
        $existingPermission = Entitlement::query()
            ->where('product_id', $productId)
            ->where('product_variation_id', $variationId)
            ->whereNull('revoked_at')
            ->where('drive_access_email', $targetEmail)
            ->whereNotNull('drive_permission_id')
            ->whereHas('productVariation', fn ($q) => $q->where('file_url', $fileUrl))
            ->value('drive_permission_id');

        return is_string($existingPermission) && $existingPermission !== '' ? $existingPermission : null;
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
            ->whereNull('revoked_at')
            ->update([
                'drive_permission_id' => $permissionId,
                'drive_access_email' => $email,
                'drive_granted_at' => now(),
            ]);
    }
}
