<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductUpdate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class UpdateController extends Controller
{
    public function index(Request $request): Response
    {
        $user = Auth::user();

        $activeEntitlements = $user->entitlements()
            ->active()
            ->get(['id', 'product_id', 'product_variation_id']);

        $entitlementsByProduct = $activeEntitlements->pluck('id', 'product_id');
        $ownedProductIds = $entitlementsByProduct->keys();

        /** @var array<int, array<int, int>> $ownedVariationsByProduct */
        $ownedVariationsByProduct = [];
        foreach ($activeEntitlements as $entitlement) {
            $ownedVariationsByProduct[(int) $entitlement->product_id][] = (int) $entitlement->product_variation_id;
        }

        $search = $this->queryString($request, 'search');
        $productId = $this->queryString($request, 'product_id');

        $query = ProductUpdate::with(['product', 'productVariation:id,name'])
            ->visibleForOwnedVariations($ownedVariationsByProduct)
            ->published();

        if ($productId !== '' && ctype_digit($productId)) {
            $query->where('product_id', (int) $productId);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('version', 'like', "%{$search}%")
                    ->orWhere('changelog', 'like', "%{$search}%")
                    ->orWhereHas('product', fn ($pq) => $pq->where('title', 'like', "%{$search}%"));
            });
        }

        $previousReadAt = $user->updates_read_at;

        $updates = $query
            ->orderBy('published_at', 'desc')
            ->paginate(15)
            ->withQueryString()
            ->through(function ($update) use ($entitlementsByProduct, $previousReadAt) {
                $update->setAttribute('entitlement_id', $entitlementsByProduct->get($update->product_id));
                $update->setAttribute(
                    'is_unread',
                    $previousReadAt === null
                        || ($update->published_at !== null && $update->published_at->gt($previousReadAt))
                );

                return $update;
            });

        if ($search === '' && $productId === '') {
            $user->forceFill(['updates_read_at' => now()])->save();
        }

        $ownedProducts = Product::query()
            ->whereIn('id', $ownedProductIds)
            ->orderBy('title')
            ->get(['id', 'title']);

        return Inertia::render('Member/Updates/Index', [
            'updates' => $updates,
            'ownedProducts' => $ownedProducts,
            'filters' => [
                'search' => $search,
                'product_id' => $productId,
            ],
        ]);
    }
}
