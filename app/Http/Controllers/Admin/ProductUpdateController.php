<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\SendProductUpdateNotification;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Services\AdminAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProductUpdateController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ProductUpdate::with(['product', 'productVariation:id,product_id,name']);

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('version', 'like', "%{$search}%")
                    ->orWhereHas('product', function ($pq) use ($search): void {
                        $pq->where('title', 'like', "%{$search}%");
                    });
            });
        }

        $productId = $this->queryInt($request, 'product_id');
        if ($productId !== null) {
            $query->where('product_id', $productId);
        }

        $notified = $this->queryString($request, 'notified');
        if ($notified === '1') {
            $query->where('is_notified', true);
        } elseif ($notified === '0') {
            $query->where('is_notified', false);
        }

        $updates = $query->latest()->paginate(15)->withQueryString();
        $selectedProduct = $productId !== null
            ? Product::query()->whereKey($productId)->first(['id', 'title', 'slug', 'is_active'])
            : null;

        return Inertia::render('Admin/ProductUpdates/Index', [
            'updates' => $updates,
            'selectedProduct' => $selectedProduct ? [
                'id' => $selectedProduct->id,
                'title' => $selectedProduct->title,
                'slug' => $selectedProduct->slug,
                'is_active' => (bool) $selectedProduct->is_active,
            ] : null,
            'filters' => $request->only(['search', 'product_id', 'notified']),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/ProductUpdates/Create');
    }

    public function store(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'product_variation_id' => ['nullable', 'integer', 'exists:product_variations,id'],
            'version' => ['required', 'string', 'max:255'],
            'changelog' => ['required', 'string', 'max:50000'],
            'email_message' => ['nullable', 'string', 'max:5000'],
            'notify_users' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ]);

        $this->ensureVariationBelongsToProduct(
            (int) $validated['product_id'],
            isset($validated['product_variation_id']) ? (int) $validated['product_variation_id'] : null,
        );

        $this->ensureSafeRenderedChangelog($validated['changelog']);

        if (empty($validated['published_at'])) {
            $validated['published_at'] = now()->utc();
        } else {
            $validated['published_at'] = Carbon::parse($validated['published_at'])->utc();
        }

        $update = ProductUpdate::create($validated);

        $auditService->recordAudit(
            'product_update.create',
            $update,
            "Membuat pembaruan produk {$update->version}",
            [
                'product_id' => $update->product_id,
                'version' => $update->version,
            ],
        );

        $this->dispatchPublishedNotificationIfNeeded($update);

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil dibuat.');
    }

    public function edit(ProductUpdate $productUpdate): Response
    {
        $selectedProduct = Product::query()
            ->with(['variations' => fn ($q) => $q->orderBy('id')->select(['id', 'product_id', 'name'])])
            ->whereKey($productUpdate->product_id)
            ->first(['id', 'title', 'slug', 'is_active']);

        return Inertia::render('Admin/ProductUpdates/Edit', [
            'productUpdate' => $productUpdate,
            'selectedProduct' => $selectedProduct ? [
                'id' => $selectedProduct->id,
                'title' => $selectedProduct->title,
                'slug' => $selectedProduct->slug,
                'is_active' => (bool) $selectedProduct->is_active,
                'variations' => $selectedProduct->variations->map(fn ($v): array => [
                    'id' => $v->id,
                    'name' => $v->name,
                ])->values()->all(),
            ] : null,
        ]);
    }

    public function update(Request $request, ProductUpdate $productUpdate, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'product_variation_id' => ['nullable', 'integer', 'exists:product_variations,id'],
            'version' => ['required', 'string', 'max:255'],
            'changelog' => ['required', 'string', 'max:50000'],
            'email_message' => ['nullable', 'string', 'max:5000'],
            'notify_users' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ]);

        $this->ensureVariationBelongsToProduct(
            (int) $validated['product_id'],
            isset($validated['product_variation_id']) ? (int) $validated['product_variation_id'] : null,
        );

        $this->ensureSafeRenderedChangelog($validated['changelog']);

        if (empty($validated['published_at'])) {
            $validated['published_at'] = now()->utc();
        } else {
            $validated['published_at'] = Carbon::parse($validated['published_at'])->utc();
        }

        $productUpdate->update($validated);

        $auditService->recordAudit(
            'product_update.update',
            $productUpdate,
            "Memperbarui catatan rilis {$productUpdate->version}",
            [
                'product_id' => $productUpdate->product_id,
                'version' => $productUpdate->version,
            ],
        );

        $this->dispatchPublishedNotificationIfNeeded($productUpdate);

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil diperbarui.');
    }

    public function destroy(Request $request, ProductUpdate $productUpdate, AdminAuditService $auditService): RedirectResponse
    {
        $auditService->recordAudit(
            'product_update.delete',
            $productUpdate,
            "Menghapus pembaruan produk {$productUpdate->version}",
            [
                'product_id' => $productUpdate->product_id,
                'version' => $productUpdate->version,
            ],
        );

        $productUpdate->delete();

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil dihapus.');
    }

    private function ensureVariationBelongsToProduct(int $productId, ?int $variationId): void
    {
        if ($variationId === null) {
            return;
        }

        $belongs = Product::query()
            ->whereKey($productId)
            ->whereHas('variations', fn ($q) => $q->whereKey($variationId))
            ->exists();

        if (! $belongs) {
            throw ValidationException::withMessages([
                'product_variation_id' => 'Varian yang dipilih tidak sesuai dengan produk tersebut.',
            ]);
        }
    }

    private function ensureSafeRenderedChangelog(string $changelog): void
    {
        $rendered = Str::markdown($changelog, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);

        if (trim(strip_tags($rendered)) === '') {
            throw ValidationException::withMessages([
                'changelog' => 'Catatan rilis harus berisi teks Markdown yang valid.',
            ]);
        }
    }

    private function dispatchPublishedNotificationIfNeeded(ProductUpdate $update): void
    {
        $shouldDispatch = DB::transaction(function () use ($update): bool {
            $lockedUpdate = ProductUpdate::query()
                ->whereKey($update->id)
                ->lockForUpdate()
                ->first();

            if (
                ! $lockedUpdate
                || ! $lockedUpdate->notify_users
                || $lockedUpdate->is_notified
                || ! $lockedUpdate->published_at
                || $lockedUpdate->published_at->isFuture()
            ) {
                return false;
            }

            $lockedUpdate->update(['is_notified' => true]);

            return true;
        });

        if ($shouldDispatch) {
            SendProductUpdateNotification::dispatch($update->fresh() ?? $update);
        }
    }
}
