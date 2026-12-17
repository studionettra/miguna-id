<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Services\CouponService;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function validateCoupon(Request $request, CouponService $couponService)
    {
        $request->validate([
            'coupon_code' => 'required|string',
            'subtotal' => 'nullable|numeric|min:0',
            'customer_email' => 'nullable|email|max:255',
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
            auth()->id(),
            $customerEmail,
            $cartItems
        );

        if (! $validation['valid']) {
            return response()->json([
                'valid' => false,
                'message' => $validation['message'],
            ], 422);
        }

        return response()->json([
            'valid' => true,
            'discount' => $validation['discount'],
            'message' => $validation['message'],
        ]);
    }
}
