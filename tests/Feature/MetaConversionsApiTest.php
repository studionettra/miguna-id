<?php

use App\Jobs\SendMetaPurchaseEventJob;
use App\Models\AdminAlert;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CouponService;
use App\Services\DokuService;
use App\Services\MetaConversionsApiService;
use App\Services\OrderFulfillmentService;
use App\Services\TrafficAttributionService;
use App\Support\SessionSecurity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    SiteSetting::set('meta_pixel_id', '123456789012345', 'analytics');
    SiteSetting::set('meta_capi_enabled', '1', 'analytics', 'boolean');
    SiteSetting::set('meta_capi_access_token', 'test-capi-token', 'analytics');
    SiteSetting::set('meta_test_event_code', 'TEST123', 'analytics');
});

it('does not store meta cookies or dispatch CAPI job when cookie consent is not granted', function () {
    Queue::fake();

    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::create([
        'product_id' => $product->id,
        'name' => 'Lisensi Personal',
        'price' => 0,
        'is_active' => true,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)
        ->withUnencryptedCookies([
            '_fbp' => 'fb.1.1700000000.123456789',
            '_fbc' => 'fb.1.1700000000.AbCdEf',
        ])
        ->post(route('checkout.store'), [
            'meta_consent_granted' => false,
        ])
        ->assertRedirect();

    $order = Order::where('user_id', $user->id)->firstOrFail();

    expect($order->meta_consent_granted)->toBeFalse()
        ->and($order->meta_fbp)->toBeNull()
        ->and($order->meta_fbc)->toBeNull()
        ->and($order->meta_client_ip)->toBeNull()
        ->and($order->meta_user_agent)->toBeNull();

    Queue::assertNotPushed(SendMetaPurchaseEventJob::class);
});

it('captures unencrypted fbp and fbc cookies on checkout and dispatches CAPI job when paid', function () {
    Queue::fake();

    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::create([
        'product_id' => $product->id,
        'name' => 'Lisensi Komersial',
        'price' => 150000,
        'is_active' => true,
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $mockDoku = Mockery::mock(DokuService::class, [
        app(CouponService::class),
        app(OrderFulfillmentService::class),
    ])->makePartial();
    $mockDoku->shouldReceive('createTransaction')->once()->andReturn([
        'payment_url' => 'https://sandbox.doku.com/checkout/link/meta-test',
        'payment_id' => 'DIGIPROD-99-123456',
    ]);
    app()->instance(DokuService::class, $mockDoku);

    $this->actingAs($user)
        ->withUnencryptedCookies([
            '_fbp' => 'fb.1.1700000000.987654321',
            '_fbc' => 'fb.1.1700000000.XyZ123',
        ])
        ->post(route('checkout.store'), [
            'meta_consent_granted' => true,
        ])
        ->assertRedirect('https://sandbox.doku.com/checkout/link/meta-test');

    $order = Order::where('user_id', $user->id)->firstOrFail();

    expect($order->meta_consent_granted)->toBeTrue()
        ->and($order->meta_fbp)->toBe('fb.1.1700000000.987654321')
        ->and($order->meta_fbc)->toBe('fb.1.1700000000.XyZ123')
        ->and($order->meta_client_ip)->not->toBeNull();

    Queue::assertNotPushed(SendMetaPurchaseEventJob::class);

    app(DokuService::class)->markOrderAsPaid($order, 'VIRTUAL_ACCOUNT_BCA');

    Queue::assertPushed(SendMetaPurchaseEventJob::class, function (SendMetaPurchaseEventJob $job) use ($order): bool {
        return $job->orderId === $order->id;
    });
});

it('sends Purchase event to Meta Conversions API with SHA-256 user data, deduplication event_id, and idempotency', function () {
    Http::fake([
        'https://graph.facebook.com/*' => Http::response(['events_received' => 1], 200),
    ]);

    $user = User::factory()->create([
        'name' => 'Budi Santoso',
        'email' => 'Budi@Example.com',
        'phone' => '081234567890',
    ]);
    $product = Product::factory()->create(['slug' => 'template-laravel-pro', 'title' => 'Template Laravel']);
    $variation = ProductVariation::create([
        'product_id' => $product->id,
        'name' => 'Standard',
        'price' => 250000,
        'is_active' => true,
    ]);

    $order = Order::create([
        'user_id' => $user->id,
        'customer_name' => 'Budi Santoso',
        'customer_email' => 'budi@example.com',
        'customer_phone' => '081234567890',
        'order_number' => 'ORD-261217-META01',
        'subtotal' => 250000,
        'discount_amount' => 0,
        'total_amount' => 250000,
        'status' => 'paid',
        'paid_at' => now(),
        'payment_method' => 'VIRTUAL_ACCOUNT_BCA',
        'meta_consent_granted' => true,
        'meta_fbp' => 'fb.1.1700000000.111222333',
        'meta_fbc' => 'fb.1.1700000000.ClickId',
        'meta_client_ip' => '203.0.113.10',
        'meta_user_agent' => 'Mozilla/5.0 TestAgent',
    ]);

    OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 250000,
        'quantity' => 1,
    ]);

    $job = new SendMetaPurchaseEventJob($order->id);
    $job->handle(app(MetaConversionsApiService::class));

    $order->refresh();
    expect($order->meta_capi_sent_at)->not->toBeNull();

    Http::assertSent(function ($request) use ($order): bool {
        $data = $request->data();
        $event = $data['data'][0] ?? [];

        return str_contains($request->url(), 'https://graph.facebook.com/v21.0/123456789012345/events')
            && ! str_contains($request->url(), 'access_token=')
            && $request->hasHeader('Authorization', 'Bearer test-capi-token')
            && ($data['test_event_code'] ?? null) === 'TEST123'
            && ($event['event_name'] ?? null) === 'Purchase'
            && ($event['event_id'] ?? null) === 'order_ORD-261217-META01'
            && ($event['action_source'] ?? null) === 'website'
            && ($event['user_data']['em'][0] ?? null) === hash('sha256', 'budi@example.com')
            && ($event['user_data']['ph'][0] ?? null) === hash('sha256', '6281234567890')
            && ($event['user_data']['fn'][0] ?? null) === hash('sha256', 'budi')
            && ($event['user_data']['ln'][0] ?? null) === hash('sha256', 'santoso')
            && ($event['user_data']['fbp'] ?? null) === 'fb.1.1700000000.111222333'
            && ($event['user_data']['fbc'] ?? null) === 'fb.1.1700000000.ClickId'
            && ($event['custom_data']['currency'] ?? null) === 'IDR'
            && (float) ($event['custom_data']['value'] ?? -1) === 250000.0
            && ($event['custom_data']['order_id'] ?? null) === $order->order_number;
    });

    // Calling again must be idempotent and send no additional HTTP request
    $secondSent = app(MetaConversionsApiService::class)->sendConversionForOrder($order);
    expect($secondSent)->toBeFalse();
    Http::assertSentCount(1);
});

it('sends Lead event for free product claims when consent is granted and skips when consent is denied', function () {
    Http::fake([
        'https://graph.facebook.com/*' => Http::response(['events_received' => 1], 200),
    ]);

    $user = User::factory()->create(['email_verified_at' => now()]);
    $product = Product::factory()->create(['slug' => 'starter-kit-gratis', 'title' => 'Starter Kit Gratis', 'is_active' => true]);
    $variation = ProductVariation::create([
        'product_id' => $product->id,
        'name' => 'Gratis',
        'price' => 0,
        'is_active' => true,
        'access_strategy' => 'public_url',
        'file_url' => 'https://example.com/file.zip',
    ]);

    $response = $this->actingAs($user)->post(route('products.claim-free', $product), [
        'product_variation_id' => $variation->id,
        'meta_consent_granted' => true,
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('meta_event');

    $order = Order::where('user_id', $user->id)->firstOrFail();
    expect($order->meta_capi_sent_at)->not->toBeNull();

    Http::assertSent(function ($request) use ($order): bool {
        $event = $request->data()['data'][0] ?? [];

        return ($event['event_name'] ?? null) === 'Lead'
            && ($event['event_id'] ?? null) === 'order_'.$order->order_number
            && (float) ($event['custom_data']['value'] ?? -1) === 0.0;
    });

    // Now test denied consent for another user
    $otherUser = User::factory()->create(['email_verified_at' => now()]);
    $this->actingAs($otherUser)->post(route('products.claim-free', $product), [
        'product_variation_id' => $variation->id,
        'meta_consent_granted' => false,
    ])->assertRedirect();

    Http::assertSentCount(1);
});

it('creates an admin alert when SendMetaPurchaseEventJob fails permanently', function () {
    $order = Order::factory()->create([
        'order_number' => 'ORD-261217-FAIL01',
        'status' => 'paid',
        'meta_consent_granted' => true,
    ]);

    $job = new SendMetaPurchaseEventJob($order->id);
    $job->failed(new RuntimeException('Meta Graph API timeout'));

    $alert = AdminAlert::where('type', 'meta_capi_failed')->latest('id')->first();

    expect($alert)->not->toBeNull()
        ->and($alert->severity)->toBe('warning')
        ->and($alert->message)->toContain('ORD-261217-FAIL01')
        ->and($alert->context['error'])->toContain('Meta Graph API timeout')
        ->and($alert->context['order_id'])->toBe($order->id);
});

it('allows admin to manually resend meta capi event for a paid order with consent', function () {
    Http::fake([
        'https://graph.facebook.com/*' => Http::response(['events_received' => 1], 200),
    ]);

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create(['slug' => 'kit-capi-resend', 'title' => 'Kit CAPI']);
    $variation = ProductVariation::create([
        'product_id' => $product->id,
        'name' => 'Standard',
        'price' => 120000,
        'is_active' => true,
    ]);

    $order = Order::factory()->create([
        'order_number' => 'ORD-261217-RESEND',
        'status' => 'paid',
        'paid_at' => now(),
        'total_amount' => 120000,
        'meta_consent_granted' => true,
        'meta_capi_sent_at' => null,
    ]);

    OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 120000,
        'quantity' => 1,
    ]);

    $this->actingAs($admin)
        ->post(route('admin.orders.resend-meta-capi', $order))
        ->assertRedirect()
        ->assertSessionHas('success');

    $order->refresh();
    expect($order->meta_capi_sent_at)->not->toBeNull();
    Http::assertSentCount(1);

    // Order without consent is rejected
    $noConsentOrder = Order::factory()->create([
        'order_number' => 'ORD-261217-NOCONSENT',
        'status' => 'paid',
        'paid_at' => now(),
        'meta_consent_granted' => false,
    ]);

    $this->actingAs($admin)
        ->post(route('admin.orders.resend-meta-capi', $noConsentOrder))
        ->assertRedirect()
        ->assertSessionHas('error');

    Http::assertSentCount(1);
});

it('loads meta pixel and gtm on clean checkout status url while emitting noindex and suppresses them when token is present', function () {
    SiteSetting::set('gtm_id', 'GTM-DEDUP1', 'analytics');

    $user = User::factory()->create();
    $order = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'paid',
        'paid_at' => now(),
        'total_amount' => 150000,
    ]);

    $cleanResponse = $this->actingAs($user)->get(route('checkout.status', ['order' => $order->id]));
    $cleanResponse->assertOk()
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false)
        ->assertSee('__MIGUNA_META_PIXEL_ID__', false)
        ->assertSee('123456789012345', false)
        ->assertSee('GTM-DEDUP1', false);

    $queryTokenResponse = $this->actingAs($user)->get(route('checkout.status', ['order' => $order->id]).'?token=secret-token');
    $queryTokenResponse->assertOk()
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false)
        ->assertDontSee('__MIGUNA_META_PIXEL_ID__', false)
        ->assertDontSee('GTM-DEDUP1', false);

    $pathTokenRequest = Request::create('/checkout/'.$order->id.'/status/secret-token', 'GET');
    expect(SessionSecurity::isSensitiveTelemetryRequest($pathTokenRequest))->toBeTrue();
});

