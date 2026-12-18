<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CouponController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Coupon::withCount(['products', 'categories']);

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('code', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $coupons = $query->latest()->paginate(15)->withQueryString();

        return Inertia::render('Admin/Coupons/Index', [
            'coupons' => $coupons,
            'filters' => $request->only('search'),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Coupons/Create', [
            'products' => Product::select('id', 'title')->orderBy('title')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateCoupon($request);

        DB::transaction(function () use ($validated): void {
            $appliesTo = $validated['applies_to'] ?? 'all';
            $coupon = Coupon::create([
                'code' => $validated['code'],
                'description' => $validated['description'] ?? null,
                'discount_type' => $validated['discount_type'],
                'discount_amount' => $validated['discount_amount'],
                'min_purchase' => $validated['min_purchase'] ?? null,
                'max_uses' => $validated['max_uses'] ?? null,
                'max_uses_per_user' => $validated['max_uses_per_user'] ?? null,
                'valid_from' => $validated['valid_from'] ?? null,
                'valid_until' => $validated['valid_until'] ?? null,
                'is_active' => $validated['is_active'] ?? false,
                'applies_to' => $appliesTo,
            ]);

            $this->syncTargets($coupon, $appliesTo, $validated);
        });

        return redirect()->route('admin.coupons.index')->with('success', 'Kupon berhasil dibuat.');
    }

    public function edit(Coupon $coupon): Response
    {
        $coupon->load(['products:id', 'categories:id']);

        return Inertia::render('Admin/Coupons/Edit', [
            'coupon' => $coupon,
            'products' => Product::select('id', 'title')->orderBy('title')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Coupon $coupon): RedirectResponse
    {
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
                'valid_from' => $validated['valid_from'] ?? null,
                'valid_until' => $validated['valid_until'] ?? null,
                'is_active' => $validated['is_active'] ?? false,
                'applies_to' => $appliesTo,
            ]);

            $this->syncTargets($coupon, $appliesTo, $validated);
        });

        return redirect()->route('admin.coupons.index')->with('success', 'Kupon berhasil diperbarui.');
    }

    public function destroy(Coupon $coupon): RedirectResponse
    {
        $coupon->delete();

        return redirect()->route('admin.coupons.index')->with('success', 'Kupon berhasil dihapus.');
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
            'discount_type' => ['required', 'string', Rule::in(['fixed', 'percentage'])],
            'discount_amount' => [
                'required',
                'numeric',
                'min:0',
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
