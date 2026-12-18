<?php

use App\Mail\ReviewReminderMail;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

test('new reviews respect reviews_require_moderation setting', function () {
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000]);

    $order = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-MOD-001',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $item = OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    SiteSetting::set('reviews_require_moderation', '1', 'reviews', 'boolean');

    $this->actingAs($member)->post(route('reviews.store'), [
        'order_item_id' => $item->id,
        'rating' => 5,
        'comment' => 'Produk sangat membantu.',
    ])->assertRedirect();

    $review = Review::where('order_item_id', $item->id)->firstOrFail();

    expect($review->is_approved)->toBeFalse();
});

test('admin can reply to and clear reply on a product review', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000]);

    $order = Order::create([
        'order_number' => 'ORD-REP-001',
        'customer_name' => 'Budi Santoso',
        'customer_email' => 'budi@example.com',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $item = OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $review = Review::create([
        'order_item_id' => $item->id,
        'product_id' => $product->id,
        'customer_name' => 'Budi Santoso',
        'rating' => 4,
        'comment' => 'Template rapi dan mudah dipakai.',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    $this->actingAs($admin)->patch(route('admin.reviews.reply', $review), [
        'admin_reply' => 'Terima kasih atas ulasannya, Pak Budi.',
    ])->assertRedirect();

    $review->refresh();

    expect($review->admin_reply)->toBe('Terima kasih atas ulasannya, Pak Budi.')
        ->and($review->replied_by)->toBe($admin->id)
        ->and($review->admin_replied_at)->not->toBeNull();

    $this->actingAs($admin)->patch(route('admin.reviews.reply', $review), [
        'admin_reply' => '',
    ])->assertRedirect();

    $review->refresh();

    expect($review->admin_reply)->toBeNull()
        ->and($review->replied_by)->toBeNull();
});

test('send review reminders command queues mail only for eligible paid orders once', function () {
    Mail::fake();

    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000]);

    $eligibleOrder = Order::create([
        'order_number' => 'ORD-REV-ELIGIBLE',
        'customer_name' => 'Siti Aminah',
        'customer_email' => 'siti@example.com',
        'access_token' => 'tok-rev-1',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now()->subDays(4),
    ]);

    OrderItem::create([
        'order_id' => $eligibleOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    // Too recent (1 day ago)
    $recentOrder = Order::create([
        'order_number' => 'ORD-REV-RECENT',
        'customer_name' => 'Andi',
        'customer_email' => 'andi@example.com',
        'access_token' => 'tok-rev-2',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now()->subDay(),
    ]);

    OrderItem::create([
        'order_id' => $recentOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $this->artisan('orders:send-review-reminders')->assertSuccessful();

    Mail::assertQueued(ReviewReminderMail::class, 1);
    Mail::assertQueued(ReviewReminderMail::class, fn (ReviewReminderMail $mail): bool => $mail->order->is($eligibleOrder));

    // Running again is idempotent
    $this->artisan('orders:send-review-reminders')->assertSuccessful();
    Mail::assertQueued(ReviewReminderMail::class, 1);
});
