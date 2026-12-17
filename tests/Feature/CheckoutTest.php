<?php

use App\Models\CartItem;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\DokuService;
use App\Services\EntitlementService;
use Illuminate\Support\Facades\Queue;

it('cannot checkout when cart is empty', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/checkout');

    $response->assertRedirect();
    $this->assertDatabaseCount('orders', 0);
});

it('can checkout with items in cart', function () {
    $user = User::factory()->create();
    $product1 = Product::factory()->create();
    $product2 = Product::factory()->create();

    $var1 = ProductVariation::create(['product_id' => $product1->id, 'name' => 'V1', 'price' => 10000]);
    $var2 = ProductVariation::create(['product_id' => $product2->id, 'name' => 'V2', 'price' => 20000]);

    CartItem::create(['user_id' => $user->id, 'product_id' => $product1->id, 'product_variation_id' => $var1->id, 'quantity' => 1]);
    CartItem::create(['user_id' => $user->id, 'product_id' => $product2->id, 'product_variation_id' => $var2->id, 'quantity' => 2]);

    $mockDoku = Mockery::mock(DokuService::class);
    $mockDoku->shouldReceive('createTransaction')->once()->andReturn([
        'payment_url' => 'https://sandbox.doku.com/checkout/link/test_123',
        'payment_id' => 'DIGIPROD-1-123456',
    ]);
    app()->instance(DokuService::class, $mockDoku);

    $response = $this->actingAs($user)->post('/checkout');

    $response->assertRedirect('https://sandbox.doku.com/checkout/link/test_123');

    $this->assertDatabaseHas('orders', [
        'user_id' => $user->id,
        'total_amount' => 50000,
        'status' => 'pending',
    ]);

    $order = Order::where('user_id', $user->id)->first();

    $this->assertDatabaseHas('order_items', [
        'order_id' => $order->id,
        'product_id' => $product1->id,
        'product_variation_id' => $var1->id,
        'price' => 10000,
    ]);

    $this->assertDatabaseHas('order_items', [
        'order_id' => $order->id,
        'product_id' => $product2->id,
        'product_variation_id' => $var2->id,
        'price' => 20000,
    ]);

    $this->assertDatabaseCount('cart_items', 0);
});

it('can checkout free order directly without doku', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create();
    $var = ProductVariation::create(['product_id' => $product->id, 'name' => 'Free', 'price' => 0]);

    CartItem::create(['user_id' => $user->id, 'product_id' => $product->id, 'product_variation_id' => $var->id, 'quantity' => 1]);

    $response = $this->actingAs($user)->post('/checkout');

    $order = Order::where('user_id', $user->id)->first();
    expect($order)->not->toBeNull();
    expect($order->status)->toBe('paid');
    expect($order->payment_method)->toBe('free');
    expect($order->total_amount)->toEqual(0);

    $response->assertRedirect(route('checkout.status', ['order' => $order->id, 'token' => $order->access_token]));
    $this->assertDatabaseCount('cart_items', 0);
    $this->assertDatabaseHas('entitlements', [
        'user_id' => $user->id,
        'product_id' => $product->id,
    ]);
});

it('validates customer_phone max length for authenticated checkout', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::create(['product_id' => $product->id, 'name' => 'V1', 'price' => 10000]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $response = $this->actingAs($user)->post('/checkout', [
        'customer_phone' => str_repeat('1', 21),
    ]);

    $response->assertSessionHasErrors('customer_phone');
    $this->assertDatabaseCount('orders', 0);
});

it('normalizes guest checkout emails and merges orders when user registers', function () {
    Queue::fake();

    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'access_strategy' => 'gdrive_restricted',
    ]);

    $cartResponse = $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    $cartResponse->assertRedirect();
    $this->assertDatabaseCount('cart_items', 1);

    $sessionCookie = $cartResponse->getCookie(config('session.cookie'), false);
    $request = $sessionCookie
        ? $this->withUnencryptedCookie(config('session.cookie'), $sessionCookie->getValue())
        : $this;

    $response = $request->post(route('checkout.store'), [
        'customer_name' => 'Budi Santoso',
        'customer_email' => '  Budi.Santoso@Example.COM ',
        'customer_phone' => '08123456789',
        'google_email' => '  Budi.Drive@Gmail.COM ',
    ]);
    $response->assertSessionHasNoErrors();

    $order = Order::first();
    expect($order)->not->toBeNull()
        ->and($order->customer_email)->toBe('budi.santoso@example.com')
        ->and($order->google_email)->toBe('budi.drive@gmail.com')
        ->and($order->order_number)->toStartWith('ORD-')
        ->and($order->status)->toBe('paid');

    $response->assertRedirect(route('checkout.status', [
        'order' => $order->id,
        'token' => $order->access_token,
    ]));

    $user = User::factory()->create(['email' => 'Budi.Santoso@example.com']);
    $mergedCount = app(EntitlementService::class)->mergeGuestOrders($user);

    expect($mergedCount)->toBe(1)
        ->and($order->fresh()->user_id)->toBe($user->id);

    $this->assertDatabaseHas('entitlements', [
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
});

it('updates entitlement drive permission when repurchasing restricted drive item', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'access_strategy' => 'gdrive_restricted',
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now()->subDay(),
        'drive_permission_id' => 'perm-old',
        'drive_access_email' => 'old@gmail.com',
        'drive_granted_at' => now()->subDay(),
    ]);

    $order = Order::create([
        'order_number' => 'ORD-TEST-DRIVE-1',
        'user_id' => $user->id,
        'customer_name' => $user->name,
        'customer_email' => $user->email,
        'google_email' => 'new@gmail.com',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
        'drive_permission_id' => 'perm-new',
        'drive_access_email' => 'new@gmail.com',
        'drive_granted_at' => now(),
    ]);

    app(EntitlementService::class)->grantForOrder($order);

    $entitlement->refresh();
    expect($entitlement->drive_permission_id)->toBe('perm-new')
        ->and($entitlement->drive_access_email)->toBe('new@gmail.com');
});

it('requires google_email when checking out a gdrive_restricted product', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'access_strategy' => 'gdrive_restricted',
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)
        ->post(route('checkout.store'), [])
        ->assertSessionHasErrors('google_email');

    $this->assertDatabaseCount('orders', 0);
});
