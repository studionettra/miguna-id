<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\SendProductUpdateNotification;
use App\Models\Product;
use App\Models\ProductUpdate;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProductUpdateController extends Controller
{
    public function index(Request $request)
    {
        $query = ProductUpdate::with('product');

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search): void {
                $q->where('version', 'like', "%{$search}%")
                    ->orWhereHas('product', function ($pq) use ($search): void {
                        $pq->where('title', 'like', "%{$search}%");
                    });
            });
        }

        if ($request->filled('product_id')) {
            $query->where('product_id', (int) $request->input('product_id'));
        }

        if ($request->input('notified') === '1') {
            $query->where('is_notified', true);
        } elseif ($request->input('notified') === '0') {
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

    public function create()
    {
        $products = Product::select('id', 'title')->get();

        return Inertia::render('Admin/ProductUpdates/Create', [
            'products' => $products,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'version' => ['required', 'string', 'max:255'],
            'changelog' => ['required', 'string'],
            'email_message' => ['nullable', 'string'],
            'notify_users' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ]);

        $update = ProductUpdate::create($validated);

        $isPublished = ! $update->published_at || $update->published_at->lte(now());
        if ($update->notify_users && ! $update->is_notified && $isPublished) {
            SendProductUpdateNotification::dispatch($update);
            $update->update(['is_notified' => true]);
        }

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil dibuat.');
    }

    public function edit(ProductUpdate $productUpdate)
    {
        $products = Product::select('id', 'title')->get();

        return Inertia::render('Admin/ProductUpdates/Edit', [
            'productUpdate' => $productUpdate,
            'products' => $products,
        ]);
    }

    public function update(Request $request, ProductUpdate $productUpdate)
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'version' => ['required', 'string', 'max:255'],
            'changelog' => ['required', 'string'],
            'email_message' => ['nullable', 'string'],
            'notify_users' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ]);

        $productUpdate->update($validated);

        $isPublished = ! $productUpdate->published_at || $productUpdate->published_at->lte(now());
        if ($productUpdate->notify_users && ! $productUpdate->is_notified && $isPublished) {
            SendProductUpdateNotification::dispatch($productUpdate);
            $productUpdate->update(['is_notified' => true]);
        }

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil diperbarui.');
    }

    public function destroy(ProductUpdate $productUpdate)
    {
        $productUpdate->delete();

        return redirect()->route('admin.product-updates.index')->with('success', 'Pembaruan produk berhasil dihapus.');
    }
}
