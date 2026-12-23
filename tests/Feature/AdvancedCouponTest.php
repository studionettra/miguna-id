<?php

use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CouponService;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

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

    $product2 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation2 = ProductVariation::factory()->create([
        'product_id' => $product2->id,
        'price' => 80000,
        'is_active' => true,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product2->id,
        'product_variation_id' => $variation2->id,
        'quantity' => 1,
    ]);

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

test('admin can create and update fixed price coupon with require login and rejects zero amount', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.coupons.store'), [
        'code' => 'ZEROFIXED',
        'discount_type' => 'fixed_price',
        'discount_amount' => 0,
        'is_active' => true,
        'require_login' => true,
        'applies_to' => 'all',
    ])->assertSessionHasErrors(['discount_amount']);

    $this->actingAs($admin)->post(route('admin.coupons.store'), [
        'code' => 'UTAH1RP',
        'discount_type' => 'fixed_price',
        'discount_amount' => 1,
        'max_uses' => 100,
        'max_uses_per_user' => 1,
        'is_active' => true,
        'require_login' => true,
        'applies_to' => 'all',
    ])->assertRedirect(route('admin.coupons.index'));

    $coupon = Coupon::where('code', 'UTAH1RP')->firstOrFail();
    expect($coupon->discount_type)->toBe('fixed_price')
        ->and($coupon->discount_amount)->toBe(1.0)
        ->and($coupon->require_login)->toBeTrue();

    $this->actingAs($admin)->put(route('admin.coupons.update', $coupon), [
        'code' => 'UTAH1RP',
        'discount_type' => 'fixed_price',
        'discount_amount' => 100,
        'is_active' => true,
        'require_login' => false,
        'applies_to' => 'all',
    ])->assertRedirect(route('admin.coupons.index'));

    $coupon->refresh();
    expect($coupon->discount_amount)->toBe(100.0)
        ->and($coupon->require_login)->toBeFalse();
});

test('fixed price coupon charges per paid item via doku qris without line items', function () {
    config([
        'services.doku.client_id' => 'BRN-TEST',
        'services.doku.secret_key' => 'SK-TEST',
        'services.doku.is_production' => false,
    ]);

    Http::preventStrayRequests();
    Http::fake([
        'https://api-sandbox.doku.com/checkout/v1/payment' => Http::response([
            'response' => [
                'payment' => [
                    'url' => 'https://sandbox.doku.com/checkout/link/utah1rp',
                    'token_id' => 'TOK-UTAH1RP',
                ],
            ],
        ]),
    ]);

    $user = User::factory()->create(['email_verified_at' => now()]);
    $category = Category::factory()->create(['is_active' => true]);

    foreach ([100000, 120000, 80000] as $price) {
        $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
        $variation = ProductVariation::factory()->create([
            'product_id' => $product->id,
            'price' => $price,
            'is_active' => true,
        ]);

        CartItem::create([
            'user_id' => $user->id,
            'product_id' => $product->id,
            'product_variation_id' => $variation->id,
            'quantity' => 1,
        ]);
    }

    Coupon::factory()->create([
        'code' => 'ANNIV1',
        'discount_type' => 'fixed_price',
        'discount_amount' => 1,
        'require_login' => true,
        'max_uses_per_user' => 1,
        'is_active' => true,
    ]);

    // Server ignores tampered subtotal of 500000 and evaluates real 300000 cart.
    $this->actingAs($user)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'ANNIV1',
            'subtotal' => 500000,
        ])
        ->assertOk()
        ->assertJson([
            'valid' => true,
            'discount' => 299997,
        ]);

    $this->actingAs($user)
        ->post(route('checkout.store'), [
            'coupon_code' => 'ANNIV1',
            'customer_phone' => '081234567890',
        ])
        ->assertRedirect('https://sandbox.doku.com/checkout/link/utah1rp');

    $order = Order::where('user_id', $user->id)->firstOrFail();
    expect((float) $order->subtotal)->toBe(300000.0)
        ->and((float) $order->discount_amount)->toBe(299997.0)
        ->and((float) $order->total_amount)->toBe(3.0)
        ->and($order->payment_method)->toBe('doku');

    Http::assertSent(function ($request): bool {
        $payload = json_decode($request->body(), true);

        return $request->url() === 'https://api-sandbox.doku.com/checkout/v1/payment'
            && ($payload['order']['amount'] ?? null) === 3
            && ! array_key_exists('line_items', $payload['order'] ?? []);
    });
});

