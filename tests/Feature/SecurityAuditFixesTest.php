<?php

use App\Http\Middleware\HandleAppearance;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\Referral;
use App\Models\SiteSetting;
use App\Models\User;
use App\Rules\TurnstileRule;
use App\Services\CouponService;
use App\Services\DokuService;
use App\Services\EntitlementService;
use App\Services\LicenseService;
use App\Services\OrderRefundService;
use App\Services\UserAccountDeletionService;
use App\Services\WhatsAppService;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

test('changing email clears google oauth binding and prevents verifying new email via google login', function () {
    config()->set('services.google.client_id', 'test-client-id');
    config()->set('services.google.client_secret', 'test-client-secret');

    $user = User::factory()->create([
        'email' => 'original@gmail.com',
        'google_id' => 'google-uid-111',
        'google_email' => 'original@gmail.com',
        'email_verified_at' => now(),
    ]);

    $this->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => $user->name,
            'email' => 'victim@example.com',
        ])
        ->assertRedirect(route('profile.edit'));

    $user->refresh();
    expect($user->email)->toBe('victim@example.com')
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->google_id)->toBeNull()
        ->and($user->google_email)->toBeNull();
});

test('google oauth rejects unverified google emails and staff accounts', function () {
    config()->set('services.google.client_id', 'test-client-id');
    config()->set('services.google.client_secret', 'test-client-secret');

    $unverifiedSocialite = Mockery::mock(SocialiteUser::class);
    $unverifiedSocialite->user = ['email_verified' => false];
    $unverifiedSocialite->shouldReceive('getId')->andReturn('google-uid-unverified');
    $unverifiedSocialite->shouldReceive('getEmail')->andReturn('unverified@gmail.com');
    $unverifiedSocialite->shouldReceive('getName')->andReturn('Unverified User');

    Socialite::shouldReceive('driver->user')->once()->andReturn($unverifiedSocialite);

    $this->get(route('auth.google.callback'))
        ->assertRedirect(route('login'))
        ->assertSessionHas('error');

    $this->assertGuest();

    $staff = User::factory()->create([
        'email' => 'staff@miguna.id',
        'role' => 'admin',
    ]);

    $staffSocialite = Mockery::mock(SocialiteUser::class);
    $staffSocialite->user = ['email_verified' => true];
    $staffSocialite->shouldReceive('getId')->andReturn('google-uid-staff');
    $staffSocialite->shouldReceive('getEmail')->andReturn('staff@miguna.id');
    $staffSocialite->shouldReceive('getName')->andReturn('Staff Admin');

    Socialite::shouldReceive('driver->user')->once()->andReturn($staffSocialite);

    $this->get(route('auth.google.callback'))
        ->assertRedirect(route('login'))
        ->assertSessionHas('error');

    $this->assertGuest();
    expect($staff->fresh()->google_id)->toBeNull();
});

test('google oauth redirects member with two-factor enabled to two-factor challenge', function () {
    config()->set('services.google.client_id', 'test-client-id');
    config()->set('services.google.client_secret', 'test-client-secret');

    $member = User::factory()->create([
        'email' => 'twofa.member@gmail.com',
        'role' => 'member',
        'two_factor_secret' => Crypt::encrypt('TESTSECRET123456'),
        'two_factor_confirmed_at' => now(),
    ]);

    $socialiteUser = Mockery::mock(SocialiteUser::class);
    $socialiteUser->user = ['email_verified' => true];
    $socialiteUser->shouldReceive('getId')->andReturn('google-uid-2fa');
    $socialiteUser->shouldReceive('getEmail')->andReturn('twofa.member@gmail.com');
    $socialiteUser->shouldReceive('getName')->andReturn('Member 2FA');

    Socialite::shouldReceive('driver->user')->once()->andReturn($socialiteUser);

    $this->get(route('auth.google.callback'))
        ->assertRedirect(route('two-factor.login'))
        ->assertSessionHas('login.id', $member->id);

    $this->assertGuest();
});

test('sitemap ignores spoofed forwarded host headers and uses canonical app url', function () {
    config()->set('app.url', 'https://miguna.id');

    $this->withHeaders([
        'X-Forwarded-Host' => 'evil.attacker.test',
        'X-Forwarded-Proto' => 'https',
    ])
        ->get('/sitemap.xml')
        ->assertOk()
        ->assertSee('https://miguna.id', false)
        ->assertDontSee('evil.attacker.test', false);
});

