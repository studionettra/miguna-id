<?php

use App\Mail\ReferralRewardMail;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Referral;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\DokuService;
use App\Services\OrderFulfillmentService;
use App\Services\OrderRefundService;
use App\Services\ReferralService;
use Illuminate\Support\Facades\Mail;

test('visiting storefront with ?ref=CODE captures referral cookie', function () {
    $referrer = User::factory()->create(['role' => 'member']);
    $code = app(ReferralService::class)->ensureReferralCode($referrer);

    $response = $this->get(route('products.index', ['ref' => $code]));

    $response->assertOk()
        ->assertPlainCookie(ReferralService::COOKIE_NAME, $code);
});

test('first-time buyer gets referral percentage discount, referrer receives personal reward coupon on payment, and refund revokes it', function () {
    Mail::fake();

    SiteSetting::set('referral_enabled', '1', 'referral', 'boolean');
    SiteSetting::set('referral_friend_discount_percentage', '10', 'referral');
    SiteSetting::set('referral_referrer_discount_percentage', '15', 'referral');
    SiteSetting::set('referral_min_purchase', '50000', 'referral');
    SiteSetting::set('referral_reward_expiry_days', '60', 'referral');

    $referrer = User::factory()->create([
        'role' => 'member',
        'email' => 'pengajak@example.com',
        'phone' => '08111111111',
    ]);
    $refCode = app(ReferralService::class)->ensureReferralCode($referrer);

    $friend = User::factory()->create([
        'role' => 'member',
        'email' => 'teman@example.com',
        'phone' => '08222222222',
    ]);

    $otherUser = User::factory()->create(['role' => 'member', 'email' => 'oranglain@example.com']);

    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
        'is_active' => true,
    ]);

    // Below minimum purchase should be rejected
    $this->actingAs($friend)->postJson(route('coupon.validate'), [
        'coupon_code' => $refCode,
        'subtotal' => 40000,
    ])->assertStatus(422);

    // Self-referral should be rejected
    $this->actingAs($referrer)->postJson(route('coupon.validate'), [
        'coupon_code' => $refCode,
        'subtotal' => 100000,
    ])->assertStatus(422);

    // Valid first-time friend validation returns 10% discount
    $this->actingAs($friend)->postJson(route('coupon.validate'), [
        'coupon_code' => $refCode,
        'subtotal' => 100000,
    ])->assertOk()
        ->assertJsonPath('valid', true)
        ->assertJsonPath('is_referral', true)
        ->assertJsonPath('discount', 10000);

    // Checkout with referral code
    CartItem::create([
        'user_id' => $friend->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $mockDoku = Mockery::mock(DokuService::class)->makePartial();
    $mockDoku->shouldReceive('createTransaction')->once()->andReturn([
        'payment_url' => 'https://sandbox.doku.com/checkout/ref-test',
        'payment_id' => 'DIGIPROD-REF-1',
    ]);
    app()->instance(DokuService::class, $mockDoku);

    $this->actingAs($friend)->post(route('checkout.store'), [
        'coupon_code' => $refCode,
        'customer_phone' => '08222222222',
    ])->assertRedirect('https://sandbox.doku.com/checkout/ref-test');

    $order = Order::where('user_id', $friend->id)->firstOrFail();

    expect($order->referred_by_user_id)->toBe($referrer->id)
        ->and($order->referral_code)->toBe($refCode)
        ->and($order->discount_amount)->toBe(10000.0)
        ->and($order->total_amount)->toBe(90000.0);

    $referral = Referral::where('referred_order_id', $order->id)->firstOrFail();
    expect($referral->status)->toBe('pending');

    // Marking order as paid issues personal reward coupon to referrer
    app(OrderFulfillmentService::class)->markAsPaid($order, 'QRIS');

    $referral->refresh();
    $rewardCoupon = Coupon::findOrFail($referral->reward_coupon_id);

    expect($referral->status)->toBe('rewarded')
        ->and($rewardCoupon->owner_user_id)->toBe($referrer->id)
        ->and($rewardCoupon->discount_type)->toBe('percentage')
        ->and($rewardCoupon->discount_amount)->toBe(15.0)
        ->and($rewardCoupon->min_purchase)->toBe(50000.0)
        ->and($rewardCoupon->max_uses)->toBe(1);

    Mail::assertQueued(ReferralRewardMail::class, 1);

    // Other user cannot use referrer's personal reward coupon
    $this->actingAs($otherUser)->postJson(route('coupon.validate'), [
        'coupon_code' => $rewardCoupon->code,
        'subtotal' => 100000,
    ])->assertStatus(422);

    // Referrer can use their own personal reward coupon
    $this->actingAs($referrer)->postJson(route('coupon.validate'), [
        'coupon_code' => $rewardCoupon->code,
        'subtotal' => 100000,
    ])->assertOk()
        ->assertJsonPath('valid', true)
        ->assertJsonPath('discount', 15000);

    // Friend (now a repeat buyer) can no longer use referral friend discount
    $this->actingAs($friend)->postJson(route('coupon.validate'), [
        'coupon_code' => $refCode,
        'subtotal' => 100000,
    ])->assertStatus(422);

    // Refunding friend's order revokes referral and deactivates unused reward coupon
    $admin = User::factory()->create(['role' => 'admin']);
    app(OrderRefundService::class)->refund($order, 90000.0, 'Permintaan refund', $admin->id);

    $referral->refresh();
    $rewardCoupon->refresh();

    expect($referral->status)->toBe('revoked')
        ->and($rewardCoupon->is_active)->toBeFalse();
});

test('admin can update all referral settings from admin settings page', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'referral_enabled' => true,
        'referral_friend_discount_percentage' => 12,
        'referral_referrer_discount_percentage' => 20,
        'referral_min_purchase' => 75000,
        'referral_reward_expiry_days' => 90,
        'referral_cookie_days' => 45,
    ])->assertRedirect();

    $config = app(ReferralService::class)->getConfig();

    expect($config['enabled'])->toBeTrue()
        ->and($config['friend_discount_percentage'])->toBe(12)
        ->and($config['referrer_discount_percentage'])->toBe(20)
        ->and($config['min_purchase'])->toBe(75000.0)
        ->and($config['reward_expiry_days'])->toBe(90)
        ->and($config['cookie_days'])->toBe(45);
});
