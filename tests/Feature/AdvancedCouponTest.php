<?php

use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;

test('admin can create and update coupon with advanced rules and targets', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $catA = Category::factory()->create();
    $catB = Category::factory()->create();
    $prodA = Product::factory()->create(['category_id' => $catA->id]);

    $this->actingAs($admin)->post(route('admin.coupons.store'), [
        'code' => 'VIPONLY',
        'discount_type' => 'fixed',
        'discount_amount' => 25000,
        'min_purchase' => 100000,
        'max_uses_per_user' => 1,
        'is_active' => true,
        'applies_to' => 'products',
        'product_ids' => [$prodA->id],
    ])->assertRedirect(route('admin.coupons.index'));

    $coupon = Coupon::where('code', 'VIPONLY')->firstOrFail();
    expect($coupon->min_purchase)->toBe(100000.0)
        ->and($coupon->max_uses_per_user)->toBe(1)
        ->and($coupon->applies_to)->toBe('products')
        ->and($coupon->products->pluck('id')->all())->toBe([$prodA->id]);

    $this->actingAs($admin)->put(route('admin.coupons.update', $coupon), [
        'code' => 'VIPONLY',
        'discount_type' => 'percentage',
        'discount_amount' => 15,
        'min_purchase' => 50000,
        'max_uses_per_user' => 2,
        'is_active' => true,
        'applies_to' => 'categories',
        'category_ids' => [$catB->id],
    ])->assertRedirect(route('admin.coupons.index'));

    $coupon->refresh();
    expect($coupon->applies_to)->toBe('categories')
        ->and($coupon->products)->toHaveCount(0)
        ->and($coupon->categories->pluck('id')->all())->toBe([$catB->id]);
});

test('coupon enforces minimum purchase requirement', function () {
    $user = User::factory()->create();
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 80000,
        'is_active' => true,
    ]);

    Coupon::factory()->create([
        'code' => 'MIN100K',
        'discount_type' => 'fixed',
        'discount_amount' => 20000,
        'min_purchase' => 100000,
        'is_active' => true,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'MIN100K',
            'subtotal' => 80000,
        ])
        ->assertStatus(422)
        ->assertJson(['valid' => false]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'MIN100K',
            'subtotal' => 160000,
        ])
        ->assertOk()
        ->assertJson([
            'valid' => true,
            'discount' => 20000,
        ]);
});

test('coupon enforces max uses per user for logged in members', function () {
    $member = User::factory()->create(['email' => 'member@example.com']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'is_active' => true,
    ]);

    $coupon = Coupon::factory()->create([
        'code' => 'ONCEONLY',
        'discount_type' => 'fixed',
        'discount_amount' => 50000,
        'max_uses_per_user' => 1,
        'is_active' => true,
    ]);

    // Member first checkout succeeds
    CartItem::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($member)->post(route('checkout.store'), [
        'coupon_code' => 'ONCEONLY',
    ])->assertRedirect();

    expect(CouponUsage::where('coupon_id', $coupon->id)->where('user_id', $member->id)->count())->toBe(1);

    // Member second attempt fails
    CartItem::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($member)->post(route('checkout.store'), [
        'coupon_code' => 'ONCEONLY',
    ])->assertSessionHas('error');
});

test('coupon enforces max uses per user for guest emails case insensitively', function () {
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'is_active' => true,
    ]);

    $coupon = Coupon::factory()->create([
        'code' => 'GUESTONCE',
        'discount_type' => 'fixed',
        'discount_amount' => 50000,
        'max_uses_per_user' => 1,
        'is_active' => true,
    ]);

    $addResponse1 = $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);
    $addResponse1->assertRedirect();

    $sessionCookie1 = $addResponse1->getCookie(config('session.cookie'), false)?->getValue();

    $this->withUnencryptedCookie(config('session.cookie'), (string) $sessionCookie1)
        ->post(route('checkout.store'), [
            'customer_name' => 'Tamu Satu',
            'customer_email' => 'tamu@example.com',
            'customer_phone' => '08123456789',
            'coupon_code' => 'GUESTONCE',
        ])
        ->assertRedirect();

    expect(Order::where('customer_email', 'tamu@example.com')->exists())->toBeTrue()
        ->and(CouponUsage::where('coupon_id', $coupon->id)->where('customer_email', 'tamu@example.com')->count())->toBe(1);

    $addResponse2 = $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);
    $addResponse2->assertRedirect();

    $sessionCookie2 = $addResponse2->getCookie(config('session.cookie'), false)?->getValue();

    $this->withUnencryptedCookie(config('session.cookie'), (string) $sessionCookie2)
        ->post(route('checkout.store'), [
            'customer_name' => 'Tamu Satu Lagi',
            'customer_email' => 'TAMU@example.com',
            'customer_phone' => '08123456789',
            'coupon_code' => 'GUESTONCE',
        ])
        ->assertSessionHas('error');
});

