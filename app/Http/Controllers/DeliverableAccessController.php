<?php

namespace App\Http\Controllers;

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariationDeliverable;
use App\Services\ProductDeliveryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DeliverableAccessController extends Controller
{
    public function accessForMember(
        Request $request,
        int|string $id,
        ProductVariationDeliverable $deliverable,
        ProductDeliveryService $deliveryService,
    ): RedirectResponse|StreamedResponse {
        $user = $request->user();
        $entitlement = Entitlement::query()
            ->where('user_id', $user->id)
            ->where('id', $id)
            ->active()
            ->firstOrFail();

        abort_unless(
            $deliverable->is_active && (int) $deliverable->product_variation_id === (int) $entitlement->product_variation_id,
            403,
            'Aset ini tidak termasuk dalam varian produk yang Anda miliki.'
        );

        return $deliveryService->deliverAsset(
            request: $request,
            deliverable: $deliverable,
            userId: $user->id,
            orderItem: null,
            entitlement: $entitlement,
            orderId: null,
        );
    }

    public function accessForGuest(
        Request $request,
        Order $order,
        OrderItem $item,
        ProductVariationDeliverable $deliverable,
        ProductDeliveryService $deliveryService,
    ): RedirectResponse|StreamedResponse {
        abort_unless($item->order_id === $order->id, 404, 'Item tidak ditemukan dalam pesanan ini.');

        if ($order->user_id !== null) {
            $isOwner = $request->user() !== null && (int) $request->user()->id === (int) $order->user_id;
            abort_unless($isOwner, 403, 'Akses ditolak. Silakan masuk dengan akun pemilik pesanan.');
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

            abort_unless(
                $hasValidQueryToken || $hasValidSessionToken || $hasMatchingGuestSession,
                403,
                'Akses ditolak. Token tidak valid.'
            );
        }

        if ($order->status === 'refunded') {
            return back()->with('error', 'Pesanan ini telah dikembalikan dananya sehingga akses tidak lagi aktif.');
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

            abort_unless($hasActiveEntitlement, 403, 'Hak akses produk ini telah dicabut atau tidak aktif.');
        } elseif ($order->paid_at && $order->paid_at->diffInHours(now()) >= 24) {
            return back()->with('error', 'Tautan akses tamu telah kedaluwarsa (lebih dari 24 jam). Silakan masuk atau buat akun menggunakan email yang sama dengan pesanan ini.');
        }

        abort_unless(
            $deliverable->is_active && (int) $deliverable->product_variation_id === (int) $item->product_variation_id,
            403,
            'Aset ini tidak termasuk dalam varian produk yang Anda miliki.'
        );

        return $deliveryService->deliverAsset(
            request: $request,
            deliverable: $deliverable,
            userId: $request->user()?->id ? (int) $request->user()->id : null,
            orderItem: $item,
            entitlement: null,
            orderId: $order->id,
        );
    }
}
