<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Services\CartPricingService;
use App\Support\TitlebarHelper;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class CartController extends Controller
{
    public function index(CartPricingService $cartPricingService)
    {
        $query = CartItem::with(['product.category', 'productVariation', 'bundle.products']);

        if (auth()->check()) {
            $query->where('user_id', auth()->id());
        } else {
            $query->whereNull('user_id')->where('session_id', session()->getId());
        }

        $cartItems = $query->get();
        $cartPricingService->evaluateCart($cartItems);

        return Inertia::render('Cart/Index', ['cartItems' => $cartItems])
            ->withViewData(['meta' => [
                'title' => TitlebarHelper::format('Keranjang Belanja'),
                'robots' => 'noindex, nofollow',
            ]]);
    }

    public function add(Request $request)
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
                'session_id' => session()->getId(),
                'product_id' => $request->product_id,
                'product_variation_id' => $request->product_variation_id,
                'quantity' => 1,
            ]);
            DB::commit();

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

    public function addBundle(Request $request)
    {
        $request->validate([
            'bundle_id' => 'required|exists:product_bundles,id',
        ]);

        $bundle = ProductBundle::with(['products.variations' => function ($vq): void {
            $vq->where('is_active', true)->orderBy('price')->orderBy('id');
        }])->findOrFail($request->bundle_id);

        if (! $bundle->isAvailable()) {
            return redirect()->back()->with('error', 'Paket bundle tidak tersedia saat ini.');
        }

        $hasMissingVariation = $bundle->products->contains(fn ($product): bool => $product->variations->isEmpty());
        if ($hasMissingVariation) {
            return redirect()->back()->with('error', 'Salah satu produk dalam paket bundle belum memiliki variasi aktif.');
        }

        DB::beginTransaction();
        try {
            foreach ($bundle->products as $product) {
                $variation = $product->variations->first();
                if (! $variation) {
                    continue;
                }

                $query = CartItem::where('product_id', $product->id);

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
                        'session_id' => session()->getId(),
                        'product_id' => $product->id,
                        'product_variation_id' => $variation->id,
                        'bundle_id' => $bundle->id,
                        'quantity' => 1,
                    ]);
                }
            }

            DB::commit();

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

    public function updateQuantity(Request $request, CartItem $cartItem)
    {
        if (auth()->check()) {
            if ($cartItem->user_id !== auth()->id()) {
                abort(403);
            }
        } else {
            if ($cartItem->session_id !== session()->getId()) {
                abort(403);
            }
        }

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:1'],
        ]);

        $cartItem->update(['quantity' => $validated['quantity']]);

        return redirect()->back();
    }

    public function remove(CartItem $cartItem)
    {
        if (auth()->check()) {
            if ($cartItem->user_id !== auth()->id()) {
                abort(403);
            }
        } else {
            if ($cartItem->session_id !== session()->getId()) {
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
