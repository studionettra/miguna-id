<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\DokuService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    /**
     * Display a paginated listing of the member's orders with search & status filters.
     */
    public function index(Request $request): Response
    {
        $query = Auth::user()->orders()
            ->with('items.product');

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('items.product', fn ($pq) => $pq->where('title', 'like', "%{$search}%"));
            });
        }

        $status = $this->queryString($request, 'status');
        if ($status !== '' && in_array($status, ['paid', 'pending', 'cancelled', 'expired', 'failed', 'refunded'], true)) {
            $query->where('status', $status);
        }

        $orders = $query->latest()->paginate(10)->withQueryString();

        return Inertia::render('Member/Orders/Index', [
            'orders' => $orders,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Display the specified order.
     */
    public function show(int|string $id): Response
    {
        $user = Auth::user();

        $order = $user->orders()
            ->with(['items.product', 'items.productVariation', 'items.review', 'items.license', 'user'])
            ->findOrFail((int) $id);

        $entitlements = $user->entitlements()
            ->whereIn('product_id', $order->items->pluck('product_id'))
            ->active()
            ->get();

        foreach ($order->items as $item) {
            $matched = $entitlements->first(function ($entitlement) use ($item) {
                return $entitlement->product_id === $item->product_id
                    && $entitlement->product_variation_id === $item->product_variation_id;
            }) ?: $entitlements->firstWhere('product_id', $item->product_id);

            $item->setAttribute('entitlement_id', $matched?->id);
        }

        return Inertia::render('Member/Orders/Show', [
            'order' => $order,
        ]);
    }

    /**
     * Download the invoice for the specified order.
     */
    public function downloadInvoice(int|string $id): HttpResponse
    {
        $user = Auth::user();

        $order = $user->orders()
            ->with(['items.product', 'items.productVariation', 'user'])
            ->where('status', 'paid')
            ->findOrFail((int) $id);

        $cacheKey = 'invoice_pdf:'.$order->id.':'.md5((string) $order->getRawOriginal('updated_at'));

        $pdfOutput = Cache::remember($cacheKey, now()->addMinutes(30), static function () use ($order, $user): string {
            return Pdf::loadView('emails.orders.invoice', [
                'order' => $order,
                'user' => $user,
            ])->output();
        });

        return response($pdfOutput, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"Invoice-{$order->order_number}.pdf\"",
        ]);
    }

    /**
     * Allow member to self-cancel their pending order and restore coupon quota.
     */
    public function cancel(Order $order, DokuService $dokuService): RedirectResponse
    {
        abort_if($order->user_id !== Auth::id(), 403);

        if (! $dokuService->cancelPendingOrder($order)) {
            return back()->with('error', 'Hanya pesanan berstatus menunggu pembayaran yang dapat dibatalkan.');
        }

        return back()->with('success', 'Pesanan berhasil dibatalkan.');
    }
}
