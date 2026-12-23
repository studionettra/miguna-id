<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\Entitlement;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductOrderBump;
use App\Models\SiteSetting;
use App\Services\CartPricingService;
use App\Services\FunnelAnalyticsService;
use App\Support\TitlebarHelper;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function index(CartPricingService $cartPricingService): Response
    {
        $query = CartItem::with(['product.category', 'productVariation', 'bundle.products']);

        if (auth()->check()) {
            $query->where('user_id', auth()->id());
        } else {
            $query->whereNull('user_id')->where('session_id', session()->getId());
        }

        $cartItems = $query->get();
        $cartPricingService->evaluateCart($cartItems);

        $cartProductIds = $cartItems->pluck('product_id')->unique()->all();
        $ownedProductIds = auth()->check()
            ? Entitlement::where('user_id', auth()->id())->active()->pluck('product_id')->unique()->all()
            : [];
        $excludedProductIds = array_values(array_unique(array_merge($cartProductIds, $ownedProductIds)));

        $orderBumps = $cartProductIds !== []
            ? ProductOrderBump::query()
                ->with(['bumpProduct:id,title,slug,cover_image,is_active', 'bumpVariation:id,product_id,name,price,is_active'])
                ->whereIn('source_product_id', $cartProductIds)
                ->where('is_active', true)
                ->when($excludedProductIds !== [], fn ($q) => $q->whereNotIn('bump_product_id', $excludedProductIds))
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->filter(fn (ProductOrderBump $bump): bool => $bump->bumpProduct !== null && $bump->bumpProduct->is_active && $bump->bumpVariation !== null && $bump->bumpVariation->is_active)
                ->unique('bump_product_id')
                ->take(2)
                ->values()
            : collect();

        $rawBadges = (string) SiteSetting::get('checkout_payment_badges', 'QRIS');
        $paymentBadges = array_values(array_unique(array_filter(array_map(
            static fn (string $badge): string => trim($badge),
            explode(',', $rawBadges)
        ))));

        return Inertia::render('Cart/Index', [
            'cartItems' => $cartItems,
            'orderBumps' => $orderBumps,
            'paymentBadges' => $paymentBadges !== [] ? $paymentBadges : ['QRIS'],
        ])
            ->withViewData(['meta' => [
                'title' => TitlebarHelper::format('Keranjang Belanja'),
                'robots' => 'noindex, nofollow',
            ]]);
    }

    public function add(Request $request): RedirectResponse
    {
        $request->validate([
            'product_id' => 'required|exists:products,id',
            'product_variation_id' => 'required|exists:product_variations,id',
        ]);

        $product = Product::where('id', $request->product_id)->where('is_active', true)->first();
        if (! $product) {
            return redirect()->back()->with('error', 'Produk tidak ditemukan atau sedang tidak aktif.');
        }

        $variation = $product->variations()->where('id', $request->product_variation_id)->where('is_active', true)->first();
        if (! $variation) {
            return redirect()->back()->with('error', 'Pilihan lisensi/variasi produk sedang tidak aktif.');
        }

        DB::beginTransaction();
        try {
            $query = CartItem::where('product_id', $request->product_id)
                ->where('product_variation_id', $request->product_variation_id);

            if (auth()->check()) {
                $query->where('user_id', auth()->id());
            } else {
                $query->whereNull('user_id')->where('session_id', session()->getId());
            }

            $cartItem = $query->first();

            if ($cartItem) {
                if ($request->boolean('buy_now')) {
                    DB::commit();

                    return redirect()->route('cart.index');
                }

                DB::commit();

                return redirect()->back()->with('message', 'Produk dengan lisensi ini sudah ada di keranjang Anda.');
            }

            CartItem::create([
                'user_id' => auth()->id(),
                'session_id' => auth()->check() ? null : session()->getId(),
                'product_id' => $request->product_id,
                'product_variation_id' => $request->product_variation_id,
                'quantity' => 1,
            ]);
            DB::commit();

            app(FunnelAnalyticsService::class)->record(
                'add_to_cart',
                productId: (int) $request->product_id,
                userId: auth()->id() ? (int) auth()->id() : null
            );

            if ($request->boolean('buy_now')) {
                return redirect()->route('cart.index');
            }

            return redirect()->back()->with('success', 'Produk berhasil ditambahkan ke keranjang.');
        } catch (\Throwable $th) {
            DB::rollBack();

            Log::error('Gagal menambahkan produk ke keranjang.', [
                'product_id' => $request->product_id,
                'product_variation_id' => $request->product_variation_id,
                'user_id' => auth()->id(),
                'error' => $th->getMessage(),
            ]);

            return redirect()->back()->with('error', 'Gagal menambahkan produk ke keranjang.');
        }
    }

    public function addOrderBump(ProductOrderBump $bump): RedirectResponse
    {
        $bump->loadMissing(['bumpProduct', 'bumpVariation']);

        if (! $bump->is_active || ! $bump->bumpProduct || ! $bump->bumpProduct->is_active || ! $bump->bumpVariation || ! $bump->bumpVariation->is_active) {
            return back()->with('error', 'Penawaran pelengkap tidak lagi tersedia.');
        }

        $sourceInCart = CartItem::query()
            ->when(
                auth()->check(),
                fn ($q) => $q->where('user_id', auth()->id()),
                fn ($q) => $q->whereNull('user_id')->where('session_id', session()->getId())
            )
            ->where('product_id', $bump->source_product_id)
            ->exists();

        if (! $sourceInCart) {
            return back()->with('error', 'Produk utama untuk penawaran pelengkap ini tidak ada di keranjang.');
        }

        $exists = CartItem::query()
            ->when(
                auth()->check(),
                fn ($q) => $q->where('user_id', auth()->id()),
                fn ($q) => $q->whereNull('user_id')->where('session_id', session()->getId())
            )
            ->where('product_id', $bump->bump_product_id)
            ->exists();

        if ($exists) {
            return back()->with('message', 'Produk pelengkap sudah ada di keranjang Anda.');
        }

        CartItem::create([
            'user_id' => auth()->id(),
            'session_id' => auth()->check() ? null : session()->getId(),
            'product_id' => $bump->bump_product_id,
            'product_variation_id' => $bump->bump_product_variation_id,
            'is_order_bump' => true,
            'bump_source_product_id' => $bump->source_product_id,
            'bump_price' => $bump->bump_price,
            'quantity' => 1,
        ]);

        app(FunnelAnalyticsService::class)->record(
            'add_to_cart',
            productId: (int) $bump->bump_product_id,
            userId: auth()->id() ? (int) auth()->id() : null
        );

        return back()->with('success', 'Produk pelengkap berhasil ditambahkan ke keranjang.');
    }

    public function addBundle(Request $request): RedirectResponse
    {
        $request->validate([
            'bundle_id' => 'required|exists:product_bundles,id',
        ]);

        $bundle = ProductBundle::with(['products.variations' => function ($vq): void {
            $vq->where('is_active', true)->orderBy('price')->orderBy('id');
        }])->findOrFail((int) $request->input('bundle_id'));

        if (! $bundle->isAvailable()) {
            return redirect()->back()->with('error', 'Paket bundle tidak tersedia saat ini.');
        }

        $hasMissingVariation = $bundle->products->contains(fn ($product): bool => $product->variations->isEmpty());
        if ($hasMissingVariation) {
            return redirect()->back()->with('error', 'Salah satu produk dalam paket bundle belum memiliki variasi aktif.');
        }

        DB::beginTransaction();
        try {
            $addedProductIds = [];
            foreach ($bundle->products as $product) {
                $variation = $product->variations->first();
                if (! $variation) {
                    continue;
                }

                $query = CartItem::where('product_id', $product->id)
                    ->where(function ($bundleQuery) use ($bundle): void {
                        $bundleQuery->whereNull('bundle_id')
                            ->orWhere('bundle_id', $bundle->id);
                    });

                if (auth()->check()) {
                    $query->where('user_id', auth()->id());
                } else {
                    $query->whereNull('user_id')->where('session_id', session()->getId());
                }

                $cartItem = $query->first();

                if ($cartItem) {
                    $cartItem->bundle_id = $bundle->id;
                    $cartItem->save();
                } else {
                    CartItem::create([
                        'user_id' => auth()->id(),
                        'session_id' => auth()->check() ? null : session()->getId(),
                        'product_id' => $product->id,
                        'product_variation_id' => $variation->id,
                        'bundle_id' => $bundle->id,
                        'quantity' => 1,
                    ]);
                    $addedProductIds[] = (int) $product->id;
                }
            }

            DB::commit();

            $funnelService = app(FunnelAnalyticsService::class);
            $userId = auth()->id() ? (int) auth()->id() : null;
            foreach ($addedProductIds as $addedProductId) {
                $funnelService->record('add_to_cart', productId: $addedProductId, userId: $userId);
            }

            if ($request->boolean('buy_now')) {
                return redirect()->route('cart.index');
            }

            return redirect()->back()->with('success', "Paket {$bundle->name} berhasil ditambahkan ke keranjang dengan potongan diskon {$bundle->discount_percentage}%!");
        } catch (\Throwable $th) {
            DB::rollBack();

            Log::error('Gagal menambahkan paket bundle ke keranjang.', [
                'bundle_id' => $bundle->id,
                'user_id' => auth()->id(),
                'error' => $th->getMessage(),
            ]);

            return redirect()->back()->with('error', 'Gagal menambahkan paket ke keranjang.');
        }
    }

    public function updateQuantity(Request $request, CartItem $cartItem): RedirectResponse
    {
        if (auth()->check()) {
            if ($cartItem->user_id !== auth()->id()) {
                abort(403);
            }
        } else {
            if ($cartItem->user_id !== null || $cartItem->session_id !== session()->getId()) {
                abort(403);
            }
        }

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:1'],
        ]);

        $cartItem->update(['quantity' => $validated['quantity']]);

        return redirect()->back();
    }

    public function remove(CartItem $cartItem): RedirectResponse
    {
        if (auth()->check()) {
            if ($cartItem->user_id !== auth()->id()) {
                abort(403);
            }
        } else {
            if ($cartItem->user_id !== null || $cartItem->session_id !== session()->getId()) {
                abort(403);
            }
        }

        try {
            $cartItem->delete();

            return redirect()->back()->with('success', 'Produk berhasil dihapus dari keranjang.');
        } catch (\Throwable $th) {
            Log::error('Gagal menghapus produk dari keranjang.', [
                'cart_item_id' => $cartItem->id,
                'user_id' => auth()->id(),
                'error' => $th->getMessage(),
            ]);

            return redirect()->back()->with('error', 'Gagal menghapus produk dari keranjang.');
        }
    }
}
