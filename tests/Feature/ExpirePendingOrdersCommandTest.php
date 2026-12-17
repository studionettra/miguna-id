<?php

use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\CouponService;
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
});

it('expires stale pending orders and releases coupon usage when still unpaid', function () {
    $user = User::factory()->create();
    $coupon = Coupon::factory()->create([
        'discount_type' => 'fixed',
        'discount_amount' => 10000,
        'max_uses' => 5,
        'used_count' => 0,
    ]);

    $staleOrder = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'pending',
        'external_id' => 'DIGIPROD-STALE-1',
        'created_at' => now()->subMinutes(70),
    ]);
    app(CouponService::class)->recordUsage($coupon, $user->id, $staleOrder->id);

    $freshOrder = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'pending',
        'external_id' => 'DIGIPROD-FRESH-1',
        'created_at' => now()->subMinutes(10),
    ]);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-STALE-1' => Http::response([
            'order' => ['status' => 'ORDER_GENERATED'],
            'transaction' => ['status' => 'PENDING'],
        ], 200),
    ]);

    $this->artisan('orders:expire-pending')->assertExitCode(0);

    expect($staleOrder->fresh()->status)->toBe('expired')
        ->and($freshOrder->fresh()->status)->toBe('pending')
        ->and($coupon->fresh()->used_count)->toBe(0);
});

it('marks stale pending order as paid instead of failed if DOKU reports SUCCESS', function () {
    Mail::fake();

    $user = User::factory()->create();
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000]);

    $order = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'pending',
        'external_id' => 'DIGIPROD-PAID-LATE-1',
        'created_at' => now()->subMinutes(80),
    ]);

    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
    ]);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-PAID-LATE-1' => Http::response([
            'order' => ['status' => 'ORDER_GENERATED'],
            'transaction' => ['status' => 'SUCCESS'],
            'channel' => ['id' => 'QRIS'],
        ], 200),
    ]);

    $this->artisan('orders:expire-pending')->assertExitCode(0);

    expect($order->fresh()->status)->toBe('paid')
        ->and($order->fresh()->payment_method)->toBe('QRIS');

    $this->assertDatabaseHas('entitlements', [
        'user_id' => $user->id,
        'product_id' => $product->id,
        'order_id' => $order->id,
    ]);
});