test('fixed price coupon keeps free products free and never raises cheaper items', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $category = Category::factory()->create(['is_active' => true]);

    $freeProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $freeVar = ProductVariation::factory()->create(['product_id' => $freeProduct->id, 'price' => 0, 'is_active' => true]);

    $paidProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $paidVar = ProductVariation::factory()->create(['product_id' => $paidProduct->id, 'price' => 100000, 'is_active' => true]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $freeProduct->id,
        'product_variation_id' => $freeVar->id,
        'quantity' => 1,
    ]);
    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $paidProduct->id,
        'product_variation_id' => $paidVar->id,
        'quantity' => 1,
    ]);

    Coupon::factory()->create([
        'code' => 'MIXED1',
        'discount_type' => 'fixed_price',
        'discount_amount' => 1,
        'is_active' => true,
    ]);

    $this->actingAs($user)
        ->postJson(route('coupon.validate'), ['coupon_code' => 'MIXED1'])
        ->assertOk()
        ->assertJson([
            'valid' => true,
            'discount' => 99999,
        ]);

    // Item cheaper than target price must not increase in price.
    $cheapUser = User::factory()->create(['email_verified_at' => now()]);
    $cheapProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $cheapVar = ProductVariation::factory()->create(['product_id' => $cheapProduct->id, 'price' => 500, 'is_active' => true]);

    CartItem::create([
        'user_id' => $cheapUser->id,
        'product_id' => $cheapProduct->id,
        'product_variation_id' => $cheapVar->id,
        'quantity' => 1,
    ]);

    Coupon::factory()->create([
        'code' => 'FLAT1000',
        'discount_type' => 'fixed_price',
        'discount_amount' => 1000,
        'is_active' => true,
    ]);

    $this->actingAs($cheapUser)
        ->postJson(route('coupon.validate'), ['coupon_code' => 'FLAT1000'])
        ->assertOk()
        ->assertJson([
            'valid' => true,
            'discount' => 0,
        ]);
});

test('coupon enforces max uses per user across normalized phone numbers and gmail aliases', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'is_active' => true,
    ]);

    $coupon = Coupon::factory()->create([
        'code' => 'LIMITID',
        'discount_type' => 'fixed',
        'discount_amount' => 50000,
        'max_uses_per_user' => 1,
        'is_active' => true,
    ]);

    $add1 = $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    $cookie1 = (string) $add1->getCookie(config('session.cookie'), false)?->getValue();

    $this->withUnencryptedCookie(config('session.cookie'), $cookie1)
        ->post(route('checkout.store'), [
            'customer_name' => 'Budi Santoso',
            'customer_email' => 'budi.santoso@gmail.com',
            'customer_phone' => '0812-3456-7890',
            'coupon_code' => 'LIMITID',
        ])
        ->assertRedirect();

    expect(CouponUsage::where('coupon_id', $coupon->id)->firstOrFail())
        ->customer_email->toBe('budisantoso@gmail.com')
        ->customer_phone->toBe('6281234567890');

    // Different email, same phone in +62 format must be rejected.
    $add2 = $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    $cookie2 = (string) $add2->getCookie(config('session.cookie'), false)?->getValue();

    $this->withUnencryptedCookie(config('session.cookie'), $cookie2)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'LIMITID',
            'customer_email' => 'oranglain@yahoo.com',
            'customer_phone' => '+62 812 3456 7890',
        ])
        ->assertStatus(422)
        ->assertJson(['valid' => false]);

    $this->withUnencryptedCookie(config('session.cookie'), $cookie2)
        ->post(route('checkout.store'), [
            'customer_name' => 'Orang Lain',
            'customer_email' => 'oranglain@yahoo.com',
            'customer_phone' => '+62 812 3456 7890',
            'coupon_code' => 'LIMITID',
        ])
        ->assertSessionHas('error');

    // Different phone, Gmail dot/plus alias must also be rejected.
    $this->withUnencryptedCookie(config('session.cookie'), $cookie2)
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'LIMITID',
            'customer_email' => 'BudiSantoso+promo1@gmail.com',
            'customer_phone' => '089911112222',
        ])
        ->assertStatus(422)
        ->assertJson(['valid' => false]);

    $this->withUnencryptedCookie(config('session.cookie'), $cookie2)
        ->post(route('checkout.store'), [
            'customer_name' => 'Budi Alias',
            'customer_email' => 'BudiSantoso+promo1@gmail.com',
            'customer_phone' => '089911112222',
            'coupon_code' => 'LIMITID',
        ])
        ->assertSessionHas('error');

    // Short invalid guest phone must fail validation.
    $this->withUnencryptedCookie(config('session.cookie'), $cookie2)
        ->post(route('checkout.store'), [
            'customer_name' => 'Short Phone',
            'customer_email' => 'unikbaru@example.com',
            'customer_phone' => '123',
        ])
        ->assertSessionHasErrors(['customer_phone']);
});

