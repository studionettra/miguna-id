<?php

namespace App\Jobs;

use App\Mail\WishlistPriceDropMail;
use App\Models\Product;
use App\Models\Wishlist;
use App\Services\WhatsAppService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class SendWishlistPriceDropNotificationJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $productId,
        public float $currentPrice,
        public ?float $previousPrice = null,
    ) {}

    public function handle(WhatsAppService $whatsAppService): void
    {
        $product = Product::whereKey($this->productId)->where('is_active', true)->first();
        if (! $product) {
            return;
        }

        $cooldown = now()->subDays(7);

        $wishlists = Wishlist::query()
            ->with('user:id,name,email,phone')
            ->where('product_id', $product->id)
            ->where(function ($q) use ($cooldown): void {
                $q->whereNull('price_drop_notified_at')
                    ->orWhere('price_drop_notified_at', '<=', $cooldown);
            })
            ->get();

        foreach ($wishlists as $wishlist) {
            $user = $wishlist->user;
            if (! $user) {
                continue;
            }

            if (filled($user->email)) {
                Mail::to($user->email)->queue(new WishlistPriceDropMail($user, $product, $this->currentPrice, $this->previousPrice));
            }

            if ($whatsAppService->isEnabled() && filled($user->phone)) {
                $formattedPrice = number_format($this->currentPrice, 0, ',', '.');
                $whatsAppService->sendMessage(
                    (string) $user->phone,
                    "Halo {$user->name}, produk {$product->title} di Wishlist Anda sedang ada harga spesial Rp{$formattedPrice}. Lihat di: ".route('products.show', $product->slug)
                );
            }

            $wishlist->update(['price_drop_notified_at' => now()]);
        }
    }
}
