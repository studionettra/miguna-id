<?php

namespace App\Http\Controllers;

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
        $token = $request->query('token');
        if (empty($order->access_token) || ! is_string($token) || ! hash_equals($order->access_token, $token)) {
            abort(403, 'Akses ditolak. Token tidak valid.');
        }

        if ($item->order_id !== $order->id) {
            abort(404, 'Item tidak ditemukan dalam pesanan ini.');
        }

        if ($order->status === 'refunded') {
            return back()->with('error', 'Pesanan ini telah dikembalikan dananya sehingga akses unduhan tidak lagi aktif.');
        }

        if ($order->status !== 'paid') {
            return back()->with('error', 'Pesanan belum lunas.');
        }

        if ($order->paid_at && $order->paid_at->diffInHours(now()) >= 24) {
            return back()->with('error', 'Tautan unduhan telah kedaluwarsa (lebih dari 24 jam). Silakan buat akun menggunakan email yang sama dengan pesanan ini untuk mengakses produk di Member Area secara permanen.');
        }

        $variation = $item->productVariation;
        if (! $variation) {
            return back()->with('error', 'Produk tidak ditemukan.');
        }

        return $deliveryService->deliverForOrderItem($request, $order, $item, $variation);
    }
}
