<?php

namespace App\Http\Controllers;

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Services\ProductDeliveryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class GuestDownloadController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request, Order $order, OrderItem $item, ProductDeliveryService $deliveryService): RedirectResponse|StreamedResponse
    {
        if ($item->order_id !== $order->id) {
            abort(404, 'Item tidak ditemukan dalam pesanan ini.');
        }

        $isAuthenticatedOwner = $request->user() !== null
            && $order->user_id !== null
            && (int) $request->user()->id === (int) $order->user_id;

        if ($order->user_id !== null) {
            if (! $isAuthenticatedOwner) {
                abort(403, 'Akses ditolak. Silakan masuk dengan akun pemilik pesanan.');
            }
        } else {
            $providedToken = $request->query('token');
            $sessionToken = $request->session()->get("guest_order_access.{$order->id}");

            $hasValidQueryToken = ! empty($order->access_token)
                && is_string($providedToken)
                && $providedToken !== ''
                && hash_equals($order->access_token, $providedToken);
            $hasValidSessionToken = ! empty($order->access_token)
                && is_string($sessionToken)
                && $sessionToken !== ''
                && hash_equals($order->access_token, $sessionToken);
            $hasMatchingGuestSession = ! empty($order->session_id)
                && $request->session()->getId() === $order->session_id;

            if (! $hasValidQueryToken && ! $hasValidSessionToken && ! $hasMatchingGuestSession) {
                abort(403, 'Akses ditolak. Link pesanan tidak valid.');
            }
        }

        if ($order->status === 'refunded') {
            return back()->with('error', 'Pesanan ini telah diproses refund sehingga akses unduhan tidak lagi aktif.');
        }

        if ($order->status !== 'paid') {
            return back()->with('error', 'Pesanan belum lunas.');
        }

        if ($order->user_id !== null) {
            $hasActiveEntitlement = Entitlement::query()
                ->where('user_id', $order->user_id)
                ->where('product_id', $item->product_id)
                ->where('product_variation_id', $item->product_variation_id)
                ->active()
                ->exists();

            if (! $hasActiveEntitlement) {
                abort(403, 'Hak akses produk ini telah dicabut atau tidak aktif.');
            }
        } elseif ($order->paid_at && $order->paid_at->diffInHours(now()) >= 24) {
            return back()->with('error', 'Link unduhan telah kedaluwarsa (lebih dari 24 jam). Silakan masuk atau buat akun menggunakan email yang sama dengan pesanan ini untuk mengakses produk di Dashboard Member secara permanen.');
        }

        $variation = $item->productVariation;
        if (! $variation) {
            return back()->with('error', 'Produk tidak ditemukan.');
        }

        return $deliveryService->deliverForOrderItem($request, $order, $item, $variation);
    }
}
