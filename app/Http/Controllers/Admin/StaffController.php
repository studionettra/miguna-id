<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AdminAuditService;
use App\Support\AdminOperationsPresenter;
use App\Support\SessionSecurity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    /**
     * @var array<int, string>
     */
    private const STAFF_ROLES = [
        UserRole::Admin->value,
        UserRole::OrderSupport->value,
        UserRole::ContentEditor->value,
        UserRole::Finance->value,
    ];

    public function index(): Response
    {
        $staff = User::query()
            ->whereIn('role', self::STAFF_ROLES)
            ->orderByRaw("CASE WHEN role = 'admin' THEN 0 ELSE 1 END")
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone', 'role', 'created_at']);

        $roleDefinitions = [
            [
                'value' => UserRole::Admin->value,
                'label' => 'Super Admin',
                'description' => 'Akses penuh ke seluruh fitur termasuk Pengaturan Toko, Operasi, dan Manajemen Staf.',
                'permissions' => UserRole::Admin->permissions(),
            ],
            [
                'value' => UserRole::OrderSupport->value,
                'label' => 'Order & Support',
                'description' => 'Kelola pesanan, pengiriman/akses Drive, data member & lisensi, tiket bantuan, ulasan, dan Q&A.',
                'permissions' => UserRole::OrderSupport->permissions(),
            ],
            [
                'value' => UserRole::ContentEditor->value,
                'label' => 'Content Editor',
                'description' => 'Kelola produk, pembaruan produk, kategori, bundle, kupon, broadcast promo, artikel, beranda, dan legal.',
                'permissions' => UserRole::ContentEditor->permissions(),
            ],
            [
                'value' => UserRole::Finance->value,
                'label' => 'Finance',
                'description' => 'Lihat pesanan & analitik pendapatan, ekspor CSV transaksi, sinkron pembayaran, tandai lunas manual, dan proses refund.',
                'permissions' => UserRole::Finance->permissions(),
            ],
        ];

        return Inertia::render('Admin/Staff/Index', [
            'staff' => $staff,
            'roleDefinitions' => $roleDefinitions,
            'permissionLabels' => UserRole::permissionLabels(),
        ]);
    }

    public function store(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:25'],
            'role' => ['required', Rule::in(self::STAFF_ROLES)],
            'password' => ['required', Password::defaults()],
        ]);

        $user = new User([
            'name' => $validated['name'],
            'email' => mb_strtolower(trim($validated['email'])),
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
        ]);
        $user->forceFill([
            'role' => $validated['role'],
            'email_verified_at' => now(),
        ]);
        $user->save();

        $roleLabel = AdminOperationsPresenter::roleLabel($user->role);

        $auditService->recordAudit(
            'staff.create',
            $user,
            "Menambahkan staf {$user->name} ({$user->email}) dengan peran {$roleLabel}.",
            ['role' => $user->role]
        );

        return back()->with('success', 'Akun staf berhasil ditambahkan.');
    }

    public function update(Request $request, User $staff, AdminAuditService $auditService): RedirectResponse
    {
        if (! in_array($staff->role, self::STAFF_ROLES, true)) {
            abort(404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($staff->id)],
            'phone' => ['nullable', 'string', 'max:25'],
            'password' => ['nullable', Password::defaults()],
        ]);

        $passwordChanged = filled($validated['password'] ?? null);

        $staff->fill([
            'name' => trim($validated['name']),
            'email' => mb_strtolower(trim($validated['email'])),
            'phone' => filled($validated['phone'] ?? null) ? trim((string) $validated['phone']) : null,
        ]);

        if ($passwordChanged) {
            $staff->forceFill([
                'password' => Hash::make((string) $validated['password']),
                'has_password' => true,
            ]);
        }

        $staff->save();

        if ($passwordChanged) {
            SessionSecurity::invalidateUserSessions(
                $staff,
                $staff->id === auth()->id() ? $request->session()->getId() : null,
                true,
            );
        }

        $auditService->recordAudit(
            'staff.update',
            $staff,
            "Memperbarui profil staf {$staff->name} ({$staff->email}).",
            [
                'email' => $staff->email,
                'phone' => $staff->phone,
                'password_changed' => $passwordChanged,
            ]
        );

        return back()->with('success', 'Profil staf berhasil diperbarui.');
    }

    public function updateRole(Request $request, User $staff, AdminAuditService $auditService): RedirectResponse
    {
        if (! in_array($staff->role, self::STAFF_ROLES, true)) {
            abort(404);
        }

        $validated = $request->validate([
            'role' => ['required', Rule::in(self::STAFF_ROLES)],
        ]);

        $newRole = (string) $validated['role'];
        $oldRole = $staff->role;

        if ($staff->id === auth()->id() && $newRole !== UserRole::Admin->value) {
            return back()->with('error', 'Anda tidak dapat menurunkan peran Super Admin milik Anda sendiri.');
        }

        if ($oldRole === UserRole::Admin->value && $newRole !== UserRole::Admin->value) {
            $adminCount = User::where('role', UserRole::Admin->value)->count();
            if ($adminCount <= 1) {
                return back()->with('error', 'Minimal harus terdapat satu Super Admin aktif di sistem.');
            }
        }

        $staff->forceFill(['role' => $newRole])->save();

        if ($oldRole !== $newRole) {
            SessionSecurity::invalidateUserSessions(
                $staff,
                $staff->id === auth()->id() ? $request->session()->getId() : null,
                true,
            );
        }

        $oldRoleLabel = AdminOperationsPresenter::roleLabel($oldRole);
        $newRoleLabel = AdminOperationsPresenter::roleLabel($newRole);

        $auditService->recordAudit(
            'staff.update_role',
            $staff,
            "Mengubah peran staf {$staff->name} dari {$oldRoleLabel} menjadi {$newRoleLabel}.",
            ['old_role' => $oldRole, 'new_role' => $newRole]
        );

        return back()->with('success', 'Peran staf berhasil diperbarui.');
    }

    public function destroy(User $staff, AdminAuditService $auditService): RedirectResponse
    {
        if (! in_array($staff->role, self::STAFF_ROLES, true)) {
            abort(404);
        }

        if ($staff->id === auth()->id()) {
            return back()->with('error', 'Anda tidak dapat menghapus akun Anda sendiri.');
        }

        if ($staff->role === UserRole::Admin->value && User::where('role', UserRole::Admin->value)->count() <= 1) {
            return back()->with('error', 'Super Admin terakhir tidak dapat dihapus.');
        }

        $name = $staff->name;
        $email = $staff->email;
        $role = $staff->role;
        $staff->delete();

        $roleLabel = AdminOperationsPresenter::roleLabel($role);

        $auditService->recordAudit(
            'staff.delete',
            null,
            "Menghapus akun staf {$name} ({$email}) dengan peran {$roleLabel}.",
            ['email' => $email, 'role' => $role]
        );

        return back()->with('success', 'Akun staf berhasil dihapus.');
    }
}
