<?php

namespace App\Jobs;

use App\Models\Entitlement;
use App\Services\AdminAuditService;
use App\Services\GoogleDrivePermissionService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class RevokeGoogleDriveAccessJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /**
     * @var array<int, int>
     */
    public array $backoff = [10, 60, 300];

    public function __construct(
        public string $fileUrl,
        public string $permissionId,
        public ?int $entitlementId = null
    ) {}

    public function handle(GoogleDrivePermissionService $driveService): void
    {
        $revoked = $driveService->revokeAccess($this->fileUrl, $this->permissionId);

        if ($revoked && $this->entitlementId !== null) {
            Entitlement::query()
                ->where('id', $this->entitlementId)
                ->where('drive_permission_id', $this->permissionId)
                ->update([
                    'drive_permission_id' => null,
                    'drive_granted_at' => null,
                ]);
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('Failed to revoke Google Drive access permission', [
            'permission_id' => $this->permissionId,
            'entitlement_id' => $this->entitlementId,
            'error' => $exception?->getMessage(),
        ]);

        app(AdminAuditService::class)->raiseAlert(
            type: 'drive_revoke_failed',
            severity: 'critical',
            title: 'Pencabutan Akses Google Drive Gagal',
            message: 'Job RevokeGoogleDriveAccessJob gagal setelah seluruh percobaan ulang. Segera cabut izin Google Drive secara manual.',
            context: [
                'permission_id' => $this->permissionId,
                'entitlement_id' => $this->entitlementId,
                'error' => $exception?->getMessage(),
            ]
        );
    }
}
