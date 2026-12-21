<?php

namespace App\Services;

use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Models\License;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class UserAccountDeletionService
{
    public function __construct(
        private readonly AdminAuditService $auditService,
    ) {}

    /**
     * Safely delete a member account while preserving financial order records and revoking Drive access.
     */
    public function deleteMember(User $member, ?User $actor = null): void
    {
        if ($member->isStaff()) {
            throw new InvalidArgumentException('Akun staf hanya dapat dikelola melalui menu Manajemen Staf.');
        }

        $drivePermissions = $member->entitlements()
            ->with('productVariation:id,file_url')
            ->whereNotNull('drive_permission_id')
            ->get()
            ->map(function ($entitlement): ?array {
                $fileUrl = trim((string) ($entitlement->productVariation->file_url ?? ''));
                $permissionId = trim((string) ($entitlement->drive_permission_id ?? ''));

                if ($fileUrl === '' || $permissionId === '') {
                    return null;
                }

                return [
                    'file_url' => $fileUrl,
                    'permission_id' => $permissionId,
                ];
            })
            ->filter()
            ->values()
            ->all();

        $memberSnapshot = [
            'member_id' => $member->id,
            'name' => $member->name,
            'email' => $member->email,
            'revoked_drive_permissions_count' => count($drivePermissions),
        ];

        DB::transaction(function () use ($member, $actor, $memberSnapshot): void {
            $now = now();
            $entitlementIds = $member->entitlements()->pluck('id');

            License::query()
                ->where(function ($query) use ($member, $entitlementIds): void {
                    $query->where('user_id', $member->id);
                    if ($entitlementIds->isNotEmpty()) {
                        $query->orWhereIn('entitlement_id', $entitlementIds);
                    }
                })
                ->whereNull('revoked_at')
                ->update(['revoked_at' => $now]);

            Order::query()
                ->where('user_id', $member->id)
                ->update([
                    'user_id' => null,
                    'access_token' => null,
                    'session_id' => null,
                    'guest_merge_disabled_at' => $now,
                ]);

            $member->delete();

            if ($actor !== null) {
                $this->auditService->recordAudit(
                    'member.delete',
                    null,
                    "Menghapus akun member {$memberSnapshot['name']} ({$memberSnapshot['email']}).",
                    $memberSnapshot,
                    $actor->id,
                );
            }
        });

        foreach ($drivePermissions as $permission) {
            RevokeGoogleDriveAccessJob::dispatch(
                $permission['file_url'],
                $permission['permission_id'],
                null,
            );
        }
    }
}