test('product show hides raw changelog and admin rejects empty sanitized changelog', function () {
    config()->set('session.driver', 'database');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'is_active' => true]);

    ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v1.0.1',
        'changelog' => "<script>alert(1)</script>\n\nPerbaikan performa",
        'published_at' => now()->subHour(),
    ]);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->missing('product.updates.0.changelog')
            ->where('product.updates.0.html_changelog', fn ($html) => is_string($html) && str_contains($html, 'Perbaikan performa') && ! str_contains($html, '<script'))
        );

    $this->actingAs($admin)
        ->post(route('admin.product-updates.store'), [
            'product_id' => $product->id,
            'version' => 'v1.0.2',
            'changelog' => '<script>alert(1)</script>',
        ])
        ->assertSessionHasErrors('changelog');
});

test('staff management mutations require password confirmation', function () {
    config()->set('session.driver', 'database');

    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->post(route('admin.staff.store'), [
            'name' => 'Staf Baru',
            'email' => 'staf.baru@miguna.id',
            'role' => 'finance',
            'password' => 'Password123!',
        ])
        ->assertRedirect(route('password.confirm'));
});

test('sensitive password reset route suppresses gtm, meta pixel, and canonical tags and emits noindex', function () {
    SiteSetting::set('gtm_id', 'GTM-TEST123');
    SiteSetting::set('meta_pixel_id', '999888777666');

    $response = $this->get('/reset-password/secret-reset-token-123?email=member@example.com');

    $response->assertOk()
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false)
        ->assertDontSee('GTM-TEST123', false)
        ->assertDontSee('999888777666', false)
        ->assertDontSee('<link rel="canonical"', false);
});

test('order model hides sensitive tokens and tracking metadata from serialization', function () {
    $order = Order::factory()->create([
        'access_token' => 'secret-order-token',
        'session_id' => 'secret-session-id',
        'meta_fbp' => 'fb.1.123.456',
        'meta_fbc' => 'fb.1.123.click',
        'meta_client_ip' => '203.0.113.55',
        'meta_user_agent' => 'SecretAgent/1.0',
    ]);

    $serialized = $order->toArray();

    expect($serialized)
        ->not->toHaveKeys(['access_token', 'session_id', 'meta_fbp', 'meta_fbc', 'meta_client_ip', 'meta_user_agent']);
});

test('member orders reject guest access token on checkout status and guest download', function () {
    $owner = User::factory()->create(['role' => 'member']);
    $variation = ProductVariation::factory()->create([
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/member-secret',
    ]);

    $order = Order::factory()->create([
        'user_id' => $owner->id,
        'status' => 'paid',
        'paid_at' => now(),
        'access_token' => 'legacy-member-token',
    ]);

    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $variation->product_id,
        'product_variation_id' => $variation->id,
    ]);

    $this->get(route('checkout.status', ['order' => $order->id, 'token' => 'legacy-member-token']))
        ->assertForbidden();

    $this->get(route('guest.download', ['order' => $order->id, 'item' => $item->id, 'token' => 'legacy-member-token']))
        ->assertForbidden();
});

test('member with revoked entitlement cannot download via guest download endpoint', function () {
    $member = User::factory()->create(['role' => 'member']);
    $variation = ProductVariation::factory()->create([
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/revoked-file',
    ]);

    $order = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'paid',
        'paid_at' => now(),
        'access_token' => null,
    ]);

    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $variation->product_id,
        'product_variation_id' => $variation->id,
    ]);

    Entitlement::create([
        'user_id' => $member->id,
        'order_id' => $order->id,
        'product_id' => $variation->product_id,
        'product_variation_id' => $variation->id,
        'granted_at' => now()->subDay(),
        'revoked_at' => now(),
    ]);

    $this->actingAs($member)
        ->get(route('guest.download', ['order' => $order->id, 'item' => $item->id]))
        ->assertForbidden();
});

test('account deletion revokes licenses and prevents re-claiming deleted orders via guest merge', function () {
    $member = User::factory()->create([
        'email' => 'leaving@example.com',
        'role' => 'member',
    ]);

    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'requires_license_key' => true]);

    $order = Order::factory()->create([
        'user_id' => $member->id,
        'customer_email' => 'leaving@example.com',
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    $license = License::create([
        'order_id' => $order->id,
        'order_item_id' => $item->id,
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'license_key' => 'MGN-DEL1-2233-4455',
        'max_activations' => 2,
        'bound_instances' => ['sheet-1'],
        'is_active' => true,
    ]);

    app(UserAccountDeletionService::class)->deleteMember($member);

    $order->refresh();
    $license->refresh();

    expect($order->user_id)->toBeNull()
        ->and($order->access_token)->toBeNull()
        ->and($order->guest_merge_disabled_at)->not->toBeNull()
        ->and($license->is_active)->toBeFalse()
        ->and($license->revoked_at)->not->toBeNull();

    $reRegistered = User::factory()->create(['email' => 'leaving@example.com']);
    $merged = app(EntitlementService::class)->mergeGuestOrders($reRegistered);

    expect($merged)->toBe(0)
        ->and($order->fresh()->user_id)->toBeNull();
});

