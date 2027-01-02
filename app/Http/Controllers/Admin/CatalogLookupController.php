<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductVariation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogLookupController extends Controller
{
    public const DEFAULT_LIMIT = 10;

    public const MAX_LIMIT = 30;

    public function products(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || (! $user->hasPermission('manage-content') && ! $user->hasPermission('manage-members'))) {
            abort(403);
        }

        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_LIMIT],
            'active_only' => ['nullable', 'boolean'],
            'active_variations_only' => ['nullable', 'boolean'],
            'exclude_id' => ['nullable', 'integer', 'min:1'],
            'with_variations' => ['nullable', 'boolean'],
        ]);

        $keyword = trim((string) ($validated['q'] ?? ''));
        $limit = (int) ($validated['limit'] ?? self::DEFAULT_LIMIT);
        $activeOnly = (bool) ($validated['active_only'] ?? false);
        $activeVariationsOnly = (bool) ($validated['active_variations_only'] ?? false);
        $excludeId = isset($validated['exclude_id']) ? (int) $validated['exclude_id'] : null;
        $withVariations = (bool) ($validated['with_variations'] ?? false);

        $query = Product::query()
            ->when($activeOnly, fn ($q) => $q->where('is_active', true))
            ->when($excludeId !== null, fn ($q) => $q->whereKeyNot($excludeId));

        if ($keyword !== '') {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($keyword));
            $likeTerm = "%{$escaped}%";
            $prefixTerm = "{$escaped}%";

            $query->where(function ($sub) use ($likeTerm): void {
                $sub->whereRaw("LOWER(title) LIKE ? ESCAPE '!'", [$likeTerm])
                    ->orWhereRaw("LOWER(slug) LIKE ? ESCAPE '!'", [$likeTerm]);
            });

            $total = (clone $query)->count();
            $query->orderByRaw("CASE WHEN LOWER(title) LIKE ? ESCAPE '!' THEN 0 ELSE 1 END", [$prefixTerm]);
        } else {
            $total = (clone $query)->count();
        }

        if ($withVariations) {
            $query->with(['variations' => fn ($q) => $q
                ->when($activeVariationsOnly, fn ($vq) => $vq->where('is_active', true))
                ->orderBy('id')
                ->select(['id', 'product_id', 'name', 'price', 'access_strategy']),
            ]);
        }

        $items = $query
            ->orderByDesc('id')
            ->limit($limit)
            ->get(['id', 'title', 'slug', 'is_active'])
            ->map(function (Product $product) use ($withVariations): array {
                $row = [
                    'id' => $product->id,
                    'title' => $product->title,
                    'slug' => $product->slug,
                    'is_active' => (bool) $product->is_active,
                ];

                if ($withVariations) {
                    $row['variations'] = $product->variations
                        ->map(fn (ProductVariation $variation): array => [
                            'id' => $variation->id,
                            'name' => $variation->name,
                            'price' => (float) $variation->price,
                            'access_strategy' => $variation->access_strategy,
                        ])
                        ->values()
                        ->all();
                }

                return $row;
            })
            ->values();

        return response()->json([
            'items' => $items,
            'total' => $total,
            'has_more' => $total > $items->count(),
        ]);
    }
}
