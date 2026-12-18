<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use Illuminate\Support\Facades\DB;

class CouponService
{
    /**
     * Validate and retrieve a coupon by code without cart context.
     *
     * @return array{coupon: Coupon, discount: float}|null
     */
    public function validate(string $code, float $subtotal = 0): ?array
    {
        $result = $this->validateForContext($code, $subtotal);

        if (! $result['valid'] || ! $result['coupon']) {
            return null;
        }

        return [
            'coupon' => $result['coupon'],
            'discount' => $result['discount'],
        ];
    }

    /**
     * Validate a coupon with cart, user, and customer email context.
     *
     * @param  iterable<int, mixed>|null  $cartItems
     * @return array{valid: bool, coupon: Coupon|null, discount: float, message: string}
     */
    public function validateForContext(
        string $code,
        float $subtotal = 0,
        ?int $userId = null,
        ?string $customerEmail = null,
        ?iterable $cartItems = null
    ): array {
        $normalizedCode = mb_strtoupper(trim($code));

        $coupon = Coupon::with(['products:id', 'categories:id'])
            ->whereRaw('UPPER(code) = ?', [$normalizedCode])
            ->first();

        if (! $coupon || ! $coupon->isValid()) {
            return [
                'valid' => false,
                'coupon' => null,
                'discount' => 0.0,
                'message' => 'Kupon tidak valid atau sudah tidak aktif.',
            ];
        }

        if ($coupon->owner_user_id !== null) {
            $ownerEmail = mb_strtolower(trim((string) ($coupon->owner->email ?? '')));
            $normalizedCustomerEmail = $customerEmail ? mb_strtolower(trim($customerEmail)) : '';
            $matchesOwner = ($userId !== null && $userId === $coupon->owner_user_id)
                || ($ownerEmail !== '' && $normalizedCustomerEmail === $ownerEmail);

            if (! $matchesOwner) {
                return [
                    'valid' => false,
                    'coupon' => null,
                    'discount' => 0.0,
                    'message' => 'Kupon personal ini hanya dapat digunakan oleh akun pemiliknya.',
                ];
            }
        }

        if ($coupon->min_purchase !== null && $subtotal < (float) $coupon->min_purchase) {
            return [
                'valid' => false,
                'coupon' => null,
                'discount' => 0.0,
                'message' => 'Minimal belanja untuk kupon ini adalah Rp '.number_format((float) $coupon->min_purchase, 0, ',', '.').'.',
            ];
        }

        if ($this->hasExceededUserLimit($coupon, $userId, $customerEmail)) {
            return [
                'valid' => false,
                'coupon' => null,
                'discount' => 0.0,
                'message' => 'Batas penggunaan kupon untuk akun atau email Anda telah tercapai.',
            ];
        }

        $appliesTo = $coupon->applies_to ?: 'all';
        if ($appliesTo !== 'all') {
            $items = collect($cartItems ?? []);

            if ($items->isEmpty()) {
                return [
                    'valid' => false,
                    'coupon' => null,
                    'discount' => 0.0,
                    'message' => 'Keranjang belanja kosong atau tidak memenuhi syarat kupon.',
                ];
            }

            if ($appliesTo === 'products') {
                $allowedProductIds = $coupon->products->pluck('id')->map(fn ($id) => (int) $id)->all();

                $hasIneligible = $items->contains(function ($item) use ($allowedProductIds): bool {
                    $productId = (int) ($item->product_id ?? $item['product_id'] ?? 0);

                    return ! in_array($productId, $allowedProductIds, true);
                });

                if (empty($allowedProductIds) || $hasIneligible) {
                    return [
                        'valid' => false,
                        'coupon' => null,
                        'discount' => 0.0,
                        'message' => 'Kupon hanya berlaku untuk produk tertentu dan tidak dapat digunakan dengan produk lain di keranjang.',
                    ];
                }
            } elseif ($appliesTo === 'categories') {
                $allowedCategoryIds = $coupon->categories->pluck('id')->map(fn ($id) => (int) $id)->all();

                $hasIneligible = $items->contains(function ($item) use ($allowedCategoryIds): bool {
                    $categoryId = (int) ($item->product->category_id ?? $item['category_id'] ?? 0);

                    return $categoryId <= 0 || ! in_array($categoryId, $allowedCategoryIds, true);
                });

                if (empty($allowedCategoryIds) || $hasIneligible) {
                    return [
                        'valid' => false,
                        'coupon' => null,
                        'discount' => 0.0,
                        'message' => 'Kupon hanya berlaku untuk kategori tertentu dan tidak dapat digunakan dengan produk lain di keranjang.',
                    ];
                }
            }
        }

        $discount = $this->calculateDiscount($coupon, $subtotal);

        return [
            'valid' => true,
            'coupon' => $coupon,
            'discount' => $discount,
            'message' => 'Kupon berhasil digunakan.',
        ];
    }