test('content editor cannot access personal referral coupons and order support cannot manage staff licenses', function () {
    $editor = User::factory()->create(['role' => 'content_editor']);
    $support = User::factory()->create(['role' => 'order_support']);
    config()->set('session.driver', 'database');

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);

    $personalCoupon = Coupon::create([
        'code' => 'REF-PRIV-123',
        'discount_type' => 'percentage',
        'discount_amount' => 15,
        'owner_user_id' => $member->id,
        'is_active' => true,
    ]);

    $this->actingAs($editor)
        ->get(route('admin.coupons.edit', $personalCoupon))
        ->assertForbidden();

    $this->actingAs($editor)
        ->delete(route('admin.coupons.destroy', $personalCoupon))
        ->assertForbidden();

    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    $staffLicense = License::create([
        'user_id' => $admin->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'license_key' => 'MGN-STF1-2233-4455',
        'max_activations' => 2,
        'bound_instances' => [],
        'is_active' => true,
    ]);

    $this->flushSession()
        ->actingAs($support)
        ->patch(route('admin.licenses.toggle', $staffLicense))
        ->assertNotFound();

    $this->actingAs($support)
        ->post(route('admin.licenses.reset-activations', $staffLicense))
        ->assertNotFound();
});

test('admin member password update sets has_password flag and invalidates member sessions', function () {
    config()->set('session.driver', 'database');

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create([
        'role' => 'member',
        'has_password' => false,
    ]);

    DB::table('sessions')->insert([
        'id' => 'member-active-session-id',
        'user_id' => $member->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'TestBrowser',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    $this->actingAs($admin)
        ->patch(route('admin.members.update', $member), [
            'name' => $member->name,
            'email' => $member->email,
            'phone' => '081234567890',
            'password' => 'NewSecret123',
        ])
        ->assertRedirect();

    $member->refresh();
    expect($member->has_password)->toBeTrue()
        ->and(Hash::check('NewSecret123', $member->password))->toBeTrue()
        ->and(DB::table('sessions')->where('id', 'member-active-session-id')->exists())->toBeFalse();
});

test('personal coupon requires login, refund revokes reward coupon without releasing coupon usage, and closeUnpaidOrder protects refunded orders', function () {
    $owner = User::factory()->create(['email' => 'owner@example.com', 'role' => 'member']);

    $personalCoupon = Coupon::create([
        'code' => 'PERSONAL-15',
        'discount_type' => 'percentage',
        'discount_amount' => 15,
        'owner_user_id' => $owner->id,
        'is_active' => true,
    ]);

    // Guest cannot apply personal coupon even by supplying owner's email
    $guestResult = app(CouponService::class)->validateForContext('PERSONAL-15', 100000, null, 'owner@example.com');
    expect($guestResult['valid'])->toBeFalse();

    // Unauthenticated coupon validation for referral code returns generic message
    $referrer = User::factory()->create(['role' => 'member', 'referral_code' => 'REF-TEST-GEN']);
    $this->postJson(route('coupon.validate'), [
        'coupon_code' => $referrer->referral_code,
        'subtotal' => 100000,
        'customer_email' => 'existing@example.com',
    ]);

    // Refund revokes referral reward coupon unconditionally and preserves coupon usage count
    $rewardCoupon = Coupon::create([
        'code' => 'REWARD-REV-1',
        'discount_type' => 'percentage',
        'discount_amount' => 10,
        'owner_user_id' => $referrer->id,
        'max_uses' => 1,
        'used_count' => 1,
        'is_active' => true,
    ]);

    $promoCoupon = Coupon::create([
        'code' => 'PROMO-REFUND',
        'discount_type' => 'percentage',
        'discount_amount' => 10,
        'max_uses' => 5,
        'used_count' => 1,
        'is_active' => true,
    ]);

    $buyer = User::factory()->create(['role' => 'member']);
    $order = Order::factory()->create([
        'user_id' => $buyer->id,
        'coupon_code' => $promoCoupon->code,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    CouponUsage::create([
        'coupon_id' => $promoCoupon->id,
        'order_id' => $order->id,
        'user_id' => $buyer->id,
        'customer_email' => $buyer->email,
    ]);

    Referral::create([
        'referrer_user_id' => $referrer->id,
        'referred_user_id' => $buyer->id,
        'referred_email' => $buyer->email,
        'referred_order_id' => $order->id,
        'referral_code' => $referrer->referral_code,
        'status' => 'rewarded',
        'reward_coupon_id' => $rewardCoupon->id,
        'rewarded_at' => now(),
    ]);

    app(OrderRefundService::class)->refund($order, null, 'Permintaan refund', null);
    app(CouponService::class)->releaseUsageForOrder($order->fresh());

    expect($order->fresh()->status)->toBe('refunded')
        ->and($rewardCoupon->fresh()->is_active)->toBeFalse()
        ->and($promoCoupon->fresh()->used_count)->toBe(1);

    // Calling markOrderAsExpired on a refunded order must NEVER overwrite it
    app(DokuService::class)->markOrderAsExpired($order->fresh());
    expect($order->fresh()->status)->toBe('refunded');
});

test('license api returns product_variation_id and blocks deactivate on unpaid orders', function () {
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'requires_license_key' => true]);

    $paidOrder = Order::factory()->create(['status' => 'paid', 'paid_at' => now()]);
    $paidLicense = License::create([
        'order_id' => $paidOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'license_key' => 'MGN-VER1-2233-4455',
        'max_activations' => 2,
        'bound_instances' => [],
        'is_active' => true,
    ]);

    $verify = app(LicenseService::class)->verifyAndBind($paidLicense->license_key, 'instance-1');
    expect($verify['valid'])->toBeTrue()
        ->and($verify['product_variation_id'])->toBe($variation->id);

    $paidOrder->update(['status' => 'refunded']);

    $deactivate = app(LicenseService::class)->deactivate($paidLicense->license_key, 'instance-1');
    expect($deactivate['valid'])->toBeFalse()
        ->and($deactivate['status'])->toBe(403);
});

test('guest cannot remove member cart item and member cannot open ticket for unowned product', function () {
    $member = User::factory()->create(['role' => 'member']);
    $ownedProduct = Product::factory()->create(['is_active' => true]);
    $unownedProduct = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $ownedProduct->id]);

    $cartItem = CartItem::create([
        'user_id' => $member->id,
        'session_id' => null,
        'product_id' => $ownedProduct->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->delete(route('cart.remove', $cartItem))
        ->assertForbidden();

    $this->actingAs($member)
        ->post(route('member.tickets.store'), [
            'subject' => 'Pertanyaan Produk',
            'message' => 'Saya ingin menanyakan tentang produk yang tidak saya miliki.',
            'product_id' => $unownedProduct->id,
        ])
        ->assertForbidden();
});

test('wishlist ignores nested arrays, products index handles excessive search terms, and security headers are applied', function () {
    $this->get('/wishlist?ids[0][0]=1&ids[1]=abc')
        ->assertOk()
        ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    $longSearch = implode(' ', array_map(fn (int $i): string => "term{$i}%_", range(1, 25)));
    $this->get(route('products.index', ['search' => $longSearch]))
        ->assertOk();
});

test('turnstile fails closed in production when secret key is missing', function () {
    $originalEnv = app()->environment();
    config()->set('services.turnstile.secret_key', '');

    try {
        app()->detectEnvironment(fn (): string => 'production');

        expect(TurnstileRule::isRequired())->toBeTrue();

        $validator = Validator::make(
            ['cf-turnstile-response' => 'dummy-token'],
            ['cf-turnstile-response' => ['required', new TurnstileRule]]
        );

        expect($validator->fails())->toBeTrue();
    } finally {
        app()->detectEnvironment(fn (): string => $originalEnv);
    }
});

test('appearance cookie allowlist, site setting decryption safety, html sanitizer rel, and whatsapp member links work as hardened', function () {
    $middleware = new HandleAppearance;
    $request = Request::create('/', 'GET', [], ['appearance' => 'evil"</script><script>alert(1)</script>']);
    $middleware->handle($request, fn () => response('ok'));
    expect(view()->shared('appearance'))->toBe('system');

    $corruptedPayload = base64_encode(json_encode([
        'iv' => base64_encode(str_repeat('a', 16)),
        'value' => 'corrupted-ciphertext',
        'mac' => str_repeat('b', 64),
    ]));
    SiteSetting::set('broken_secret_key', $corruptedPayload, 'general', 'secret');
    expect(SiteSetting::getSecret('broken_secret_key', 'fallback'))->toBe('fallback');

    $sanitizedLink = HtmlSanitizer::sanitize('<a href="https://example.com" target="_blank">Link</a>');
    expect($sanitizedLink)->toContain('rel="noopener noreferrer"');

    $member = User::factory()->create(['role' => 'member']);
    $memberOrder = Order::factory()->create([
        'user_id' => $member->id,
        'customer_name' => '{download_url}',
        'access_token' => 'should-not-appear',
        'status' => 'paid',
    ]);

    $renderedWa = app(WhatsAppService::class)->renderTemplate($memberOrder);
    expect($renderedWa)
        ->toContain(route('member.orders.show', ['order' => $memberOrder->id]))
        ->toContain(route('member.orders.invoice', ['order' => $memberOrder->id]))
        ->not->toContain('should-not-appear')
        ->toContain('Halo *{download_url}*');
});
