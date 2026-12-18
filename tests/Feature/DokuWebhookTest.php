<?php

use App\Mail\PaymentSuccessMail;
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
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->clientId = 'BRN-TEST-12345';
    $this->secretKey = 'SK-test-secret-key';

    Config::set('services.doku.client_id', $this->clientId);
    Config::set('services.doku.secret_key', $this->secretKey);

    $this->category = Category::create([
        'name' => 'E-Book',
        'slug' => 'e-book',
    ]);

    $this->product = Product::create([
        'category_id' => $this->category->id,
        'title' => 'Test Product',
        'slug' => 'test-product',
        'description' => 'Test',
        'status' => 'published',
    ]);

    $this->variation = ProductVariation::create([
        'product_id' => $this->product->id,
        'name' => 'Basic',
        'price' => 100000,
    ]);

    $this->user = User::create([
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => bcrypt('password'),
    ]);

    $this->order = Order::create([
        'user_id' => $this->user->id,
        'order_number' => 'ORD-'.strtoupper(Str::random(8)),
        'customer_name' => 'Test User',
        'customer_email' => 'test@example.com',
        'subtotal' => 100000,
        'total_amount' => 100000,
        'status' => 'pending',
        'external_id' => 'DIGIPROD-TEST-12345',
        'payment_id' => 'doku_token_123',
        'payment_method' => 'doku',
    ]);

    OrderItem::create([
        'order_id' => $this->order->id,
        'product_id' => $this->product->id,
        'product_variation_id' => $this->variation->id,
        'price' => 100000,
    ]);
});

function signDokuWebhook(array $payload, string $clientId, string $secretKey, ?string $timestampOverride = null): array
{
    $rawBody = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $requestId = 'req-'.Str::uuid()->toString();
    $requestTimestamp = $timestampOverride ?? now('UTC')->format('Y-m-d\TH:i:s\Z');
    $signature = app(DokuService::class)->generateSignature(
        $clientId,
        $requestId,
        $requestTimestamp,
        '/webhook/doku',
        $secretKey,
        $rawBody
    );

    return [
        'Client-Id' => $clientId,
        'Request-Id' => $requestId,
        'Request-Timestamp' => $requestTimestamp,
        'Signature' => $signature,
    ];
}

it('rejects webhook without valid signature', function () {
    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
    ];

    $response = $this->withHeaders([
        'Client-Id' => $this->clientId,
        'Request-Id' => 'req-123',
        'Request-Timestamp' => '2026-12-15T04:00:00Z',
        'Signature' => 'HMACSHA256=invalid_signature_here',
    ])->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(403)
        ->assertJson(['message' => 'Invalid signature']);

    $this->assertDatabaseHas('orders', [
        'id' => $this->order->id,
        'status' => 'pending',
    ]);
});

it('ignores orders without DIGIPROD prefix', function () {
    $payload = [
        'order' => [
            'invoice_number' => 'SOME-OTHER-PREFIX-123',
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(200)
        ->assertJson(['message' => 'Ignored: not a DIGIPROD order']);
});

it('processes a valid SUCCESS webhook, updates order and payment method, grants entitlements, and sends email', function () {
    Mail::fake();

    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
        'channel' => [
            'id' => 'QRIS',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(200)
        ->assertJson(['status' => 'success']);

    $this->assertDatabaseHas('orders', [
        'id' => $this->order->id,
        'status' => 'paid',
        'payment_method' => 'QRIS',
    ]);

    $this->assertDatabaseHas('payment_webhook_events', [
        'provider' => 'doku',
        'external_id' => $this->order->external_id,
        'event_type' => 'success',
    ]);

    $this->assertDatabaseHas('entitlements', [
        'user_id' => $this->user->id,
        'product_id' => $this->product->id,
        'order_id' => $this->order->id,
    ]);

    Mail::assertSent(PaymentSuccessMail::class, function ($mail) {
        return $mail->hasTo($this->user->email);
    });
});

it('maps EXPIRED webhook to expired and releases coupon usage', function () {
    $coupon = Coupon::factory()->create([
        'discount_type' => 'fixed',
        'discount_amount' => 10000,
        'max_uses' => 5,
        'used_count' => 0,
    ]);

    app(CouponService::class)->recordUsage($coupon, $this->user->id, $this->order->id);
    expect($coupon->fresh()->used_count)->toBe(1);

    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'EXPIRED',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(200);

    $this->assertDatabaseHas('orders', [
        'id' => $this->order->id,
        'status' => 'expired',
    ]);

    expect($coupon->fresh()->used_count)->toBe(0);
});

it('keeps order pending when receiving FAILED webhook so customer can retry another channel', function () {
    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'FAILED',
        ],
        'channel' => [
            'id' => 'VIRTUAL_ACCOUNT_BRI',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(200);

    $this->assertDatabaseHas('orders', [
        'id' => $this->order->id,
        'status' => 'pending',
    ]);
});

it('does not process paid orders again (idempotency)', function () {
    Mail::fake();

    $this->order->update(['status' => 'paid']);

    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(200)
        ->assertJson(['message' => 'Already paid']);

    Mail::assertNotSent(PaymentSuccessMail::class);
});

it('rejects webhook with expired Request-Timestamp', function () {
    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
    ];

    $staleTimestamp = now('UTC')->subMinutes(15)->format('Y-m-d\TH:i:s\Z');
    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey, $staleTimestamp);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(403)
        ->assertJson(['message' => 'Invalid signature']);
});

it('rejects SUCCESS webhook when order amount mismatches order total_amount', function () {
    Mail::fake();

    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 1000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(422)
        ->assertJson(['message' => 'Order amount mismatch']);

    expect($this->order->fresh()->status)->toBe('pending');
    $this->assertDatabaseHas('payment_webhook_events', [
        'external_id' => $this->order->external_id,
        'status' => 'amount_mismatch',
    ]);
    Mail::assertNotSent(PaymentSuccessMail::class);
});

it('returns a generic error message on unexpected webhook processing failure', function () {
    $payload = [
        'order' => [
            'invoice_number' => $this->order->external_id,
            'amount' => 100000,
        ],
        'transaction' => [
            'status' => 'SUCCESS',
        ],
    ];

    $headers = signDokuWebhook($payload, $this->clientId, $this->secretKey);

    $this->partialMock(DokuService::class, function ($mock): void {
        $mock->shouldReceive('markOrderAsPaid')
            ->once()
            ->andThrow(new RuntimeException('SQLSTATE[HY000]: sensitive internal database detail'));
    });

    $response = $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload);

    $response->assertStatus(500)
        ->assertExactJson([
            'status' => 'error',
            'message' => 'Internal server error',
        ]);

    $this->assertDatabaseHas('payment_webhook_events', [
        'external_id' => $this->order->external_id,
        'status' => 'failed',
    ]);
});
