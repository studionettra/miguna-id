<?php

namespace App\Services;

use App\Models\CartItem;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Collection;

class CartPricingService
{
    /**
     * Evaluate cart items, bundle completeness, effective prices, and total subtotal.
     *
     * @param  EloquentCollection<int, CartItem>  $cartItems
     * @return array{
     *     item_prices: array<int, array{price: float, bundle_id: int|null}>,
     *     subtotal: float
     * }
     */
    public function evaluateCart(EloquentCollection $cartItems): array
    {
        $cartItems->loadMissing(['product', 'productVariation', 'bundle.products']);

        $productIdsByBundle = $cartItems
            ->filter(fn (CartItem $cartItem): bool => $cartItem->bundle_id !== null)
            ->groupBy('bundle_id')
            ->map(fn (Collection $items): array => $items->pluck('product_id')->unique()->all());
        $cartProductIds = $cartItems->pluck('product_id')->unique()->all();
        $itemPrices = [];
        $subtotal = 0.0;

        foreach ($cartItems as $item) {
            $basePrice = $item->productVariation ? (float) $item->productVariation->price : 0.0;
            $effectivePrice = $basePrice;
            $appliedBundleId = null;
            $bundleDiscountPercentage = 0;
            $bundleName = null;

            if ($item->bundle_id && $item->bundle && $item->bundle->is_active) {
                $bundleProducts = $item->bundle->products;
                $bundleProductIds = $bundleProducts->pluck('id')->all();
                $bundleCartProductIds = $productIdsByBundle->get($item->bundle_id, []);
                $allBundleProductsActive = ! $bundleProducts->contains(fn ($product): bool => ! $product->is_active);
                $isComplete = count($bundleProductIds) >= 2
                    && $allBundleProductsActive
                    && count(array_diff($bundleProductIds, $bundleCartProductIds)) === 0;

                if ($isComplete) {
                    $appliedBundleId = $item->bundle->id;
                    $bundleDiscountPercentage = (int) $item->bundle->discount_percentage;
                    $bundleName = $item->bundle->name;
                    $effectivePrice = round($basePrice * (1 - ($bundleDiscountPercentage / 100)));
                }
            } elseif (
                $item->is_order_bump
                && $item->bump_price !== null
                && $item->bump_source_product_id !== null
                && in_array($item->bump_source_product_id, $cartProductIds, true)
            ) {
                $effectivePrice = min($basePrice, max(0.0, (float) $item->bump_price));
            }

            $item->setAttribute('effective_price', $effectivePrice);
            $item->setAttribute('bundle_discount_percentage', $bundleDiscountPercentage);
            $item->setAttribute('bundle_name', $bundleName);

            $itemPrices[$item->id] = [
                'price' => $effectivePrice,
                'bundle_id' => $appliedBundleId,
            ];

            $quantity = max(1, (int) $item->quantity);
            $subtotal += ($effectivePrice * $quantity);
        }

        return [
            'item_prices' => $itemPrices,
            'subtotal' => $subtotal,
        ];
    }
}
