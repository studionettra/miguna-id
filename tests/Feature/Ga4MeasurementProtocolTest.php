<?php

use App\Jobs\SendGa4PurchaseEventJob;
use App\Models\AdminAlert;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\Ga4MeasurementProtocolService;
use App\Services\OrderFulfillmentService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    SiteSetting::set('ga4_mp_enabled', '1', 'analytics', 'boolean');
    SiteSetting::set('ga4_measurement_id', 'G-TEST123456', 'analytics');
    SiteSetting::setSecret('ga4_api_secret', 'test-api-secret', 'analytics');
});

test('fulfillment dispatches ga4 purchase job only when consent is granted', function () {
    Queue::fake();

    $consentedOrder = Order::factory()->create([
        'status' => 'pending',
        'total_amount' => 150000,
        'meta_consent_granted' => true,
    ]);
    $unconsentedOrder = Order::factory()->create([
        'status' => 'pending',
        'total_amount' => 150000,
        'meta_consent_granted' => false,
    ]);

    $fulfillment = app(OrderFulfillmentService::class);
    $fulfillment->markAsPaid($consentedOrder, 'QRIS', false, 'doku_webhook');
    $fulfillment->markAsPaid($unconsentedOrder, 'QRIS', false, 'doku_webhook');

    Queue::assertPushed(SendGa4PurchaseEventJob::class, fn (SendGa4PurchaseEventJob $job) => $job->orderId === $consentedOrder->id);
    Queue::assertNotPushed(SendGa4PurchaseEventJob::class, fn (SendGa4PurchaseEventJob $job) => $job->orderId === $unconsentedOrder->id);
});

test('ga4 measurement protocol sends purchase payload once and skips unconsented orders', function () {
    Http::fake([
        'https://www.google-analytics.com/mp/collect*' => Http::response('', 204),
    ]);

    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'title' => 'MotoCare Pro', 'slug' => 'motocare-pro']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Personal', 'price' => 99000]);

    $order = Order::factory()->create([
        'order_number' => 'ORD-GA4-001',
        'status' => 'paid',
        'paid_at' => now(),
        'total_amount' => 99000,
        'meta_consent_granted' => true,
        'ga_client_id' => '987654321.1700000000',
        'utm_source' => 'whatsapp',
        'utm_medium' => 'grup_wa',
        'utm_campaign' => 'promo_motor',
    ]);
    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 99000,
        'quantity' => 1,
    ]);

    $service = app(Ga4MeasurementProtocolService::class);
    expect($service->sendPurchaseForOrder($order))->toBeTrue();
    expect($order->fresh()->ga4_purchase_sent_at)->not->toBeNull();

    // Second call is idempotent
    expect($service->sendPurchaseForOrder($order->fresh()))->toBeFalse();

    Http::assertSentCount(1);
    Http::assertSent(function ($request): bool {
        $data = $request->data();

        return str_contains($request->url(), 'measurement_id=G-TEST123456')
            && $data['client_id'] === '987654321.1700000000'
            && $data['events'][0]['name'] === 'purchase'
            && $data['events'][0]['params']['transaction_id'] === 'ORD-GA4-001'
            && $data['events'][0]['params']['currency'] === 'IDR'
            && $data['events'][0]['params']['campaign_source'] === 'whatsapp'
            && $data['events'][0]['params']['items'][0]['item_id'] === 'motocare-pro';
    });
});

test('ga4 test endpoint validates credentials via debug endpoint and job creates alert on permanent failure', function () {
    Http::fake([
        'https://www.google-analytics.com/debug/mp/collect*' => Http::response(['validationMessages' => []], 200),
    ]);

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->post('/admin/settings/test-ga4', [
            'ga4_measurement_id' => 'G-TEST123456',
            'ga4_api_secret' => 'test-api-secret',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $order = Order::factory()->create(['order_number' => 'ORD-GA4-FAIL']);
    $job = new SendGa4PurchaseEventJob($order->id);
    $job->failed(new RuntimeException('Request timeout?api_secret=supersecret'));

    $alert = AdminAlert::query()->where('type', 'ga4_purchase_failed')->firstOrFail();
    expect($alert->message)->not->toContain('supersecret')
        ->and($alert->title)->toBe('Pengiriman Laporan Transaksi Google Analytics Gagal');
});

test('ga4 measurement protocol sends generate_lead for free orders instead of purchase', function () {
    Http::fake([
        'https://www.google-analytics.com/mp/collect*' => Http::response('', 204),
    ]);

    $product = Product::factory()->create(['title' => 'Template Gratis', 'slug' => 'template-gratis']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Gratis', 'price' => 0]);

    $order = Order::factory()->create([
        'order_number' => 'ORD-GA4-FREE',
        'status' => 'paid',
        'paid_at' => now(),
        'total_amount' => 0,
        'meta_consent_granted' => true,
        'ga_client_id' => '111222333.1700000000',
    ]);
    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 0,
        'quantity' => 1,
    ]);

    $service = app(Ga4MeasurementProtocolService::class);
    expect($service->sendPurchaseForOrder($order))->toBeTrue();

    Http::assertSent(function ($request): bool {
        $data = $request->data();

        return $data['events'][0]['name'] === 'generate_lead'
            && (float) $data['events'][0]['params']['value'] === 0.0
            && $data['events'][0]['params']['transaction_id'] === 'ORD-GA4-FREE';
    });
});

test('admin can manually resend ga4 report for paid consented order and audit log is recorded', function () {
    Http::fake([
        'https://www.google-analytics.com/mp/collect*' => Http::response('', 204),
    ]);

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create(['slug' => 'ga4-resend-prod', 'title' => 'GA4 Resend']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 100000]);

    $order = Order::factory()->create([
        'order_number' => 'ORD-GA4-RESEND',
        'status' => 'paid',
        'paid_at' => now(),
        'total_amount' => 100000,
        'meta_consent_granted' => true,
        'ga4_purchase_sent_at' => null,
    ]);
    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 100000,
        'quantity' => 1,
    ]);

    $this->actingAs($admin)
        ->post(route('admin.orders.resend-ga4-purchase', $order))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($order->fresh()->ga4_purchase_sent_at)->not->toBeNull();
    $this->assertDatabaseHas('admin_audit_logs', [
        'action' => 'order.resend_ga4_purchase',
    ]);

    $noConsentOrder = Order::factory()->create([
        'order_number' => 'ORD-GA4-NOCONSENT',
        'status' => 'paid',
        'paid_at' => now(),
        'meta_consent_granted' => false,
    ]);

    $this->actingAs($admin)
        ->post(route('admin.orders.resend-ga4-purchase', $noConsentOrder))
        ->assertRedirect()
        ->assertSessionHas('error');

    Http::assertSentCount(1);
});
