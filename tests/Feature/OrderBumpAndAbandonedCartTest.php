<?php

use App\Mail\AbandonedCartReminderMail;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductOrderBump;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CartPricingService;
use Illuminate\Support\Facades\Mail;

test('admin can create order bump and buyer can add it in one click with special bump price that reverts if source product is removed', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);

    $mainProduct = Product::factory()->create(['category_id' => $category->id, 'title' => 'Template Kasir', 'is_active' => true]);
    $mainVar = ProductVariation::factory()->create(['product_id' => $mainProduct->id, 'price' => 100000, 'is_active' => true]);

    $bumpProduct = Product::factory()->create(['category_id' => $category->id, 'title' => 'Template Invoice', 'is_active' => true]);
    $bumpVar = ProductVariation::factory()->create(['product_id' => $bumpProduct->id, 'price' => 50000, 'is_active' => true]);

    $this->actingAs($admin)->post(route('admin.products.order-bumps.store', $mainProduct), [
        'bump_product_id' => $bumpProduct->id,
        'bump_product_variation_id' => $bumpVar->id,
        'bump_price' => 29000,
        'headline' => 'Tambah Template Invoice hanya Rp29.000',
        'description' => 'Pelengkap otomatis untuk pencatatan kasir.',
    ])->assertRedirect()->assertSessionHas('success');

    $bump = ProductOrderBump::where('source_product_id', $mainProduct->id)->firstOrFail();

    $mainCartItem = CartItem::create([
        'user_id' => $member->id,
        'product_id' => $mainProduct->id,
        'product_variation_id' => $mainVar->id,
        'quantity' => 1,
    ]);

    // Cart page surfaces the order bump
    $this->actingAs($member)->get(route('cart.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('orderBumps', 1)
            ->where('orderBumps.0.id', $bump->id)
        );

    // Buyer clicks 1-click add order bump
    $this->actingAs($member)->post(route('cart.order-bump.add', $bump))
        ->assertRedirect()
        ->assertSessionHas('success');

    $cartItems = CartItem::where('user_id', $member->id)->get();
    $evaluation = app(CartPricingService::class)->evaluateCart($cartItems);

    expect($evaluation['subtotal'])->toBe(129000.0);

    // Removing source product reverts bump item back to normal price (50000)
    $mainCartItem->delete();
    $remainingItems = CartItem::where('user_id', $member->id)->get();
    $reEval = app(CartPricingService::class)->evaluateCart($remainingItems);

    expect($reEval['subtotal'])->toBe(50000.0);
});

test('abandoned cart reminder command queues email once for stale member carts', function () {
    Mail::fake();

    SiteSetting::set('abandoned_cart_reminder_enabled', '1', 'cart', 'boolean');
    SiteSetting::set('abandoned_cart_delay_hours', '2', 'cart');

    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 75000, 'is_active' => true]);

    $cartItem = CartItem::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);
    CartItem::whereKey($cartItem->id)->update(['updated_at' => now()->subHours(3)]);

    $this->artisan('carts:send-abandoned-reminders')->assertSuccessful();

    Mail::assertQueued(AbandonedCartReminderMail::class, 1);

    // Idempotent on second run
    $this->artisan('carts:send-abandoned-reminders')->assertSuccessful();
    Mail::assertQueued(AbandonedCartReminderMail::class, 1);
});
