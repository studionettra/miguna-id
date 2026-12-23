<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Services\CartPricingService;
use App\Services\CouponService;
use App\Services\ReferralService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function validateCoupon(
        Request $request,
        CouponService $couponService,
        ReferralService $referralService,
        CartPricingService $cartPricingService
    ): JsonResponse {
        $request->validate([
            'coupon_code' => 'required|string',
            'subtotal' => 'nullable|numeric|min:0',
            'customer_email' => 'nullable|email|max:255',
            'customer_phone' => 'nullable|string|max:25',
        ]);

        $code = (string) $request->input('coupon_code');

        $cartItems = CartItem::with(['product', 'productVariation', 'bundle.products'])
            ->when(
                auth()->check(),
                fn ($q) => $q->where('user_id', auth()->id()),
                fn ($q) => $q->whereNull('user_id')->where('session_id', session()->getId())
            )
            ->get();

        $subtotal = $cartItems->isNotEmpty()
            ? $cartPricingService->evaluateCart($cartItems)['subtotal']
            : (float) $request->input('subtotal', 0);

        $customerEmail = auth()->check()
            ? auth()->user()->email
            : $request->input('customer_email');

        $customerPhone = auth()->check()
            ? ($request->input('customer_phone') ?: auth()->user()->phone)
            : $request->input('customer_phone');

        $isEmailVerified = auth()->check() && auth()->user()->hasVerifiedEmail();

        $validation = $couponService->validateForContext(
            $code,
            $subtotal,
            auth()->check() ? (int) auth()->id() : null,
            is_string($customerEmail) ? $customerEmail : null,
            $cartItems,
            is_string($customerPhone) ? $customerPhone : null,
            $isEmailVerified
        );

        if (! $validation['valid']) {
            $errorCode = $validation['error_code'] ?? null;
            if (in_array($errorCode, ['requires_login', 'requires_email_verification'], true)) {
                return response()->json([
                    'valid' => false,
                    'message' => $validation['message'],
                    'requires_login' => $errorCode === 'requires_login',
                    'requires_email_verification' => $errorCode === 'requires_email_verification',
                ], 422);
            }

            $referralValidation = $referralService->validateFriendReferral(
                $code,
                $subtotal,
                auth()->check() ? (int) auth()->id() : null,
                is_string($customerEmail) ? $customerEmail : null,
                is_string($customerPhone) ? $customerPhone : null
            );

            if ($referralValidation['valid']) {
                return response()->json([
                    'valid' => true,
                    'is_referral' => true,
                    'discount' => $referralValidation['discount'],
                    'message' => $referralValidation['message'],
                ]);
            }

            $referrerExists = $referralService->findReferrerByCode($code) !== null;

            $errorMessage = $referrerExists ? $referralValidation['message'] : $validation['message'];
            if (! auth()->check() && $referrerExists) {
                $errorMessage = 'Kode promo atau referral tidak dapat digunakan untuk pesanan ini.';
            }

            return response()->json([
                'valid' => false,
                'message' => $errorMessage,
            ], 422);
        }

        return response()->json([
            'valid' => true,
            'discount' => $validation['discount'],
            'message' => $validation['message'],
        ]);
    }
}