test('coupon with require login enforces authenticated and verified email', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'is_active' => true,
    ]);

    $coupon = Coupon::factory()->create([
        'code' => 'VERIFIEDONLY',
        'discount_type' => 'fixed_price',
        'discount_amount' => 1,
        'require_login' => true,
        'is_active' => true,
    ]);

    // 1. Guest is rejected with requires_login flag.
    $addGuest = $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    $guestCookie = (string) $addGuest->getCookie(config('session.cookie'), false)?->getValue();

    $this->withUnencryptedCookie(config('session.cookie'), $guestCookie)
        ->postJson(route('coupon.validate'), ['coupon_code' => 'VERIFIEDONLY'])
        ->assertStatus(422)
        ->assertJson([
            'valid' => false,
            'requires_login' => true,
            'requires_email_verification' => false,
        ]);

    $this->withUnencryptedCookie(config('session.cookie'), $guestCookie)
        ->post(route('checkout.store'), [
            'customer_name' => 'Tamu',
            'customer_email' => 'tamu-verified@example.com',
            'customer_phone' => '081234567890',
            'coupon_code' => 'VERIFIEDONLY',
        ])
        ->assertSessionHas('error');

    // 2. Logged in but unverified member is rejected with requires_email_verification flag.
    $unverifiedUser = User::factory()->unverified()->create();
    CartItem::create([
        'user_id' => $unverifiedUser->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($unverifiedUser)
        ->postJson(route('coupon.validate'), ['coupon_code' => 'VERIFIEDONLY'])
        ->assertStatus(422)
        ->assertJson([
            'valid' => false,
            'requires_login' => false,
            'requires_email_verification' => true,
        ]);

    $this->actingAs($unverifiedUser)
        ->post(route('checkout.store'), ['coupon_code' => 'VERIFIEDONLY'])
        ->assertSessionHas('error');

    $dummyOrder = Order::factory()->create(['user_id' => $unverifiedUser->id]);
    expect(app(CouponService::class)->recordUsage($coupon, $unverifiedUser->id, $dummyOrder->id, $unverifiedUser->email))
        ->toBeFalse();

    // 3. Verified member passes validation.
    $unverifiedUser->forceFill(['email_verified_at' => now()])->save();

    $this->actingAs($unverifiedUser)
        ->postJson(route('coupon.validate'), ['coupon_code' => 'VERIFIEDONLY'])
        ->assertOk()
        ->assertJson([
            'valid' => true,
            'discount' => 49999,
        ]);
});

test('admin settings displays fixed price label for flash sale coupon status', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    Coupon::factory()->create([
        'code' => 'FLASH1RP',
        'discount_type' => 'fixed_price',
        'discount_amount' => 1,
        'is_active' => true,
        'max_uses' => 50,
    ]);

    SiteSetting::set('flash_sale_coupon_code', 'FLASH1RP');

    $this->actingAs($admin)
        ->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.flash_sale_coupon_status.discount_label', 'Harga Seragam Rp1/item')
        );
});
