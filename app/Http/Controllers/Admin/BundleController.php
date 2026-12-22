<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBundleRequest;
use App\Http\Requests\Admin\UpdateBundleRequest;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Services\AdminAnalyticsService;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BundleController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ProductBundle::query()
            ->with(['products' => function ($q): void {
                $q->select('products.id', 'products.title', 'products.is_active')
                    ->with(['variations' => function ($vq): void {
                        $vq->where('is_active', true)->select('id', 'product_id', 'price', 'is_active');
                    }]);
            }])
            ->withCount('products');

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $bundles = $query->latest()->paginate(15)->withQueryString();

        $canFinance = (bool) $request->user()?->hasPermission('manage-finance');

        return Inertia::render('Admin/Bundles/Index', [
            'bundles' => $bundles,
            'bundleStats' => app(AdminAnalyticsService::class)->bundleModuleStats($canFinance),
            'filters' => $request->only('search'),
        ]);
    }

    public function create(): Response
    {
        $products = Product::query()
            ->where('is_active', true)
            ->with(['category:id,name', 'variations' => function ($q): void {
                $q->where('is_active', true)->select('id', 'product_id', 'name', 'price');
            }])
            ->orderBy('title')
            ->get(['id', 'category_id', 'title', 'slug', 'cover_image']);

        return Inertia::render('Admin/Bundles/Create', [
            'products' => $products,
        ]);
    }

    public function store(StoreBundleRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $normalizedSlug = ! empty($validated['slug']) ? Str::slug($validated['slug']) : '';
        $slug = $normalizedSlug !== ''
            ? $normalizedSlug
            : $this->generateUniqueSlug($validated['name']);

        $bundle = DB::transaction(function () use ($validated, $slug): ProductBundle {
            $bundle = ProductBundle::create([
                'name' => $validated['name'],
                'slug' => $slug,
                'description' => $validated['description'] ?? null,
                'discount_percentage' => (int) $validated['discount_percentage'],
                'is_active' => (bool) ($validated['is_active'] ?? true),
            ]);

            $bundle->products()->sync($validated['product_ids']);

            return $bundle;
        });

        app(AdminAuditService::class)->recordAudit(
            'bundle.create',
            $bundle,
            "Menambahkan paket bundle \"{$bundle->name}\".",
            ['slug' => $bundle->slug, 'discount_percentage' => $bundle->discount_percentage]
        );

        return redirect()->route('admin.bundles.index')->with('success', 'Paket bundle berhasil dibuat.');
    }

    public function edit(ProductBundle $bundle): Response
    {
        $bundle->load('products:id');
        $attachedProductIds = $bundle->products->pluck('id')->all();

        $products = Product::query()
            ->where(function ($q) use ($attachedProductIds): void {
                $q->where('is_active', true);
                if ($attachedProductIds !== []) {
                    $q->orWhereIn('id', $attachedProductIds);
                }
            })
            ->with(['category:id,name', 'variations' => function ($q): void {
                $q->where('is_active', true)->select('id', 'product_id', 'name', 'price');
            }])
            ->orderBy('title')
            ->get(['id', 'category_id', 'title', 'slug', 'cover_image', 'is_active']);

        return Inertia::render('Admin/Bundles/Edit', [
            'bundle' => [
                'id' => $bundle->id,
                'name' => $bundle->name,
                'slug' => $bundle->slug,
                'description' => $bundle->description,
                'discount_percentage' => $bundle->discount_percentage,
                'is_active' => $bundle->is_active,
                'product_ids' => $bundle->products->pluck('id')->values()->all(),
            ],
            'products' => $products,
        ]);
    }

    public function update(UpdateBundleRequest $request, ProductBundle $bundle): RedirectResponse
    {
        $validated = $request->validated();

        $normalizedSlug = ! empty($validated['slug']) ? Str::slug($validated['slug']) : '';
        $slug = $normalizedSlug !== ''
            ? $normalizedSlug
            : ($bundle->name !== $validated['name']
                ? $this->generateUniqueSlug($validated['name'], $bundle->id)
                : $bundle->slug);

        DB::transaction(function () use ($bundle, $validated, $slug): void {
            $bundle->update([
                'name' => $validated['name'],
                'slug' => $slug,
                'description' => $validated['description'] ?? null,
                'discount_percentage' => (int) $validated['discount_percentage'],
                'is_active' => (bool) ($validated['is_active'] ?? false),
            ]);

            $bundle->products()->sync($validated['product_ids']);
        });

        app(AdminAuditService::class)->recordAudit(
            'bundle.update',
            $bundle,
            "Memperbarui paket bundle \"{$bundle->name}\".",
            ['slug' => $bundle->slug, 'discount_percentage' => $bundle->discount_percentage, 'is_active' => $bundle->is_active]
        );

        return redirect()->route('admin.bundles.index')->with('success', 'Paket bundle berhasil diperbarui.');
    }

    public function destroy(ProductBundle $bundle, AdminAuditService $auditService): RedirectResponse
    {
        $name = $bundle->name;
        $slug = $bundle->slug;

        $auditService->recordAudit(
            'bundle.delete',
            $bundle,
            "Menghapus paket bundle \"{$name}\".",
            ['slug' => $slug]
        );

        $bundle->delete();

        return redirect()->route('admin.bundles.index')->with('success', 'Paket bundle berhasil dihapus.');
    }

    private function generateUniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($name) ?: 'bundle';
        $slug = $baseSlug;
        $counter = 1;

        while (ProductBundle::where('slug', $slug)
            ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists()) {
            $slug = $baseSlug.'-'.$counter;
            $counter++;
        }

        return $slug;
    }
}
