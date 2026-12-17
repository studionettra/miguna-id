<?php

use App\Mail\OrderPendingMail;
use App\Mail\PaymentSuccessMail;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;

uses(RefreshDatabase::class);

test('track order page renders successfully', function () {
    $this->get(route('orders.track'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('Orders/Track'));
});

test('track order resends paid email with access link and invoice when order matches', function () {
    Mail::fake();

    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 75000]);

    $order = Order::factory()->create([
        'user_id' => null,
        'order_number' => 'ORD-TRACK123',
        'customer_name' => 'Tamu Pembeli',
        'customer_email' => 'tamu@example.com',
        'status' => 'paid',
        'paid_at' => now(),
        'access_token' => null,
    ]);

    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 75000,
    ]);

    $this->post(route('orders.track.lookup'), [
        'order_number' => 'ord-track123',
        'email' => 'TAMU@example.com',
    ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($order->fresh()->access_token)->not->toBeNull();

    Mail::assertSent(PaymentSuccessMail::class, fn ($mail) => $mail->hasTo('tamu@example.com'));
});

test('track order resends pending payment email for unpaid pending orders', function () {
    Mail::fake();

    $order = Order::factory()->create([
        'user_id' => null,
        'order_number' => 'ORD-PENDING99',
        'customer_email' => 'pending@example.com',
        'status' => 'pending',
        'external_id' => null,
        'payment_url' => 'https://sandbox.doku.com/checkout/link/pending99',
    ]);

    $this->post(route('orders.track.lookup'), [
        'order_number' => 'ORD-PENDING99',
        'email' => 'pending@example.com',
    ])
        ->assertRedirect()
        ->assertSessionHas('success');

    Mail::assertSent(OrderPendingMail::class, fn ($mail) => $mail->hasTo('pending@example.com'));
});

test('track order returns identical neutral message when no order matches and enforces rate limiting', function () {
    Mail::fake();

    for ($i = 0; $i < 5; $i++) {
        $this->post(route('orders.track.lookup'), [
            'order_number' => 'ORD-UNKNOWN-'.$i,
            'email' => 'nobody@example.com',
        ])
            ->assertRedirect()
            ->assertSessionHas('success');
    }

    Mail::assertNothingSent();

    $this->post(route('orders.track.lookup'), [
        'order_number' => 'ORD-UNKNOWN-6',
        'email' => 'nobody@example.com',
    ])->assertTooManyRequests();
});