test('scoped coupon rejects mixed cart and accepts eligible cart per option B', function () {
    $user = User::factory()->create();
    $catAllowed = Category::factory()->create();
    $catOther = Category::factory()->create();

    $prodAllowed = Product::factory()->create(['category_id' => $catAllowed->id, 'is_active' => true]);
    $varAllowed = ProductVariation::factory()->create(['product_id' => $prodAllowed->id, 'price' => 100000, 'is_active' => true]);

    $prodOther = Product::factory()->create(['category_id' => $catOther->id, 'is_active' => true]);
    $varOther = ProductVariation::factory()->create(['product_id' => $prodOther->id, 'price' => 100000, 'is_active' => true]);

    $catCoupon = Coupon::factory()->create([
        'code' => 'CATONLY',
        'discount_type' => 'fixed',
        'discount_amount' => 25000,
        'applies_to' => 'categories',
        'is_active' => true,
    ]);
    $catCoupon->categories()->attach($catAllowed->id);

    $prodCoupon = Coupon::factory()->create([
        'code' => 'PRODONLY',
        'discount_type' => 'fixed',
        'discount_amount' => 30000,
        'applies_to' => 'products',
        'is_active' => true,
    ]);
    $prodCoupon->products()->attach($prodAllowed->id);

    // Cart with ONLY allowed item passes both scoped coupons
    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $prodAllowed->id,
        'product_variation_id' => $varAllowed->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'CATONLY',
            'subtotal' => 100000,
        ])
        ->assertOk()
        ->assertJson(['valid' => true, 'discount' => 25000]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'PRODONLY',
            'subtotal' => 100000,
        ])
        ->assertOk()
        ->assertJson(['valid' => true, 'discount' => 30000]);

    // Adding non-eligible product rejects both coupons completely (Option B)
    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $prodOther->id,
        'product_variation_id' => $varOther->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'CATONLY',
            'subtotal' => 200000,
        ])
        ->assertStatus(422)
        ->assertJson(['valid' => false]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'PRODONLY',
            'subtotal' => 200000,
        ])
        ->assertStatus(422)
        ->assertJson(['valid' => false]);

    $this->actingAs($user)->post(route('checkout.store'), [
        'coupon_code' => 'PRODONLY',
    ])->assertSessionHas('error');
});

test('coupon validation and checkout accept lowercase and padded codes', function () {
    $user = User::factory()->create();
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $coupon = Coupon::create([
        'code' => 'PROMO100',
        'discount_type' => 'percentage',
        'discount_amount' => 100,
        'is_active' => true,
        'applies_to' => 'all',
    ]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => ' promo100 ',
            'subtotal' => 100000,
        ])
        ->assertOk()
        ->assertJson([
            'valid' => true,
            'discount' => 100000,
        ]);

    $this->actingAs($user)
        ->post(route('checkout.store'), [
            'coupon_code' => ' promo100 ',
            'customer_phone' => '081234567890',
        ])
        ->assertRedirect();

    $order = Order::where('user_id', $user->id)->first();
    expect($order)->not->toBeNull()
        ->and($order->coupon_code)->toBe($coupon->code)
        ->and((float) $order->discount_amount)->toBe((float) 100000)
        ->and((float) $order->total_amount)->toBe((float) 0)
        ->and($order->status)->toBe('paid');
});
