<?php

use App\Mail\PaymentSuccessMail;
use App\Models\Article;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CouponService;
use App\Services\EntitlementService;
use Illuminate\Support\Facades\Mail;

test('cart quantity can be updated by owner and blocked for other users', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $cartItem = CartItem::create([
        'user_id' => $owner->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 2,
    ]);

    $this->actingAs($other)
        ->patch(route('cart.update', $cartItem), ['quantity' => 5])
        ->assertForbidden();

    $this->actingAs($owner)
        ->patch(route('cart.update', $cartItem), ['quantity' => 1])
        ->assertRedirect();

    expect($cartItem->fresh()->quantity)->toBe(1);
});

test('admin can update general settings and checkout status renders without midtransUiMode', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
    ])->assertRedirect();

    expect(SiteSetting::get('site_name'))->toBe('Miguna');

    $order = Order::factory()->create([
        'user_id' => $admin->id,
        'status' => 'paid',
    ]);

    $this->actingAs($admin)
        ->get(route('checkout.status', ['order' => $order->id]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('order.id', $order->id)
            ->missing('midtransUiMode')
        );
});

test('guest cannot access checkout status or invoice when order access_token is null', function () {
    $order = Order::factory()->create([
        'user_id' => null,
        'session_id' => 'different-session-id',
        'access_token' => null,
        'status' => 'paid',
    ]);

    $this->get(route('checkout.status', ['order' => $order->id]))->assertForbidden();
    $this->get(route('checkout.invoice', ['order' => $order->id]))->assertForbidden();
});

test('mergeGuestOrders does not merge another users guest order via phone number', function () {
    $guestOrder = Order::factory()->create([
        'user_id' => null,
        'customer_email' => 'victim@example.com',
        'customer_phone' => '081234567890',
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $attacker = User::factory()->create([
        'email' => 'attacker@example.com',
        'phone' => '081234567890',
    ]);

    $merged = app(EntitlementService::class)->mergeGuestOrders($attacker);

    expect($merged)->toBe(0);
    expect($guestOrder->fresh()->user_id)->toBeNull();
});

test('member order show and updates index include matching entitlement_id', function () {
    $user = User::factory()->create();
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $order = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
    ]);

    ProductUpdate::factory()->create([
        'product_id' => $product->id,
        'published_at' => now()->subMinute(),
    ]);

    $this->actingAs($user)
        ->get(route('member.orders.show', $order->id))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('order.items.0.entitlement_id', $entitlement->id)
        );

    $this->actingAs($user)
        ->get(route('member.updates.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('updates.data.0.entitlement_id', $entitlement->id)
        );
});

test('admin article store handles omitted is_published and update keeps slug when title is unchanged', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.articles.store'), [
        'title' => 'Panduan Laravel',
        'content' => '<p>Konten artikel</p>',
    ])->assertRedirect(route('admin.articles.index'));

    $article = Article::where('title', 'Panduan Laravel')->firstOrFail();
    expect($article->is_published)->toBeFalse();

    $originalSlug = $article->slug;

    $this->actingAs($admin)->put(route('admin.articles.update', $article), [
        'title' => 'Panduan Laravel',
        'content' => '<p>Konten diperbarui</p>',
        'is_published' => true,
    ])->assertRedirect(route('admin.articles.index'));

    expect($article->fresh()->slug)->toBe($originalSlug);
});

test('admin cannot delete a product that already has orders', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    $order = Order::factory()->create();

    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    $this->actingAs($admin)
        ->delete(route('admin.products.destroy', $product))
        ->assertRedirect(route('admin.products.index'))
        ->assertSessionHas('error');

    $this->assertDatabaseHas('products', ['id' => $product->id]);
});

test('admin coupon rejects percentage over 100 and releases usage on failed order', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.coupons.store'), [
        'code' => 'OVER100',
        'discount_type' => 'percentage',
        'discount_amount' => 150,
    ])->assertSessionHasErrors('discount_amount');

    $coupon = Coupon::factory()->create([
        'discount_type' => 'percentage',
        'discount_amount' => 50,
        'max_uses' => 10,
        'used_count' => 0,
    ]);

    $order = Order::factory()->create(['status' => 'pending']);
    $service = app(CouponService::class);

    expect($service->recordUsage($coupon, $order->user_id, $order->id))->toBeTrue();
    expect($coupon->fresh()->used_count)->toBe(1);

    $order->update(['status' => 'cancelled']);
    $service->releaseUsageForOrder($order);

    expect($coupon->fresh()->used_count)->toBe(0);
});

test('free checkout sends payment success mail', function () {
    Mail::fake();

    $user = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)->post(route('checkout.store'))->assertRedirect();

    Mail::assertSent(PaymentSuccessMail::class, fn ($mail) => $mail->hasTo($user->email));
});
