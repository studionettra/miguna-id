<?php

namespace App\Http\Controllers;

use App\Mail\OrderPendingMail;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\SiteSetting;
use App\Services\CouponService;
use App\Services\EntitlementService;
use App\Services\MidtransService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;

class CheckoutController extends Controller
{
    public function store(Request $request, CouponService $couponService, MidtransService $midtransService)
    {
        if (! auth()->check()) {
            $request->validate([
                'customer_name' => 'required|string|max:255',
                'customer_email' => 'required|email|max:255',
                'customer_phone' => 'required|string|max:20',
            ]);
        }

        $cartItemsQuery = CartItem::with(['product', 'productVariation', 'bundle.products']);
        if (auth()->check()) {
            $cartItemsQuery->where('user_id', auth()->id());
        } else {
            $cartItemsQuery->where('session_id', session()->getId());
        }
        $cartItems = $cartItemsQuery->get();

        if ($cartItems->isEmpty()) {
            return redirect()->route('cart.index');
        }

        foreach ($cartItems as $item) {
            if (! $item->product || ! $item->product->is_active || ! $item->productVariation || ! $item->productVariation->is_active) {
                return redirect()->route('cart.index')->with('error', 'Salah satu produk di keranjang Anda sedang tidak tersedia atau tidak aktif.');
            }
        }

        DB::beginTransaction();
        try {
            $cartProductIds = $cartItems->pluck('product_id')->unique()->toArray();
            $subtotal = 0;
            $itemPrices = [];

            foreach ($cartItems as $item) {
                $price = $item->productVariation ? (float) $item->productVariation->price : 0;
                $appliedBundleId = null;

                if ($item->bundle_id && $item->bundle && $item->bundle->is_active) {
                    $bundleProductIds = $item->bundle->products->pluck('id')->toArray();
                    $isComplete = count(array_diff($bundleProductIds, $cartProductIds)) === 0;

                    if ($isComplete) {
                        $appliedBundleId = $item->bundle->id;
                        $price = round($price * (1 - ($item->bundle->discount_percentage / 100)));
                    }
                }

                $itemPrices[$item->id] = [
                    'price' => $price,
                    'bundle_id' => $appliedBundleId,
                ];
                $subtotal += ($price * $item->quantity);
            }

            $discount = 0;
            $couponCode = $request->input('coupon_code');
            $couponModel = null;

            if ($couponCode) {
                $validation = $couponService->validate($couponCode, $subtotal);
                if ($validation) {
                    $couponModel = $validation['coupon'];
                    $discount = $validation['discount'];
                } else {
                    return back()->with('error', 'Kupon tidak valid atau sudah tidak aktif.');
                }
            }

            $total = max(0, $subtotal - $discount);
            $isFreeOrder = ($total <= 0);

            $order = Order::create([
                'user_id' => auth()->id(),
                'session_id' => session()->getId(),
                'access_token' => Str::uuid()->toString(),
                'customer_name' => auth()->check() ? auth()->user()->name : $request->customer_name,
                'customer_email' => auth()->check() ? auth()->user()->email : $request->customer_email,
                'customer_phone' => auth()->check() ? ($request->customer_phone ?: auth()->user()->phone) : $request->customer_phone,
                'order_number' => 'ORD-'.strtoupper(uniqid()),
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'coupon_code' => $couponModel ? $couponModel->code : null,
                'total_amount' => $total,
                'status' => $isFreeOrder ? 'paid' : 'pending',
                'paid_at' => $isFreeOrder ? now() : null,
                'payment_method' => $isFreeOrder ? 'free' : 'midtrans',
            ]);

            foreach ($cartItems as $item) {
                $calculated = $itemPrices[$item->id] ?? [
                    'price' => $item->productVariation ? (float) $item->productVariation->price : 0,
                    'bundle_id' => null,
                ];

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item->product_id,
                    'product_variation_id' => $item->product_variation_id,
                    'bundle_id' => $calculated['bundle_id'],
                    'price' => $calculated['price'],
                    'quantity' => $item->quantity,
                ]);
            }

            if ($couponModel) {
                $couponService->recordUsage($couponModel, auth()->id(), $order->id);
            }

            if (auth()->check()) {
                CartItem::where('user_id', auth()->id())->delete();
            } else {
                CartItem::where('session_id', session()->getId())->delete();
            }

