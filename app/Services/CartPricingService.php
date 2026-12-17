<?php

namespace App\Services;

use App\Models\CartItem;
use Illuminate\Support\Collection;

class CartPricingService
{
    /**
     * Evaluate cart items, bundle completeness, effective prices, and total subtotal.
     *
     * @param  Collection<int, CartItem>  $cartItems
     * @return array{
     *     item_prices: array<int, array{price: float, bundle_id: int|null}>,
     *     subtotal: float
     * }
     */
    public function evaluateCart(Collection $cartItems): array
    {
        $cartItems->loadMissing(['product', 'productVariation', 'bundle.products']);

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
                $allBundleProductsActive = ! $bundleProducts->contains(fn ($product): bool => ! $product->is_active);
                $isComplete = count($bundleProductIds) >= 2
                    && $allBundleProductsActive
                    && count(array_diff($bundleProductIds, $cartProductIds)) === 0;

                if ($isComplete) {
                    $appliedBundleId = $item->bundle->id;
                    $bundleDiscountPercentage = (int) $item->bundle->discount_percentage;
                    $bundleName = $item->bundle->name;
                    $effectivePrice = round($basePrice * (1 - ($bundleDiscountPercentage / 100)));
                }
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
