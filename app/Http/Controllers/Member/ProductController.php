<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\License;
use App\Models\OrderItem;
use App\Services\DeliverablePresenter;
use App\Services\LicenseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    /**
     * Display a paginated listing of the member's products with search & category filters.
     */
    public function index(Request $request): Response
    {
        $user = Auth::user();

        $query = $user->entitlements()
            ->with(['product.category', 'productVariation'])
            ->active();

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->whereHas('product', function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%");
            });
        }

        $category = $this->queryString($request, 'category');
        if ($category !== '') {
            $query->whereHas('product.category', function ($q) use ($category): void {
                $q->where('slug', $category)->orWhere('id', $category);
            });
        }

        $entitlements = $query->latest()->paginate(12)->withQueryString();

        $ownedCategoryIds = $user->entitlements()
            ->active()
            ->join('products', 'entitlements.product_id', '=', 'products.id')
            ->distinct()
            ->pluck('products.category_id');

        $categories = Category::whereIn('id', $ownedCategoryIds)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        return Inertia::render('Member/Products/Index', [
            'entitlements' => $entitlements,
            'categories' => $categories,
            'filters' => [
                'search' => $search,
                'category' => $category,
            ],
        ]);
    }

    /**
     * Display the specified product entitlement.
     */
    public function show(int|string $id, DeliverablePresenter $deliverablePresenter): Response
    {
        $entitlement = Auth::user()->entitlements()
            ->with([
                'license',
                'order',
                'product.category',
                'productVariation.deliverables.guide:id,title,slug,subtitle,estimated_minutes,version_label,is_published',
                'downloads' => function ($query): void {
                    $query->latest('downloaded_at')->limit(10);
                },
                'product.updates' => function ($query): void {
                    $query->published()
                        ->orderBy('published_at', 'desc');
                },
            ])
            ->where('id', $id)
            ->active()
            ->firstOrFail();

        if ($entitlement->product && $entitlement->product->relationLoaded('updates')) {
            $variationId = (int) $entitlement->product_variation_id;
            $filteredUpdates = $entitlement->product->updates
                ->filter(fn ($u): bool => $u->product_variation_id === null || (int) $u->product_variation_id === $variationId)
                ->values();
            $entitlement->product->setRelation('updates', $filteredUpdates);
        }

        $serviceFulfillment = null;
        if ($entitlement->order_id !== null) {
            $orderItem = OrderItem::query()
                ->where('order_id', $entitlement->order_id)
                ->where('product_id', $entitlement->product_id)
                ->where('product_variation_id', $entitlement->product_variation_id)
                ->first(['id', 'fulfillment_status', 'fulfillment_scheduled_at', 'fulfillment_meeting_url', 'fulfillment_notes']);

            if ($orderItem && ($orderItem->fulfillment_status !== null || $deliverablePresenter->hasBookingDeliverable($entitlement->productVariation))) {
                $statusKey = $orderItem->fulfillment_status ?: 'awaiting_schedule';
                $serviceFulfillment = [
                    'status' => $statusKey,
                    'status_label' => DeliverablePresenter::statusLabel($statusKey),
                    'scheduled_at' => $orderItem->fulfillment_scheduled_at?->toIso8601String(),
                    'meeting_url' => $orderItem->fulfillment_meeting_url,
                    'notes' => $orderItem->fulfillment_notes,
                ];
            }
        }

        return Inertia::render('Member/Products/Show', [
            'entitlement' => $entitlement,
            'product' => $entitlement->product,
            'variation' => $entitlement->productVariation,
            'deliverables' => $deliverablePresenter->forEntitlement($entitlement),
            'serviceFulfillment' => $serviceFulfillment,
        ]);
    }

    /**
     * Unbind a single activated instance from the authenticated member's license.
     */
    public function unbindLicenseInstance(Request $request, License $license, LicenseService $licenseService): RedirectResponse
    {
        abort_if($license->user_id !== $request->user()->id, 404);

        $license->loadMissing('entitlement');

        if (! $license->is_active || ($license->entitlement && $license->entitlement->revoked_at !== null)) {
            return back()->with('error', 'Lisensi nonaktif tidak dapat diubah.');
        }

        $validated = $request->validate([
            'instance_id' => ['required', 'string', 'max:255'],
        ]);

        $removed = $licenseService->unbindInstance($license, $validated['instance_id']);

        if (! $removed) {
            return back()->with('error', 'Instansi tersebut tidak ditemukan pada daftar aktivasi lisensi.');
        }

        return back()->with('success', 'Aktivasi instansi berhasil dilepas.');
    }
}
