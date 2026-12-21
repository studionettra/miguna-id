<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Wishlist;
use App\Support\TitlebarHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WishlistController extends Controller
{
    public function index(Request $request): Response
    {
        if (auth()->check()) {
            $products = auth()->user()
                ->wishlistProducts()
                ->where('is_active', true)
                ->with([
                    'category',
                    'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
                ])
                ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
                ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
                ->latest()
                ->get();
        } else {
            $ids = $this->normalizeProductIds($request->input('ids', []));

            $products = $ids === []
                ? collect()
                : Product::whereIn('id', $ids)
                    ->where('is_active', true)
                    ->with([
                        'category',
                        'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
                    ])
                    ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
                    ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
                    ->latest()
                    ->get();
        }

        return Inertia::render('Wishlist/Index', [
            'products' => $products,
        ])
            ->withViewData(['meta' => [
                'title' => TitlebarHelper::format('Wishlist'),
                'description' => 'Daftar produk digital pilihan yang Anda simpan untuk dibeli nanti.',
                'robots' => 'noindex, nofollow',
            ]]);
    }

    public function toggle(Request $request, Product $product): JsonResponse
    {
        if (! $product->is_active) {
            return response()->json(['message' => 'Produk tidak aktif.'], 404);
        }

        if (auth()->check()) {
            $wishlist = Wishlist::where('user_id', auth()->id())
                ->where('product_id', $product->id)
                ->first();

            if ($wishlist) {
                $wishlist->delete();
                $inWishlist = false;
                $message = 'Produk dihapus dari wishlist.';
            } else {
                Wishlist::create([
                    'user_id' => auth()->id(),
                    'product_id' => $product->id,
                ]);
                $inWishlist = true;
                $message = 'Produk berhasil disimpan ke wishlist.';
            }

            $count = auth()->user()
                ->wishlistProducts()
                ->where('products.is_active', true)
                ->count();

            return response()->json([
                'status' => $inWishlist ? 'added' : 'removed',
                'in_wishlist' => $inWishlist,
                'count' => $count,
                'message' => $message,
            ]);
        }

        return response()->json([
            'status' => 'guest_handled',
            'product_id' => $product->id,
            'message' => 'Wishlist tamu disimpan di browser.',
        ]);
    }

    public function sync(Request $request): JsonResponse
    {
        if (! auth()->check()) {
            return response()->json(['message' => 'Unauthorized.'], 401);
        }

        $ids = $this->normalizeProductIds($request->input('ids', []));
        if ($ids !== []) {
            $validProducts = Product::whereIn('id', $ids)->where('is_active', true)->pluck('id');

            if ($validProducts->isNotEmpty()) {
                $now = now();
                $userId = auth()->id();
                $rows = $validProducts->map(static fn (int $productId): array => [
                    'user_id' => $userId,
                    'product_id' => $productId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                Wishlist::insertOrIgnore($rows);
            }
        }

        $count = auth()->user()
            ->wishlistProducts()
            ->where('products.is_active', true)
            ->count();

        return response()->json([
            'status' => 'synced',
            'count' => $count,
        ]);
    }

    public function ids(): JsonResponse
    {
        if (auth()->check()) {
            $ids = auth()->user()
                ->wishlistProducts()
                ->where('products.is_active', true)
                ->pluck('products.id');

            return response()->json(['ids' => $ids]);
        }

        return response()->json(['ids' => []]);
    }

    /**
     * Extract flat positive integer product IDs, deduplicated and capped at 100 items.
     *
     * @return list<int>
     */
    private function normalizeProductIds(mixed $raw): array
    {
        if (is_string($raw)) {
            $candidates = explode(',', $raw);
        } elseif (is_array($raw)) {
            $candidates = $raw;
        } else {
            return [];
        }

        $normalized = [];
        foreach ($candidates as $candidate) {
            if (is_int($candidate) && $candidate > 0) {
                $normalized[] = $candidate;
            } elseif (is_string($candidate) && ctype_digit(trim($candidate))) {
                $intVal = (int) trim($candidate);
                if ($intVal > 0) {
                    $normalized[] = $intVal;
                }
            }

            if (count($normalized) >= 100) {
                break;
            }
        }

        return array_values(array_unique($normalized));
    }
}
