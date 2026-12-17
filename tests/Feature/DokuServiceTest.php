<?php

use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\CouponService;
use App\Services\DokuService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;

uses(RefreshDatabase::class);

beforeEach(function () {
    Config::set('services.doku.client_id', 'BRN-TEST-123');
    Config::set('services.doku.secret_key', 'SK-test-secret');
    Config::set('services.doku.is_production', false);
    Config::set('services.doku.payment_due_date', 60);
    Config::set('services.doku.payment_method_types', []);

    $this->category = Category::factory()->create();
    $this->product = Product::factory()->create(['category_id' => $this->category->id]);
    $this->variation = ProductVariation::factory()->create([
        'product_id' => $this->product->id,
        'price' => 100000,
    ]);
    $this->user = User::factory()->create();

    $this->order = Order::factory()->create([
        'user_id' => $this->user->id,
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'pending',
        'payment_method' => 'doku',
    ]);

    OrderItem::create([
        'order_id' => $this->order->id,
        'product_id' => $this->product->id,
        'product_variation_id' => $this->variation->id,
        'price' => 100000,
        'quantity' => 1,
    ]);
});

it('creates DOKU checkout session with valid HMAC-SHA256 headers and returns payment_url', function () {
    Config::set('services.doku.payment_method_types', ['QRIS', 'EMONEY_DOKU']);

    Http::fake([
        'https://api-sandbox.doku.com/checkout/v1/payment' => Http::response([
            'message' => ['SUCCESS'],
            'response' => [
                'payment' => [
                    'url' => 'https://sandbox.doku.com/checkout/link/abc123',
                    'token_id' => 'token_abc123',
                ],
            ],
        ], 200),
    ]);

    $result = app(DokuService::class)->createTransaction($this->order, 'Budi', 'budi@example.com');

    expect($result)->toBe([
        'payment_url' => 'https://sandbox.doku.com/checkout/link/abc123',
        'payment_id' => 'token_abc123',
    ]);

    $this->order->refresh();
    expect($this->order->external_id)->toStartWith('DIGIPROD-'.$this->order->id.'-');

    Http::assertSent(function ($request) {
        $headers = $request->headers();
        $body = json_decode($request->body(), true);

        $expectedSignature = app(DokuService::class)->generateSignature(
            'BRN-TEST-123',
            $headers['Request-Id'][0],
            $headers['Request-Timestamp'][0],
            '/checkout/v1/payment',
            'SK-test-secret',
            $request->body()
        );

        return $request->url() === 'https://api-sandbox.doku.com/checkout/v1/payment'
            && ($headers['Client-Id'][0] ?? null) === 'BRN-TEST-123'
            && ($headers['Signature'][0] ?? null) === $expectedSignature
            && ($body['order']['amount'] ?? null) === 100000
            && ($body['order']['auto_redirect'] ?? null) === true
            && ($body['payment']['payment_method_types'] ?? null) === ['QRIS', 'EMONEY_DOKU'];
    });
});

it('omits line_items when order has coupon discount so DOKU amount validation succeeds', function () {
    $this->order->update([
        'discount_amount' => 25000,
        'coupon_code' => 'HEMAT25',
        'total_amount' => 75000,
    ]);

    Http::fake([
        'https://api-sandbox.doku.com/checkout/v1/payment' => Http::response([
            'response' => [
                'payment' => [
                    'url' => 'https://sandbox.doku.com/checkout/link/discounted',
                    'token_id' => 'token_disc',
                ],
            ],
        ], 200),
    ]);

    $result = app(DokuService::class)->createTransaction($this->order, 'Budi', 'budi@example.com');

    expect($result['payment_url'])->toBe('https://sandbox.doku.com/checkout/link/discounted');

    Http::assertSent(function ($request) {
        $body = json_decode($request->body(), true);

        return ($body['order']['amount'] ?? null) === 75000
            && ! array_key_exists('line_items', $body['order']);
    });
});

it('syncStatus marks order paid and grants entitlements on SUCCESS response', function () {
    Mail::fake();

    $this->order->update(['external_id' => 'DIGIPROD-SYNC-1']);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-SYNC-1' => Http::response([
            'order' => [
                'invoice_number' => 'DIGIPROD-SYNC-1',
                'status' => 'ORDER_GENERATED',
            ],
            'transaction' => [
                'status' => 'SUCCESS',
            ],
            'channel' => [
                'id' => 'VIRTUAL_ACCOUNT_BRI',
            ],
        ], 200),
    ]);

    app(DokuService::class)->syncStatus($this->order);

    $this->order->refresh();
    expect($this->order->status)->toBe('paid')
        ->and($this->order->payment_method)->toBe('VIRTUAL_ACCOUNT_BRI');

    $this->assertDatabaseHas('entitlements', [
        'user_id' => $this->user->id,
        'product_id' => $this->product->id,
        'order_id' => $this->order->id,
    ]);
});

it('syncStatus marks order expired and releases coupon on ORDER_EXPIRED response', function () {
    $coupon = Coupon::factory()->create([
        'discount_type' => 'fixed',
        'discount_amount' => 10000,
        'max_uses' => 5,
        'used_count' => 0,
    ]);

    $this->order->update(['external_id' => 'DIGIPROD-EXPIRED-1']);
    app(CouponService::class)->recordUsage($coupon, $this->user->id, $this->order->id);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-EXPIRED-1' => Http::response([
            'order' => [
                'invoice_number' => 'DIGIPROD-EXPIRED-1',
                'status' => 'ORDER_EXPIRED',
            ],
            'transaction' => [
                'status' => 'FAILED',
            ],
        ], 200),
    ]);

    app(DokuService::class)->syncStatus($this->order);

    expect($this->order->fresh()->status)->toBe('expired')
        ->and($coupon->fresh()->used_count)->toBe(0);
});