it('synthesizes fallback fbc from encrypted attribution cookie when consent is granted and ignores it when denied', function () {
    Queue::fake();

    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::create([
        'product_id' => $product->id,
        'name' => 'Personal',
        'price' => 0,
        'is_active' => true,
        'access_strategy' => 'public_url',
        'file_url' => 'https://example.com/free',
    ]);

    $timestampMs = 1767225600123;
    $attributionJson = json_encode([
        'share_link_id' => null,
        'utm_source' => 'meta_ads',
        'utm_medium' => 'cpc',
        'utm_campaign' => 'promo_ig',
        'fbclid' => 'IwAR_Fallback_Test_123',
        'fbclid_at_ms' => $timestampMs,
    ]);

    $this->actingAs($user)
        ->withCookie(TrafficAttributionService::COOKIE_NAME, (string) $attributionJson)
        ->post(route('products.claim-free', $product), [
            'product_variation_id' => $variation->id,
            'meta_consent_granted' => true,
        ])
        ->assertRedirect();

    $consentedOrder = Order::where('user_id', $user->id)->latest('id')->firstOrFail();
    expect($consentedOrder->meta_consent_granted)->toBeTrue()
        ->and($consentedOrder->meta_fbc)->toBe("fb.1.{$timestampMs}.IwAR_Fallback_Test_123")
        ->and($consentedOrder->utm_source)->toBe('meta_ads')
        ->and($consentedOrder->utm_medium)->toBe('cpc');

    $otherUser = User::factory()->create();
    $this->actingAs($otherUser)
        ->withCookie(TrafficAttributionService::COOKIE_NAME, (string) $attributionJson)
        ->post(route('products.claim-free', $product), [
            'product_variation_id' => $variation->id,
            'meta_consent_granted' => false,
        ])
        ->assertRedirect();

    $deniedOrder = Order::where('user_id', $otherUser->id)->latest('id')->firstOrFail();
    expect($deniedOrder->meta_consent_granted)->toBeFalse()
        ->and($deniedOrder->meta_fbc)->toBeNull();
});
