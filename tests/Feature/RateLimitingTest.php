<?php

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;

uses(RefreshDatabase::class);

test('coupon validation endpoint enforces rate limiting', function () {
    for ($i = 0; $i < 15; $i++) {
        $this->postJson(route('coupon.validate'), [
            'coupon_code' => 'INVALID'.$i,
            'subtotal' => 100000,
        ])->assertStatus(422);
    }

    $this->postJson(route('coupon.validate'), [
        'coupon_code' => 'INVALID16',
        'subtotal' => 100000,
    ])->assertTooManyRequests();
});

test('checkout endpoint enforces rate limiting', function () {
    for ($i = 0; $i < 10; $i++) {
        $this->post(route('checkout.store'), [
            'customer_name' => 'Guest',
            'customer_email' => 'guest@example.com',
            'customer_phone' => '081234567890',
        ]);
    }

    $this->post(route('checkout.store'), [
        'customer_name' => 'Guest',
        'customer_email' => 'guest@example.com',
        'customer_phone' => '081234567890',
    ])->assertTooManyRequests();
});

test('guest download endpoint enforces rate limiting', function () {
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'delivery_type' => 'file',
        'file_path' => null,
    ]);
    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now(),
        'access_token' => 'rate-limit-token',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    for ($i = 0; $i < 20; $i++) {
        $this->get(route('guest.download', [
            'order' => $order->id,
            'item' => $item->id,
            'token' => 'rate-limit-token',
        ]))->assertRedirect();
    }

    $this->get(route('guest.download', [
        'order' => $order->id,
        'item' => $item->id,
        'token' => 'rate-limit-token',
    ]))->assertTooManyRequests();
});

test('guest checkout validates turnstile token when required outside testing environment', function () {
    Config::set('services.turnstile.secret_key', 'test-turnstile-secret');
    app()->detectEnvironment(fn () => 'production');

    try {
        $this->withoutMiddleware([PreventRequestForgery::class, ValidateCsrfToken::class])
            ->post(route('checkout.store'), [
                'customer_name' => 'Guest Buyer',
                'customer_email' => 'guest@example.com',
                'customer_phone' => '081234567890',
            ])
            ->assertSessionHasErrors('cf-turnstile-response');
    } finally {
        app()->detectEnvironment(fn () => 'testing');
    }
});
