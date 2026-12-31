<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\AdminAuditService;
use App\Services\EntitlementService;
use App\Services\LicenseService;
use App\Services\UserAccountDeletionService;
use App\Support\SessionSecurity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    public function index(Request $request): Response
    {
        $query = User::where('role', 'member');

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $members = $query->latest()->paginate(10)->withQueryString();

        return Inertia::render('Admin/Members/Index', [
            'members' => $members,
            'filters' => $request->only(['search']),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Members/Create');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'phone' => 'nullable|string|max:25',
            'password' => ['required', Password::defaults()],
        ]);

        $member = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => 'member',
        ]);

        $member->forceFill([
            'email_verified_at' => now(),
        ])->save();

        app(AdminAuditService::class)->recordAudit(
            'member.create',
            $member,
            "Menambahkan akun member {$member->name} ({$member->email}).",
            ['email' => $member->email]
        );

        return redirect()->route('admin.members.index')->with('success', 'Member berhasil ditambahkan.');
    }

    public function edit(User $member): Response
    {
        abort_if($member->role !== 'member', 404);

        $entitlements = $member->entitlements()
            ->with([
                'product:id,title,slug',
                'productVariation:id,product_id,name,platform_type,access_strategy,requires_license_key',
                'order:id,order_number',
                'license',
                'downloads' => function ($query): void {
                    $query->latest('downloaded_at')->limit(10);
                },
            ])
            ->latest()
            ->get();

        $orders = $member->orders()
            ->withCount('items')
            ->latest()
            ->take(20)
            ->get();

        $products = Product::query()
            ->where('is_active', true)
            ->with(['variations' => function ($query): void {
                $query->where('is_active', true)->select('id', 'product_id', 'name', 'price', 'access_strategy');
            }])
            ->orderBy('title')
            ->get(['id', 'title']);

        return Inertia::render('Admin/Members/Edit', [
            'member' => $member,
            'entitlements' => $entitlements,
            'orders' => $orders,
            'products' => $products,
        ]);
    }

    public function update(Request $request, User $member): RedirectResponse
    {
        abort_if($member->role !== 'member', 404);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($member->id)],
            'phone' => 'nullable|string|max:25',
            'password' => ['nullable', Password::defaults()],
        ]);

        $passwordChanged = ! empty($validated['password']);
        $member->fill([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
        ]);

        if ($passwordChanged) {
            $member->forceFill([
                'password' => Hash::make($validated['password']),
                'has_password' => true,
            ]);
        }

        $member->save();

        if ($passwordChanged) {
            SessionSecurity::invalidateUserSessions($member, null, true);
        }

        app(AdminAuditService::class)->recordAudit(
            'member.update',
            $member,
            "Memperbarui profil member {$member->name} ({$member->email}).",
            ['email' => $member->email, 'password_changed' => $passwordChanged]
        );

        return redirect()->route('admin.members.index')->with('success', 'Member berhasil diperbarui.');
    }

    public function destroy(Request $request, User $member, UserAccountDeletionService $deletionService): RedirectResponse
    {
        if ($member->id === auth()->id() || $member->isStaff()) {
            return back()->with('error', 'Tidak dapat menghapus akun staf atau administrator.');
        }

        abort_if($member->role !== 'member', 404);

        $deletionService->deleteMember($member, $request->user());

        return redirect()->route('admin.members.index')->with('success', 'Member berhasil dihapus.');
    }

    public function grantEntitlement(
        Request $request,
        User $member,
        EntitlementService $entitlementService,
        LicenseService $licenseService
    ): RedirectResponse {
        abort_if($member->role !== 'member', 404);

        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'product_variation_id' => ['required', 'integer', 'exists:product_variations,id'],
            'google_email' => ['nullable', 'email', 'max:255'],
        ]);

        $variation = ProductVariation::query()
            ->where('id', $validated['product_variation_id'])
            ->where('product_id', $validated['product_id'])
            ->first();

        if (! $variation) {
            return back()->with('error', 'Variasi produk tidak sesuai dengan produk yang dipilih.');
        }

        $entitlement = $entitlementService->grant(
            $member->id,
            (int) $validated['product_id'],
            (int) $validated['product_variation_id']
        );

        if ($variation->requires_license_key) {
            $licenseService->issueForEntitlement($entitlement);
        }

        if ($variation->access_strategy === 'gdrive_restricted') {
            $targetEmail = mb_strtolower(trim((string) ($validated['google_email'] ?? $member->email)));
            if ($targetEmail !== '') {
                if ($entitlement->drive_access_email && $entitlement->drive_access_email !== $targetEmail) {
                    if ($entitlement->drive_permission_id && $variation->file_url) {
                        RevokeGoogleDriveAccessJob::dispatch(
                            $variation->file_url,
                            $entitlement->drive_permission_id,
                            null
                        );
                    }

                    $entitlement->update([
                        'drive_access_email' => $targetEmail,
                        'drive_permission_id' => null,
                        'drive_granted_at' => null,
                    ]);
                } else {
                    $entitlement->update(['drive_access_email' => $targetEmail]);
                }

                GrantGoogleDriveAccessJob::dispatch($entitlement->order_id, $entitlement->id);
            }
        }

        app(AdminAuditService::class)->recordAudit(
            'member.grant_entitlement',
            $entitlement,
            "Memberikan akses manual produk #{$validated['product_id']} kepada member #{$member->id} ({$member->email}).",
            ['member_id' => $member->id, 'product_id' => $validated['product_id'], 'variation_id' => $validated['product_variation_id']]
        );

        Log::info('Admin granted entitlement manually to member', [
            'member_id' => $member->id,
            'entitlement_id' => $entitlement->id,
            'product_id' => $validated['product_id'],
            'product_variation_id' => $validated['product_variation_id'],
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Hak akses produk berhasil diberikan ke member.');
    }

    public function toggleEntitlement(Entitlement $entitlement): RedirectResponse
    {
        $entitlement->loadMissing(['user', 'productVariation', 'order']);
        abort_if($entitlement->user && $entitlement->user->role !== 'member', 404);

        if ($entitlement->revoked_at) {
            $entitlement->update(['revoked_at' => null]);
            License::where('entitlement_id', $entitlement->id)->update(['revoked_at' => null]);

            if ($entitlement->productVariation?->access_strategy === 'gdrive_restricted') {
                $targetEmail = mb_strtolower(trim((string) (
                    $entitlement->drive_access_email
                        ?: $entitlement->order?->google_email
                        ?: $entitlement->order?->customer_email
                        ?: $entitlement->user?->email
                )));

                if ($targetEmail !== '' && ! $entitlement->drive_access_email) {
                    $entitlement->update(['drive_access_email' => $targetEmail]);
                }

                GrantGoogleDriveAccessJob::dispatch($entitlement->order_id, $entitlement->id);
            }

            $message = 'Hak akses produk member berhasil diaktifkan kembali.';
        } else {
            $entitlement->update(['revoked_at' => now()]);
            License::where('entitlement_id', $entitlement->id)
                ->whereNull('revoked_at')
                ->update(['revoked_at' => now()]);

            if ($entitlement->drive_permission_id && $entitlement->productVariation?->file_url) {
                RevokeGoogleDriveAccessJob::dispatch(
                    $entitlement->productVariation->file_url,
                    $entitlement->drive_permission_id,
                    $entitlement->id
                );
            }

            $message = 'Hak akses produk member berhasil dicabut.';
        }

        app(AdminAuditService::class)->recordAudit(
            'member.toggle_entitlement',
            $entitlement,
            $entitlement->revoked_at
                ? "Mencabut hak akses #{$entitlement->id} milik member #{$entitlement->user_id}."
                : "Mengaktifkan kembali hak akses #{$entitlement->id} milik member #{$entitlement->user_id}.",
            ['member_id' => $entitlement->user_id, 'revoked_at' => $entitlement->revoked_at?->toIso8601String()]
        );

        Log::info('Admin toggled member entitlement status', [
            'entitlement_id' => $entitlement->id,
            'member_id' => $entitlement->user_id,
            'revoked_at' => $entitlement->revoked_at?->toIso8601String(),
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', $message);
    }

    public function syncEntitlementDriveAccess(Request $request, Entitlement $entitlement): RedirectResponse
    {
        $entitlement->loadMissing(['user', 'productVariation', 'order']);
        abort_if($entitlement->user && $entitlement->user->role !== 'member', 404);

        if ($entitlement->revoked_at !== null) {
            return back()->with('error', 'Aktifkan kembali hak akses produk sebelum menyinkronkan Google Drive.');
        }

        if ($entitlement->productVariation?->access_strategy !== 'gdrive_restricted') {
            return back()->with('message', 'Variasi produk ini tidak menggunakan akses Google Drive Terbatas.');
        }

        $validated = $request->validate([
            'google_email' => ['nullable', 'email', 'max:255'],
        ]);

        $targetEmail = mb_strtolower(trim((string) (
            $validated['google_email']
                ?? $entitlement->drive_access_email
                ?? $entitlement->order->google_email
                ?? $entitlement->order->customer_email
                ?? $entitlement->user?->email
        )));

        if ($targetEmail === '') {
            return back()->with('error', 'Alamat email Google untuk hak akses ini tidak ditemukan.');
        }

        if ($entitlement->drive_access_email !== $targetEmail) {
            if ($entitlement->drive_permission_id && $entitlement->productVariation->file_url) {
                RevokeGoogleDriveAccessJob::dispatch(
                    $entitlement->productVariation->file_url,
                    $entitlement->drive_permission_id,
                    null
                );
            }

            $entitlement->update([
                'drive_access_email' => $targetEmail,
                'drive_permission_id' => null,
                'drive_granted_at' => null,
            ]);
        }

        GrantGoogleDriveAccessJob::dispatch($entitlement->order_id, $entitlement->id);

        app(AdminAuditService::class)->recordAudit(
            'member.sync_drive',
            $entitlement,
            "Menjadwalkan sinkronisasi Google Drive ke {$targetEmail} untuk akses #{$entitlement->id}.",
            ['member_id' => $entitlement->user_id, 'target_email' => $targetEmail]
        );

        Log::info('Admin dispatched Google Drive sync for entitlement', [
            'entitlement_id' => $entitlement->id,
            'member_id' => $entitlement->user_id,
            'target_email' => $targetEmail,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Sinkronisasi izin Google Drive untuk member telah dijadwalkan.');
    }

    public function resetEntitlementDownloads(Entitlement $entitlement): RedirectResponse
    {
        $entitlement->loadMissing('user');
        abort_if($entitlement->user && $entitlement->user->role !== 'member', 404);

        $entitlement->update([
            'download_count' => 0,
            'suspicious_flagged_at' => null,
            'downloads_reset_at' => now(),
        ]);

        app(AdminAuditService::class)->recordAudit(
            'member.reset_downloads',
            $entitlement,
            "Mengatur ulang hitungan unduhan dan peringatan akses pada hak akses #{$entitlement->id}.",
            ['member_id' => $entitlement->user_id]
        );

        Log::info('Admin reset member entitlement access stats', [
            'entitlement_id' => $entitlement->id,
            'member_id' => $entitlement->user_id,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Hitungan akses member berhasil diatur ulang.');
    }

    public function toggleLicense(License $license): RedirectResponse
    {
        $license->loadMissing('user');
        abort_if($license->user && $license->user->role !== 'member', 404);

        if ($license->revoked_at) {
            $license->update(['revoked_at' => null]);
            $message = 'Lisensi berhasil diaktifkan kembali.';
        } else {
            $license->update(['revoked_at' => now()]);
            $message = 'Lisensi berhasil dicabut.';
        }

        app(AdminAuditService::class)->recordAudit(
            'license.toggle',
            $license,
            $license->revoked_at
                ? "Mencabut lisensi {$license->license_key}."
                : "Mengaktifkan kembali lisensi {$license->license_key}.",
            ['license_key' => $license->license_key, 'member_id' => $license->user_id]
        );

        Log::info('Admin toggled member license status', [
            'license_id' => $license->id,
            'member_id' => $license->user_id,
            'revoked_at' => $license->revoked_at?->toIso8601String(),
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', $message);
    }

    public function resetLicenseActivations(License $license): RedirectResponse
    {
        $license->loadMissing('user');
        abort_if($license->user && $license->user->role !== 'member', 404);

        $license->update(['bound_instances' => []]);

        app(AdminAuditService::class)->recordAudit(
            'license.reset_activations',
            $license,
            "Mengatur ulang seluruh perangkat aktivasi lisensi {$license->license_key}.",
            ['license_key' => $license->license_key, 'member_id' => $license->user_id]
        );

        Log::info('Admin reset license bound instances', [
            'license_id' => $license->id,
            'member_id' => $license->user_id,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Daftar aktivasi perangkat lisensi berhasil diatur ulang.');
    }
}
