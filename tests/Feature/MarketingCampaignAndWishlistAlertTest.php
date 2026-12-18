<?php

use App\Jobs\SendWishlistPriceDropNotificationJob;
use App\Mail\CampaignBroadcastMail;
use App\Mail\WishlistPriceDropMail;
use App\Models\Category;
use App\Models\MarketingCampaign;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Models\Wishlist;
use Illuminate\Support\Facades\Mail;

test('admin can send segmented marketing campaign to wishlist owners', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $wishlister = User::factory()->create(['role' => 'member']);
    $otherMember = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    Wishlist::create([
        'user_id' => $wishlister->id,
        'product_id' => $product->id,
    ]);

    $this->actingAs($admin)->post(route('admin.campaigns.store'), [
        'title' => 'Promo Khusus Wishlist',
        'subject' => 'Diskon 25% untuk Produk Favorit Anda',
        'body' => 'Gunakan kode HEMAT25 sebelum akhir pekan.',
        'channel' => 'email',
        'segment_type' => 'wishlist_product',
        'segment_target_id' => $product->id,
    ])->assertRedirect(route('admin.campaigns.index'));

    $campaign = MarketingCampaign::firstOrFail();

    expect($campaign->status)->toBe('sent')
        ->and($campaign->recipients_count)->toBe(1)
        ->and($campaign->sent_count)->toBe(1);

    Mail::assertQueued(CampaignBroadcastMail::class, 1);
    Mail::assertQueued(CampaignBroadcastMail::class, fn (CampaignBroadcastMail $mail): bool => $mail->recipient->is($wishlister));
});

test('wishlist price drop notification job notifies wishlisters once within 7 day cooldown', function () {
    Mail::fake();

    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 70000, 'is_active' => true]);

    Wishlist::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
    ]);

    SendWishlistPriceDropNotificationJob::dispatchSync($product->id, 70000.0, 100000.0);
    Mail::assertQueued(WishlistPriceDropMail::class, 1);

    // Second run within 7 days is skipped
    SendWishlistPriceDropNotificationJob::dispatchSync($product->id, 65000.0, 70000.0);
    Mail::assertQueued(WishlistPriceDropMail::class, 1);
});
