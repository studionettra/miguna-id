<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\Entitlement;
use App\Services\ProductDeliveryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DownloadController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request, string $id, ProductDeliveryService $deliveryService): RedirectResponse|StreamedResponse
    {
        $user = $request->user();

        $entitlement = Entitlement::where('user_id', $user->id)
            ->where('id', $id)
            ->active()
            ->firstOrFail();

        $variation = $entitlement->productVariation;

        if (! $variation) {
            return back()->with('error', 'Produk tidak ditemukan.');
        }

        return $deliveryService->deliverForEntitlement($request, $entitlement, $user, $variation);
    }
}
