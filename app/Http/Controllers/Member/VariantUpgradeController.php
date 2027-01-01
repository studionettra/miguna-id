<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Mail\OrderPendingMail;
use App\Services\DokuService;
use App\Services\OrderFulfillmentService;
use App\Services\TrafficAttributionService;
use App\Services\VariantUpgradeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class VariantUpgradeController extends Controller
{
    public function store(
        Request $request,
        int|string $id,
        VariantUpgradeService $upgradeService,
        DokuService $dokuService,
        OrderFulfillmentService $fulfillmentService,
    ): RedirectResponse|SymfonyResponse {
        $validated = $request->validate([
            'target_variation_id' => ['required', 'integer', 'exists:product_variations,id'],
            'meta_consent_granted' => ['nullable', 'boolean'],
        ]);

        $user = $request->user();
        $entitlement = $user->entitlements()
            ->with(['order', 'productVariation'])
            ->where('id', $id)
            ->active()
            ->firstOrFail();

        $attributionService = app(TrafficAttributionService::class);
        $cookieAttribution = $attributionService->readFromRequest($request);
        $sourceOrder = $entitlement->order;

        $attributionContext = [
            'share_link_id' => $cookieAttribution['share_link_id'] ?? ($cookieAttribution['utm_source'] === null ? $sourceOrder?->share_link_id : null),
            'utm_source' => $cookieAttribution['utm_source'] ?? $sourceOrder?->utm_source,
            'utm_medium' => $cookieAttribution['utm_medium'] ?? ($cookieAttribution['utm_source'] === null ? $sourceOrder?->utm_medium : null),
            'utm_campaign' => $cookieAttribution['utm_campaign'] ?? ($cookieAttribution['utm_source'] === null ? $sourceOrder?->utm_campaign : null),
        ];

        $trackingContext = $attributionService->extractTrackingContext(
            $request,
            $request->boolean('meta_consent_granted')
        );

        $order = $upgradeService->createUpgradeOrder(
            $user,
            $entitlement,
            (int) $validated['target_variation_id'],
            $attributionContext,
            $trackingContext,
        );

        if ((float) $order->total_amount <= 0.0) {
            $fulfillmentService->markAsPaid($order, 'free', source: 'variant_upgrade_free');

            return redirect()->route('checkout.status', ['order' => $order->id])
                ->with('success', 'Upgrade varian berhasil diaktifkan.');
        }

        try {
            $transactionData = $dokuService->createTransaction($order, (string) $order->customer_name, (string) $order->customer_email);
            if (! $transactionData) {
                throw new \RuntimeException('Gagal membuat transaksi upgrade di DOKU.');
            }

            $order->update([
                'payment_id' => $transactionData['payment_id'],
                'payment_url' => $transactionData['payment_url'],
            ]);

            try {
                Mail::to($order->customer_email)->send(new OrderPendingMail($order, $user));
            } catch (\Throwable $e) {
                Log::error('Failed to send pending upgrade order email: '.$e->getMessage());
            }

            return Inertia::location($transactionData['payment_url']);
        } catch (\Throwable $e) {
            $order->update(['status' => 'cancelled']);
            Log::error('Variant upgrade checkout error: '.$e->getMessage(), [
                'order_id' => $order->id,
            ]);

            return back()->with('error', 'Terjadi kesalahan saat memulai pembayaran upgrade. Silakan coba lagi.');
        }
    }
}
