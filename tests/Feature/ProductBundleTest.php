<?php

use App\Models\CartItem;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\DokuService;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->category = Category::factory()->create(['is_active' => true]);

    $this->product1 = Product::factory()->create([
        'category_id' => $this->category->id,
        'is_active' => true,
        'title' => 'Starter Kit Modern',
    ]);
    $this->variation1 = ProductVariation::factory()->create([
        'product_id' => $this->product1->id,
        'price' => 100000,
    ]);

    $this->product2 = Product::factory()->create([
        'category_id' => $this->category->id,
        'is_active' => true,
        'title' => 'UI Kit Dashboard',
    ]);
    $this->variation2 = ProductVariation::factory()->create([
        'product_id' => $this->product2->id,
        'price' => 200000,
    ]);
});

test('active bundle is displayed on product show page with correct pricing', function () {
    $bundle = ProductBundle::factory()->create([
        'name' => 'Paket Kombo Developer',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$this->product1->id, $this->product2->id]);

    $response = $this->get(route('products.show', $this->product1->slug));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('Products/Show')
        ->has('bundles', 1)
        ->where('bundles.0.id', $bundle->id)
        ->where('bundles.0.discount_percentage', 20)
        ->where('bundles.0.regular_price', 300000)
        ->where('bundles.0.discounted_price', 240000)
        ->where('bundles.0.savings_amount', 60000)
    );
});

test('inactive bundle or bundle with inactive product is not shown on product page', function () {
    $inactiveBundle = ProductBundle::factory()->create([
        'is_active' => false,
    ]);
    $inactiveBundle->products()->attach([$this->product1->id, $this->product2->id]);

    $response = $this->get(route('products.show', $this->product1->slug));
    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('Products/Show')
        ->has('bundles', 0)
    );

    // If bundle is active but one product is inactive
    $bundle2 = ProductBundle::factory()->create(['is_active' => true]);
    $inactiveProduct = Product::factory()->create(['is_active' => false]);
    $bundle2->products()->attach([$this->product1->id, $inactiveProduct->id]);

    $response2 = $this->get(route('products.show', $this->product1->slug));
    $response2->assertInertia(fn (Assert $page) => $page
        ->component('Products/Show')
        ->has('bundles', 0)
    );
});

test('guest or user can add product bundle to cart in one click', function () {
    $bundle = ProductBundle::factory()->create([
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$this->product1->id, $this->product2->id]);

    $response = $this->post(route('cart.bundle'), [
        'bundle_id' => $bundle->id,
    ]);

    $response->assertSessionHas('success');
    $this->assertDatabaseCount('cart_items', 2);
    $this->assertDatabaseHas('cart_items', [
        'product_id' => $this->product1->id,
        'bundle_id' => $bundle->id,
    ]);
    $this->assertDatabaseHas('cart_items', [
        'product_id' => $this->product2->id,
        'bundle_id' => $bundle->id,
    ]);
});

test('cannot add inactive bundle to cart', function () {
    $bundle = ProductBundle::factory()->create([
        'is_active' => false,
    ]);
    $bundle->products()->attach([$this->product1->id, $this->product2->id]);

    $response = $this->post(route('cart.bundle'), [
        'bundle_id' => $bundle->id,
    ]);

    $response->assertSessionHas('error');
    $this->assertDatabaseCount('cart_items', 0);
});

test('checkout accurately applies bundle discount percentage to subtotal and order items', function () {
    $user = User::factory()->create();
    $bundle = ProductBundle::factory()->create([
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$this->product1->id, $this->product2->id]);

    // Add bundle items to cart
    $this->actingAs($user)->post(route('cart.bundle'), ['bundle_id' => $bundle->id]);

    $mockDoku = Mockery::mock(DokuService::class);
    $mockDoku->shouldReceive('createTransaction')->once()->andReturn([
        'payment_url' => 'https://sandbox.doku.com/checkout/link/test_bundle',
        'payment_id' => 'DIGIPROD-BUNDLE-123',
    ]);
    app()->instance(DokuService::class, $mockDoku);

    // Checkout
    $response = $this->actingAs($user)->post(route('checkout.store'));

    $response->assertRedirect('https://sandbox.doku.com/checkout/link/test_bundle');

    // Normal price: 100k + 200k = 300k. 20% discount = 240k.
    $order = Order::latest()->first();
    expect($order)->not->toBeNull()
        ->and((float) $order->subtotal)->toBe((float) 240000)
        ->and((float) $order->total_amount)->toBe((float) 240000);

    // Order items should have bundle_id and discounted price
    $item1 = OrderItem::where('order_id', $order->id)->where('product_id', $this->product1->id)->first();
    $item2 = OrderItem::where('order_id', $order->id)->where('product_id', $this->product2->id)->first();

    expect($item1->bundle_id)->toBe($bundle->id)
        ->and((float) $item1->price)->toBe((float) 80000) // 100k - 20%
        ->and($item2->bundle_id)->toBe($bundle->id)
        ->and((float) $item2->price)->toBe((float) 160000); // 200k - 20%
});

