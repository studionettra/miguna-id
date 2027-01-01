<?php

namespace App\Services;

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class VariantUpgradeService
{
    /**
     * Compute the effective paid price basis for an entitlement (anti-coupon-exploit).
     */
    public function paidBasisPrice(Entitlement $entitlement): float
    {
        if ($entitlement->order_id !== null) {
            $paidItem = OrderItem::query()
                ->where('order_id', $entitlement->order_id)
                ->where('product_id', $entitlement->product_id)
                ->where('product_variation_id', $entitlement->product_variation_id)
                ->first(['price']);

            if ($paidItem !== null) {
                return max(0.0, (float) $paidItem->price);
            }
        }

        $entitlement->loadMissing('productVariation');

        return max(0.0, (float) ($entitlement->productVariation->price ?? 0.0));
    }

    /**
     * List eligible higher-tier variations for upgrading an active member entitlement.
     *
     * @return array<int, array{id: int, name: string, summary: string|null, features: array<int, string>, original_price: float, credit_amount: float, upgrade_price: float}>
     */
    public function optionsForEntitlement(Entitlement $entitlement): array
    {
        $sourceVariation = $entitlement->productVariation;
        if (! $sourceVariation) {
            return [];
        }

        $ownedVariationIds = Entitlement::query()
            ->where('user_id', $entitlement->user_id)
            ->where('product_id', $entitlement->product_id)
            ->active()
            ->pluck('product_variation_id')
            ->all();

        $sourceCatalogPrice = (float) $sourceVariation->price;
        $paidBasis = $this->paidBasisPrice($entitlement);

        return ProductVariation::query()
            ->where('product_id', $entitlement->product_id)
            ->where('is_active', true)
            ->where('price', '>', $sourceCatalogPrice)
            ->whereNotIn('id', $ownedVariationIds)
            ->orderBy('price')
            ->get()
            ->map(function (ProductVariation $target) use ($paidBasis): array {
                $targetPrice = (float) $target->price;
                $upgradePrice = max(0.0, round($targetPrice - $paidBasis, 2));

                return [
                    'id' => $target->id,
                    'name' => $target->name,
                    'summary' => $target->summary,
                    'features' => is_array($target->features) ? array_values($target->features) : [],
                    'original_price' => $targetPrice,
                    'credit_amount' => min($targetPrice, $paidBasis),
                    'upgrade_price' => $upgradePrice,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Find a higher-tier active entitlement purchased as an upgrade from this entitlement.
     *
     * @return array{entitlement_id: int, variation_name: string}|null
     */
    public function upgradedTo(Entitlement $entitlement): ?array
    {
        $upgradeItem = OrderItem::query()
            ->where('upgrade_from_entitlement_id', $entitlement->id)
            ->whereHas('order', fn ($q) => $q->where('status', 'paid')->where('user_id', $entitlement->user_id))
            ->latest('id')
            ->first(['order_id', 'product_variation_id']);

        if (! $upgradeItem) {
            return null;
        }

        $targetEntitlement = Entitlement::query()
            ->with('productVariation:id,name')
            ->where('user_id', $entitlement->user_id)
            ->where('order_id', $upgradeItem->order_id)
            ->where('product_variation_id', $upgradeItem->product_variation_id)
            ->active()
            ->first(['id', 'product_variation_id']);

        if (! $targetEntitlement) {
            return null;
        }

        return [
            'entitlement_id' => $targetEntitlement->id,
            'variation_name' => $targetEntitlement->productVariation->name ?? 'Varian Lebih Tinggi',
        ];
    }

    /**
     * Create an upgrade order for the price difference only (coupons and referrals disabled).
     *
     * @param  array<string, mixed>  $attributionContext
     * @param  array<string, mixed>  $trackingContext
     */
    public function createUpgradeOrder(
        User $user,
        Entitlement $sourceEntitlement,
        int $targetVariationId,
        array $attributionContext = [],
        array $trackingContext = [],
    ): Order {
        $sourceEntitlement->loadMissing('productVariation');
        $sourceVariation = $sourceEntitlement->productVariation;

        if (! $sourceVariation) {
            throw ValidationException::withMessages([
                'target_variation_id' => 'Varian asal tidak ditemukan.',
            ]);
        }

        $targetVariation = ProductVariation::query()
            ->where('id', $targetVariationId)
            ->where('product_id', $sourceEntitlement->product_id)
            ->where('is_active', true)
            ->first();

        if (! $targetVariation) {
            throw ValidationException::withMessages([
                'target_variation_id' => 'Varian tujuan tidak valid atau sedang tidak aktif.',
            ]);
        }

        if ((float) $targetVariation->price <= (float) $sourceVariation->price) {
            throw ValidationException::withMessages([
                'target_variation_id' => 'Hanya dapat upgrade ke varian dengan harga lebih tinggi.',
            ]);
        }

        $alreadyOwned = Entitlement::query()
            ->where('user_id', $user->id)
            ->where('product_id', $sourceEntitlement->product_id)
            ->where('product_variation_id', $targetVariation->id)
            ->active()
            ->exists();

        if ($alreadyOwned) {
            throw ValidationException::withMessages([
                'target_variation_id' => 'Anda sudah memiliki akses aktif untuk varian tujuan ini.',
            ]);
        }

        $paidBasis = $this->paidBasisPrice($sourceEntitlement);
        $upgradePrice = max(0.0, round((float) $targetVariation->price - $paidBasis, 2));
        $isFreeUpgrade = $upgradePrice <= 0.0;

        return DB::transaction(function () use ($user, $sourceEntitlement, $sourceVariation, $targetVariation, $upgradePrice, $isFreeUpgrade, $attributionContext, $trackingContext): Order {
            $order = Order::query()->create([
                'user_id' => $user->id,
                'customer_name' => $user->name,
                'customer_email' => $user->email,
                'google_email' => $sourceEntitlement->drive_access_email ?: $user->email,
                'customer_phone' => $sourceEntitlement->order?->customer_phone,
                'order_number' => $this->generateOrderNumber(),
                'subtotal' => $upgradePrice,
                'discount_amount' => 0,
                'coupon_code' => null,
                'referred_by_user_id' => null,
                'referral_code' => null,
                'total_amount' => $upgradePrice,
                'status' => 'pending',
                'payment_method' => $isFreeUpgrade ? 'free' : 'doku',
                ...$attributionContext,
                ...$trackingContext,
            ]);

            OrderItem::query()->create([
                'order_id' => $order->id,
                'product_id' => $sourceEntitlement->product_id,
                'product_variation_id' => $targetVariation->id,
                'upgrade_from_variation_id' => $sourceVariation->id,
                'upgrade_from_entitlement_id' => $sourceEntitlement->id,
                'price' => $upgradePrice,
                'quantity' => 1,
            ]);

            return $order;
        });
    }

    private function generateOrderNumber(): string
    {
        do {
            $candidate = 'UPG-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));
        } while (Order::query()->where('order_number', $candidate)->exists());

        return $candidate;
    }
}
