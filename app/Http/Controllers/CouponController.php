<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Services\CouponService;
use App\Services\ReferralService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function validateCoupon(Request $request, CouponService $couponService, ReferralService $referralService): JsonResponse
    {
        $request->validate([
            'coupon_code' => 'required|string',
            'subtotal' => 'nullable|numeric|min:0',
            'customer_email' => 'nullable|email|max:255',
            'customer_phone' => 'nullable|string|max:25',
        ]);

        $code = $request->input('coupon_code');
        $subtotal = (float) $request->input('subtotal', 0);

        $cartItems = CartItem::with('product')
            ->when(
                auth()->check(),
                fn ($q) => $q->where('user_id', auth()->id()),
                fn ($q) => $q->whereNull('user_id')->where('session_id', session()->getId())
            )
            ->get();

        $customerEmail = auth()->check()
            ? auth()->user()->email
            : $request->input('customer_email');

        $validation = $couponService->validateForContext(
            $code,
            $subtotal,
            auth()->check() ? (int) auth()->id() : null,
            $customerEmail,
            $cartItems
        );

        if (! $validation['valid']) {
            $customerPhone = auth()->check()
                ? ($request->input('customer_phone') ?: auth()->user()->phone)
                : $request->input('customer_phone');

            $referralValidation = $referralService->validateFriendReferral(
                (string) $code,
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

            $referrerExists = $referralService->findReferrerByCode((string) $code) !== null;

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