test('admin can update flash sale settings and they are shared to frontend props', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'email_verified_at' => now(),
    ]);

    $futureEndsAt = now()->addDays(3)->utc()->startOfMinute();
    $futureDate = $futureEndsAt->format('Y-m-d\TH:i');

    $response = $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna Store',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_title' => '⚡ Pesta Diskon Kilat Akhir Pekan!',
        'flash_sale_discount_percentage' => 35,
        'flash_sale_ends_at' => $futureDate,
    ]);

    $response->assertSessionHas('success');

    // Visit home page and verify Inertia props
    $homeResponse = $this->get(route('home'));
    $homeResponse->assertInertia(fn (Assert $page) => $page
        ->where('site_settings.flash_sale.is_active', true)
        ->where('site_settings.flash_sale.title', '⚡ Pesta Diskon Kilat Akhir Pekan!')
        ->where('site_settings.flash_sale.discount_percentage', 35)
        ->where('site_settings.flash_sale.ends_at', $futureEndsAt->toIso8601String())
    );
});

test('adding bundle keeps existing cart variation without creating duplicate product rows', function () {
    $user = User::factory()->create();
    $secondVariation = ProductVariation::factory()->create([
        'product_id' => $this->product1->id,
        'price' => 150000,
        'is_active' => true,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $this->product1->id,
        'product_variation_id' => $secondVariation->id,
        'quantity' => 1,
    ]);

    $bundle = ProductBundle::create([
        'name' => 'Paket Hemat Dual',
        'slug' => 'paket-hemat-dual',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$this->product1->id, $this->product2->id]);

    $this->actingAs($user)
        ->post(route('cart.bundle'), ['bundle_id' => $bundle->id])
        ->assertSessionHas('success');

    $product1Rows = CartItem::where('user_id', $user->id)
        ->where('product_id', $this->product1->id)
        ->get();

    expect($product1Rows)->toHaveCount(1)
        ->and($product1Rows->first()->product_variation_id)->toBe($secondVariation->id)
        ->and($product1Rows->first()->bundle_id)->toBe($bundle->id);

    $this->actingAs($user)
        ->get(route('cart.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('cartItems', 2)
            ->where('cartItems.0.effective_price', 120000)
            ->where('cartItems.0.bundle_discount_percentage', 20)
            ->where('cartItems.1.effective_price', 160000)
            ->where('cartItems.1.bundle_discount_percentage', 20)
        );
});

test('adding bundle fails when a bundle product has no active variation', function () {
    $user = User::factory()->create();
    $product3 = Product::factory()->create([
        'category_id' => $this->category->id,
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $product3->id,
        'price' => 90000,
        'is_active' => false,
    ]);

    $bundle = ProductBundle::create([
        'name' => 'Paket Variasi Nonaktif',
        'slug' => 'paket-variasi-nonaktif',
        'discount_percentage' => 15,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$this->product1->id, $product3->id]);

    $this->actingAs($user)
        ->post(route('cart.bundle'), ['bundle_id' => $bundle->id])
        ->assertSessionHas('error');

    expect(CartItem::where('user_id', $user->id)->count())->toBe(0);
});

test('removing an item from a bundle restores normal pricing in cart and checkout', function () {
    $user = User::factory()->create();
    $bundle = ProductBundle::create([
        'name' => 'Paket Penuh',
        'slug' => 'paket-penuh',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$this->product1->id, $this->product2->id]);

    $this->actingAs($user)
        ->post(route('cart.bundle'), ['bundle_id' => $bundle->id])
        ->assertSessionHas('success');

    $item1 = CartItem::where('user_id', $user->id)
        ->where('product_id', $this->product1->id)
        ->firstOrFail();

    $this->actingAs($user)
        ->delete(route('cart.remove', $item1))
        ->assertRedirect();

    $this->actingAs($user)
        ->get(route('cart.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('cartItems', 1)
            ->where('cartItems.0.effective_price', 200000)
            ->where('cartItems.0.bundle_discount_percentage', 0)
        );

    $mockDoku = Mockery::mock(DokuService::class);
    $mockDoku->shouldReceive('createTransaction')
        ->once()
        ->andReturn([
            'payment_url' => 'https://checkout.doku.com/pay/test-unbundled',
            'payment_id' => 'DOKU-UNBUNDLED-1',
        ]);
    $this->app->instance(DokuService::class, $mockDoku);

    $this->actingAs($user)
        ->post(route('checkout.store'), [
            'customer_phone' => '081234567890',
        ])
        ->assertRedirect('https://checkout.doku.com/pay/test-unbundled');

    $order = Order::latest()->first();
    $orderItem = OrderItem::where('order_id', $order->id)->first();

    expect((float) $order->subtotal)->toBe((float) 200000)
        ->and((float) $order->total_amount)->toBe((float) 200000)
        ->and($orderItem->bundle_id)->toBeNull();
});

test('flash sale banner is inactive when ends_at is empty or expired', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'email_verified_at' => now(),
    ]);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna Store',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_title' => 'Promo Tanpa Tanggal',
        'flash_sale_discount_percentage' => 25,
        'flash_sale_ends_at' => '',
    ])->assertSessionHas('success');

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
        ->where('site_settings.flash_sale.is_active', false)
    );

    $expiredDate = now()->subMinute()->format('Y-m-d\TH:i');
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna Store',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_title' => 'Promo Kedaluwarsa',
        'flash_sale_discount_percentage' => 25,
        'flash_sale_ends_at' => $expiredDate,
    ])->assertSessionHas('success');

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
        ->where('site_settings.flash_sale.is_active', false)
    );
});
