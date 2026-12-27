<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CouponController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $canViewCustomerOrderDetails = $user !== null
            && ($user->hasPermission('manage-members') || $user->hasPermission('manage-orders') || $user->hasPermission('manage-finance'));

        $query = Coupon::query()
            ->withCount(['products', 'categories', 'usages']);

        if ($canViewCustomerOrderDetails) {
            $query->with([
                'owner:id,name,email',
                'usages' => function ($q): void {
                    $q->with(['order:id,order_number,total_amount,status', 'user:id,name,email'])
                        ->latest()
                        ->limit(20);
                },
            ]);
        } else {
            $query->whereNull('owner_user_id');
        }

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('code', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $status = $this->queryString($request, 'status');
        if ($status === 'active') {
            $query->where('is_active', true)
                ->where(function ($q): void {
                    $q->whereNull('valid_until')->orWhere('valid_until', '>=', now());
                });
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        } elseif ($status === 'expired') {
            $query->whereNotNull('valid_until')->where('valid_until', '<', now());
        }

        $type = $this->queryString($request, 'type');
        if ($canViewCustomerOrderDetails) {
            if ($type === 'public') {
                $query->whereNull('owner_user_id');
            } elseif ($type === 'referral') {
                $query->whereNotNull('owner_user_id');
            }
        }

        $coupons = $query->latest()->paginate(15)->withQueryString();

        return Inertia::render('Admin/Coupons/Index', [
            'coupons' => $coupons,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'type' => $type,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Coupons/Create', [
            'products' => Product::select('id', 'title')->orderBy('title')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $this->validateCoupon($request);

        $coupon = DB::transaction(function () use ($validated): Coupon {
            $appliesTo = $validated['applies_to'] ?? 'all';
            $coupon = Coupon::create([
                'code' => $validated['code'],
                'description' => $validated['description'] ?? null,
                'discount_type' => $validated['discount_type'],
                'discount_amount' => $validated['discount_amount'],
                'min_purchase' => $validated['min_purchase'] ?? null,
                'max_uses' => $validated['max_uses'] ?? null,
                'max_uses_per_user' => $validated['max_uses_per_user'] ?? null,
                'valid_from' => ! empty($validated['valid_from']) ? Carbon::parse($validated['valid_from'])->utc() : null,
                'valid_until' => ! empty($validated['valid_until']) ? Carbon::parse($validated['valid_until'])->utc() : null,
                'is_active' => $validated['is_active'] ?? false,
                'require_login' => $validated['require_login'] ?? false,
                'applies_to' => $appliesTo,
            ]);

            $this->syncTargets($coupon, $appliesTo, $validated);

            return $coupon;
        });

        $auditService->recordAudit(
            'coupon.create',
            $coupon,
            "Menambahkan kupon \"{$coupon->code}\".",
            [
                'discount_type' => $coupon->discount_type,
                'discount_amount' => $coupon->discount_amount,
                'require_login' => $coupon->require_login,
            ]
        );

        return redirect()->route('admin.coupons.index')->with('success', 'Kupon berhasil dibuat.');
    }

    public function edit(Request $request, Coupon $coupon): Response
    {
        $this->ensureCanMutateCoupon($request, $coupon);

        $coupon->load(['products:id', 'categories:id']);

        return Inertia::render('Admin/Coupons/Edit', [
            'coupon' => $coupon,
            'products' => Product::select('id', 'title')->orderBy('title')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Coupon $coupon, AdminAuditService $auditService): RedirectResponse
    {
        $this->ensureCanMutateCoupon($request, $coupon);

        $validated = $this->validateCoupon($request, $coupon);

        DB::transaction(function () use ($coupon, $validated): void {
            $appliesTo = $validated['applies_to'] ?? 'all';
            $coupon->update([
                'code' => $validated['code'],
                'description' => $validated['description'] ?? null,
                'discount_type' => $validated['discount_type'],
                'discount_amount' => $validated['discount_amount'],
                'min_purchase' => $validated['min_purchase'] ?? null,
                'max_uses' => $validated['max_uses'] ?? null,
                'max_uses_per_user' => $validated['max_uses_per_user'] ?? null,
                'valid_from' => ! empty($validated['valid_from']) ? Carbon::parse($validated['valid_from'])->utc() : null,
                'valid_until' => ! empty($validated['valid_until']) ? Carbon::parse($validated['valid_until'])->utc() : null,
                'is_active' => $validated['is_active'] ?? false,
                'require_login' => $validated['require_login'] ?? false,
                'applies_to' => $appliesTo,
            ]);

            $this->syncTargets($coupon, $appliesTo, $validated);
        });

        $auditService->recordAudit(
            'coupon.update',
            $coupon,
            "Memperbarui kupon \"{$coupon->code}\".",
            [
                'discount_type' => $coupon->discount_type,
                'discount_amount' => $coupon->discount_amount,
                'is_active' => $coupon->is_active,
                'require_login' => $coupon->require_login,
            ]
        );

        return redirect()->route('admin.coupons.index')->with('success', 'Kupon berhasil diperbarui.');
    }

    public function destroy(Request $request, Coupon $coupon, AdminAuditService $auditService): RedirectResponse
    {
        $this->ensureCanMutateCoupon($request, $coupon);

        $code = $coupon->code;

        $auditService->recordAudit(
            'coupon.delete',
            $coupon,
            "Menghapus kupon \"{$code}\".",
            ['code' => $code]
        );

        $coupon->delete();

        return redirect()->route('admin.coupons.index')->with('success', 'Kupon berhasil dihapus.');
    }

    private function ensureCanMutateCoupon(Request $request, Coupon $coupon): void
    {
        if ($coupon->owner_user_id === null) {
            return;
        }

        $user = $request->user();
        if (! $user || (! $user->hasPermission('manage-finance') && ! $user->hasPermission('manage-members'))) {
            abort(403, 'Anda tidak memiliki izin untuk mengubah atau menghapus kupon personal milik member.');
        }
    }

    /**
     * Validate store and update coupon requests.
     *
     * @return array<string, mixed>
     */
    private function validateCoupon(Request $request, ?Coupon $coupon = null): array
    {
        $request->merge([
            'code' => mb_strtoupper(trim((string) $request->input('code', ''))),
        ]);

        $codeRule = $coupon
            ? Rule::unique('coupons', 'code')->ignore($coupon->id)
            : 'unique:coupons,code';

        return $request->validate([
            'code' => ['required', 'string', 'max:255', $codeRule],
            'description' => ['nullable', 'string'],
            'discount_type' => ['required', 'string', Rule::in(['fixed', 'percentage', 'fixed_price'])],
            'discount_amount' => [
                'required',
                'numeric',
                Rule::when($request->input('discount_type') === 'fixed_price', ['min:1'], ['min:0']),
                Rule::when($request->input('discount_type') === 'percentage', ['max:100']),
            ],
            'min_purchase' => ['nullable', 'numeric', 'min:0'],
            'max_uses' => ['nullable', 'integer', 'min:1'],
            'max_uses_per_user' => ['nullable', 'integer', 'min:1'],
            'valid_from' => ['nullable', 'date'],
            'valid_until' => [
                'nullable',
                'date',
                Rule::when($request->filled('valid_from'), ['after_or_equal:valid_from']),
            ],
            'is_active' => ['boolean'],
            'require_login' => ['boolean'],
            'applies_to' => ['nullable', 'string', Rule::in(['all', 'products', 'categories'])],
            'product_ids' => [
                'nullable',
                'array',
                Rule::when($request->input('applies_to') === 'products', ['required', 'min:1']),
            ],
            'product_ids.*' => ['integer', 'exists:products,id'],
            'category_ids' => [
                'nullable',
                'array',
                Rule::when($request->input('applies_to') === 'categories', ['required', 'min:1']),
            ],
            'category_ids.*' => ['integer', 'exists:categories,id'],
        ]);
    }

    /**
     * Sync targeted products or categories for scoped coupons.
     *
     * @param  array<string, mixed>  $validated
     */
    private function syncTargets(Coupon $coupon, string $appliesTo, array $validated): void
    {
        if ($appliesTo === 'products') {
            $coupon->products()->sync($validated['product_ids'] ?? []);
            $coupon->categories()->sync([]);
        } elseif ($appliesTo === 'categories') {
            $coupon->categories()->sync($validated['category_ids'] ?? []);
            $coupon->products()->sync([]);
        } else {
            $coupon->products()->sync([]);
            $coupon->categories()->sync([]);
        }
    }
}