            if ($isFreeOrder) {
                app(EntitlementService::class)->grantForOrder($order);
                DB::commit();

                return redirect()->route('checkout.status', ['order' => $order->id, 'token' => $order->access_token]);
            }

            // Create Midtrans Transaction
            $transactionData = $midtransService->createTransaction($order, $order->customer_name, $order->customer_email);

            if ($transactionData) {
                $order->update([
                    'payment_id' => $transactionData['payment_id'],
                    'payment_url' => $transactionData['payment_url'],
                    'snap_token' => $transactionData['snap_token'],
                ]);

                DB::commit();

                // Kirim Email Pending
                try {
                    $userForEmail = auth()->check() ? auth()->user() : (object) [
                        'name' => $order->customer_name,
                        'email' => $order->customer_email,
                    ];
                    Mail::to($order->customer_email)->send(new OrderPendingMail($order, $userForEmail));
                } catch (\Throwable $e) {
                    Log::error('Failed to send pending email: '.$e->getMessage());
                }

                $uiMode = SiteSetting::where('key', 'midtrans_ui_mode')->value('value') ?? 'redirect';

                if ($uiMode === 'snap') {
                    // Jika mode snap, kita redirect ke status page, di status page akan men-trigger popup
                    return redirect()->route('checkout.status', ['order' => $order->id, 'token' => $order->access_token]);
                } else {
                    // Mode redirect, lempar langsung ke halaman midtrans
                    return Inertia::location($transactionData['payment_url']);
                }
            } else {
                throw new \Exception('Gagal membuat transaksi di Midtrans.');
            }

        } catch (\Throwable $th) {
            DB::rollBack();
            Log::error('Checkout Error: '.$th->getMessage());

            return back()->with('error', 'Terjadi kesalahan saat checkout. Silakan coba lagi.');
        }
    }

    public function status(Request $request, Order $order, MidtransService $midtransService, ?string $token = null)
    {
        // Allow access if logged in user owns the order, OR if they are a guest but have the correct access_token (from path or query), OR session_id matches
        $isOwner = auth()->check() && auth()->id() === $order->user_id;
        $isGuestWithToken = ($token === $order->access_token) || ($request->has('token') && $request->token === $order->access_token);
        $isGuestWithSession = ! $order->user_id && session()->getId() === $order->session_id;

        if (! $isOwner && ! $isGuestWithToken && ! $isGuestWithSession) {
            abort(403, 'Anda tidak memiliki akses ke pesanan ini.');
        }

        // Proactively sync status for local development where webhooks can't reach
        if ($order->status === 'pending') {
            $midtransService->syncStatus($order);
            $order->refresh();
        }

        $purchaseEvent = false;
        if ($order->status === 'paid' && ! session()->has('purchase_fired_'.$order->id)) {
            $purchaseEvent = true;
            session()->put('purchase_fired_'.$order->id, true);
        }

        return inertia('Checkout/Status', [
            'order' => $order->load(['items.product', 'items.productVariation', 'items.review']),
            'purchaseEvent' => $purchaseEvent,
        ]);
    }

    public function downloadInvoice(Request $request, Order $order, ?string $token = null)
    {
        $isOwner = auth()->check() && auth()->id() === $order->user_id;
        $isGuestWithToken = ($token === $order->access_token) || ($request->has('token') && $request->token === $order->access_token);
        $isGuestWithSession = ! $order->user_id && session()->getId() === $order->session_id;

        if (! $isOwner && ! $isGuestWithToken && ! $isGuestWithSession) {
            abort(403, 'Anda tidak memiliki akses ke faktur pesanan ini.');
        }

        if ($order->status !== 'paid') {
            abort(400, 'Faktur hanya dapat diunduh untuk pesanan yang telah lunas.');
        }

        $order->load(['items.product', 'items.productVariation', 'user']);

        $user = $order->user ?: (object) [
            'name' => $order->customer_name,
            'email' => $order->customer_email,
            'is_guest' => true,
        ];

        $pdf = Pdf::loadView('emails.orders.invoice', [
            'order' => $order,
            'user' => $user,
        ]);

        return $pdf->download("Invoice-{$order->order_number}.pdf");
    }
}
