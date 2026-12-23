<?php

namespace App\Services;

use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\User;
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
     * Validate a coupon with cart, user, email, phone, and verification context.
     *
     * @param  iterable<int, mixed>|null  $cartItems
     * @return array{valid: bool, coupon: Coupon|null, discount: float, message: string, error_code?: string}
     */
    public function validateForContext(
        string $code,
        float $subtotal = 0,
        ?int $userId = null,
        ?string $customerEmail = null,
        ?iterable $cartItems = null,
        ?string $customerPhone = null,
        bool $isEmailVerified = false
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
            $matchesOwner = $userId !== null && $userId === $coupon->owner_user_id;

            if (! $matchesOwner) {
                return [
                    'valid' => false,
                    'coupon' => null,
                    'discount' => 0.0,
                    'message' => $userId === null
                        ? 'Kupon tidak valid atau tidak dapat digunakan.'
                        : 'Kupon personal ini hanya dapat digunakan oleh akun pemiliknya.',
                ];
            }
        }

        if ($coupon->require_login) {
            if ($userId === null) {
                return [
                    'valid' => false,
                    'coupon' => null,
                    'discount' => 0.0,
                    'error_code' => 'requires_login',
                    'message' => 'Kupon ini khusus member dengan email terverifikasi. Silakan masuk terlebih dahulu untuk menggunakannya.',
                ];
            }

            if (! $isEmailVerified) {
                return [
                    'valid' => false,
                    'coupon' => null,
                    'discount' => 0.0,
                    'error_code' => 'requires_email_verification',
                    'message' => 'Verifikasi alamat email akun Anda terlebih dahulu untuk menggunakan kupon ini.',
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

        if ($this->hasExceededUserLimit($coupon, $userId, $customerEmail, $customerPhone)) {
            return [
                'valid' => false,
                'coupon' => null,
                'discount' => 0.0,
                'message' => 'Batas penggunaan kupon untuk akun atau data pembeli Anda telah tercapai.',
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

        $discount = $this->calculateDiscount($coupon, $subtotal, $cartItems);

        return [
            'valid' => true,
            'coupon' => $coupon,
            'discount' => $discount,
            'message' => 'Kupon berhasil digunakan.',
        ];
    }

    /**
     * Apply coupon to a subtotal and return final total.
     *
     * @param  iterable<int, mixed>|null  $cartItems
     */
    public function apply(Coupon $coupon, float $subtotal, ?iterable $cartItems = null): float
    {
        $discount = $this->calculateDiscount($coupon, $subtotal, $cartItems);
        $total = $subtotal - $discount;

        return max($total, 0);
    }

    /**
     * Normalize email for duplicate detection, collapsing Gmail dots and plus-aliases.
     */
    public function normalizeEmail(?string $email): ?string
    {
        if ($email === null) {
            return null;
        }

        $normalized = mb_strtolower(trim($email));
        if ($normalized === '' || ! str_contains($normalized, '@')) {
            return $normalized !== '' ? $normalized : null;
        }

        [$local, $domain] = explode('@', $normalized, 2);

        if (in_array($domain, ['gmail.com', 'googlemail.com'], true)) {
            $plusPos = strpos($local, '+');
            if ($plusPos !== false) {
                $local = substr($local, 0, $plusPos);
            }
            $local = str_replace('.', '', $local);

            return $local !== '' ? $local.'@gmail.com' : $normalized;
        }

        return $normalized;
    }

    /**
     * Normalize phone number to international digits (e.g. 6281234567890).
     */
    public function normalizePhone(?string $phone): ?string
    {
        if ($phone === null) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($digits === '') {
            return null;
        }

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        if (str_starts_with($digits, '8')) {
            return '62'.$digits;
        }

        return $digits;
    }

    /**
     * Calculate discount amount based on type.
     *
     * @param  iterable<int, mixed>|null  $cartItems
     */
    private function calculateDiscount(Coupon $coupon, float $subtotal, ?iterable $cartItems = null): float
    {
        if ($coupon->discount_type === 'percentage') {
            $pct = min(max((float) $coupon->discount_amount, 0), 100);

            return round($subtotal * ($pct / 100));
        }

        if ($coupon->discount_type === 'fixed_price') {
            if ($cartItems === null) {
                return 0.0;
            }

            $items = collect($cartItems);
            if ($items->isEmpty()) {
                return 0.0;
            }

            $targetPrice = max(0.0, (float) $coupon->discount_amount);
            $discount = 0.0;

            foreach ($items as $item) {
                if ($item instanceof CartItem) {
                    $effective = $item->getAttribute('effective_price');
                    $unitPrice = $effective !== null
                        ? (float) $effective
                        : (float) ($item->productVariation ? $item->productVariation->price : 0.0);
                    $quantity = max(1, (int) $item->quantity);
                } elseif (is_object($item)) {
                    $unitPrice = (float) ($item->effective_price ?? $item->price ?? 0.0);
                    $quantity = max(1, (int) ($item->quantity ?? 1));
                } elseif (is_array($item)) {
                    $unitPrice = (float) ($item['effective_price'] ?? $item['price'] ?? 0.0);
                    $quantity = max(1, (int) ($item['quantity'] ?? 1));
                } else {
                    continue;
                }

                if ($unitPrice > $targetPrice) {
                    $discount += ($unitPrice - $targetPrice) * $quantity;
                }
            }

            return min(round($discount), max(0.0, $subtotal));
        }

        $amount = (float) $coupon->discount_amount;

        return $subtotal > 0 ? min($amount, $subtotal) : $amount;
    }

    /**
     * Check whether the user, email, or phone has reached the per-user usage limit.
     */
    private function hasExceededUserLimit(
        Coupon $coupon,
        ?int $userId,
        ?string $customerEmail,
        ?string $customerPhone = null
    ): bool {
        if ($coupon->max_uses_per_user === null) {
            return false;
        }

        $rawLowerEmail = $customerEmail !== null ? mb_strtolower(trim($customerEmail)) : null;
        $rawLowerEmail = ($rawLowerEmail !== null && $rawLowerEmail !== '') ? $rawLowerEmail : null;
        $canonicalEmail = $this->normalizeEmail($customerEmail);
        $emailsToMatch = array_values(array_unique(array_filter([$rawLowerEmail, $canonicalEmail])));
        $normalizedPhone = $this->normalizePhone($customerPhone);

        if ($userId === null && $emailsToMatch === [] && $normalizedPhone === null) {
            return false;
        }

        $usedByUser = CouponUsage::where('coupon_id', $coupon->id)
            ->where(function ($query) use ($userId, $emailsToMatch, $normalizedPhone): void {
                $hasCondition = false;

                if ($userId !== null) {
                    $query->where('user_id', $userId);
                    $hasCondition = true;
                }

                if ($emailsToMatch !== []) {
                    $placeholders = implode(', ', array_fill(0, count($emailsToMatch), '?'));
                    if ($hasCondition) {
                        $query->orWhereRaw("LOWER(customer_email) IN ({$placeholders})", $emailsToMatch);
                    } else {
                        $query->whereRaw("LOWER(customer_email) IN ({$placeholders})", $emailsToMatch);
                    }
                    $hasCondition = true;
                }

                if ($normalizedPhone !== null) {
                    if ($hasCondition) {
                        $query->orWhere('customer_phone', $normalizedPhone);
                    } else {
                        $query->where('customer_phone', $normalizedPhone);
                    }
                }
            })
            ->count();

        return $usedByUser >= $coupon->max_uses_per_user;
    }

    /**
     * Record coupon usage atomically, enforcing login/verification, global, and per-user limits.
     */
    public function recordUsage(
        Coupon $coupon,
        ?int $userId,
        int $orderId,
        ?string $customerEmail = null,
        ?string $customerPhone = null
    ): bool {
        $normalizedEmail = $this->normalizeEmail($customerEmail);
        $normalizedPhone = $this->normalizePhone($customerPhone);

        return DB::transaction(function () use ($coupon, $userId, $orderId, $normalizedEmail, $normalizedPhone): bool {
            $lockedCoupon = Coupon::where('id', $coupon->id)->lockForUpdate()->first();
            if (! $lockedCoupon || ! $lockedCoupon->isValid()) {
                return false;
            }

            if ($lockedCoupon->require_login) {
                if ($userId === null || ! User::whereKey($userId)->whereNotNull('email_verified_at')->exists()) {
                    return false;
                }
            }

            if ($this->hasExceededUserLimit($lockedCoupon, $userId, $normalizedEmail, $normalizedPhone)) {
                return false;
            }

            CouponUsage::create([
                'coupon_id' => $lockedCoupon->id,
                'user_id' => $userId,
                'customer_email' => $normalizedEmail,
                'customer_phone' => $normalizedPhone,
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
        if (in_array($order->status, ['paid', 'refunded'], true) || $order->refunded_at !== null) {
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