    /**
     * Apply coupon to a subtotal and return final total.
     */
    public function apply(Coupon $coupon, float $subtotal): float
    {
        $discount = $this->calculateDiscount($coupon, $subtotal);
        $total = $subtotal - $discount;

        return max($total, 0);
    }

    /**
     * Calculate discount amount based on type.
     */
    private function calculateDiscount(Coupon $coupon, float $subtotal): float
    {
        if ($coupon->discount_type === 'percentage') {
            $pct = min(max((float) $coupon->discount_amount, 0), 100);

            return round($subtotal * ($pct / 100));
        }

        $amount = (float) $coupon->discount_amount;

        return $subtotal > 0 ? min($amount, $subtotal) : $amount;
    }

    /**
     * Check whether the user or guest email has reached the per-user usage limit.
     */
    private function hasExceededUserLimit(Coupon $coupon, ?int $userId, ?string $customerEmail): bool
    {
        if ($coupon->max_uses_per_user === null) {
            return false;
        }

        $normalizedEmail = $customerEmail ? mb_strtolower(trim($customerEmail)) : null;
        if ($userId === null && ($normalizedEmail === null || $normalizedEmail === '')) {
            return false;
        }

        $usedByUser = CouponUsage::where('coupon_id', $coupon->id)
            ->where(function ($query) use ($userId, $normalizedEmail): void {
                if ($userId !== null) {
                    $query->where('user_id', $userId);
                }

                if ($normalizedEmail !== null && $normalizedEmail !== '') {
                    if ($userId !== null) {
                        $query->orWhereRaw('LOWER(customer_email) = ?', [$normalizedEmail]);
                    } else {
                        $query->whereRaw('LOWER(customer_email) = ?', [$normalizedEmail]);
                    }
                }
            })
            ->count();

        return $usedByUser >= $coupon->max_uses_per_user;
    }

    /**
     * Record coupon usage atomically, enforcing global and per-user limits.
     */
    public function recordUsage(Coupon $coupon, ?int $userId, int $orderId, ?string $customerEmail = null): bool
    {
        $normalizedEmail = $customerEmail ? mb_strtolower(trim($customerEmail)) : null;

        return DB::transaction(function () use ($coupon, $userId, $orderId, $normalizedEmail): bool {
            $lockedCoupon = Coupon::where('id', $coupon->id)->lockForUpdate()->first();
            if (! $lockedCoupon || ! $lockedCoupon->isValid()) {
                return false;
            }

            if ($this->hasExceededUserLimit($lockedCoupon, $userId, $normalizedEmail)) {
                return false;
            }

            CouponUsage::create([
                'coupon_id' => $lockedCoupon->id,
                'user_id' => $userId,
                'customer_email' => $normalizedEmail,
                'order_id' => $orderId,
            ]);

            $lockedCoupon->increment('used_count');

            return true;
        });
    }

    /**
     * Release coupon usage when an unpaid order fails or is cancelled.
     */
    public function releaseUsageForOrder(Order $order): void
    {
        if ($order->status === 'paid') {
            return;
        }

        DB::transaction(function () use ($order): void {
            $usages = CouponUsage::where('order_id', $order->id)->get();
            foreach ($usages as $usage) {
                $coupon = Coupon::where('id', $usage->coupon_id)->lockForUpdate()->first();
                if ($coupon && $coupon->used_count > 0) {
                    $coupon->decrement('used_count');
                }
                $usage->delete();
            }
        });
    }
}
