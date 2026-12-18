<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\SendProductUpdateNotification;
use App\Models\Product;
use App\Models\ProductUpdate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProductUpdateController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ProductUpdate::with('product');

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
        $products = Product::orderBy('title')->get(['id', 'title']);

        return Inertia::render('Admin/ProductUpdates/Index', [
            'updates' => $updates,
            'products' => $products,
            'filters' => $request->only(['search', 'product_id', 'notified']),
        ]);
    }

    public function create(): Response
    {
        $products = Product::select('id', 'title')->get();

        return Inertia::render('Admin/ProductUpdates/Create', [
            'products' => $products,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'version' => ['required', 'string', 'max:255'],
            'changelog' => ['required', 'string'],
            'email_message' => ['nullable', 'string'],
            'notify_users' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ]);

        if (empty($validated['published_at'])) {
            $validated['published_at'] = now();
        }

        $update = ProductUpdate::create($validated);

        $this->dispatchPublishedNotificationIfNeeded($update);

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil dibuat.');
    }

    public function edit(ProductUpdate $productUpdate): Response
    {
        $products = Product::select('id', 'title')->get();

        return Inertia::render('Admin/ProductUpdates/Edit', [
            'productUpdate' => $productUpdate,
            'products' => $products,
        ]);
    }

    public function update(Request $request, ProductUpdate $productUpdate): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'version' => ['required', 'string', 'max:255'],
            'changelog' => ['required', 'string'],
            'email_message' => ['nullable', 'string'],
            'notify_users' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ]);

        if (empty($validated['published_at'])) {
            $validated['published_at'] = now();
        }

        $productUpdate->update($validated);

        $this->dispatchPublishedNotificationIfNeeded($productUpdate);

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil diperbarui.');
    }

    public function destroy(ProductUpdate $productUpdate): RedirectResponse
    {
        $productUpdate->delete();

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil dihapus.');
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
