<?php

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariation;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;

test('guest can download within 24 hours of payment', function () {
    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subHours(10), // 10 hours ago
    ]);
    $variation = ProductVariation::factory()->create(['delivery_type' => 'url', 'file_url' => 'https://example.com/file']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_variation_id' => $variation->id,
    ]);

    $response = $this->get(route('guest.download', [
        'order' => $order->id,
        'item' => $item->id,
        'token' => $order->access_token,
    ]));

    $response->assertRedirect('https://example.com/file');

    expect($item->fresh()->download_count)->toBe(1);
    $this->assertDatabaseHas('downloads', [
        'order_item_id' => $item->id,
    ]);
});

test('guest url delivery remains unlimited beyond 5 accesses while logging every access', function () {
    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subHours(2),
    ]);
    $variation = ProductVariation::factory()->create([
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/unlimited-link',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_variation_id' => $variation->id,
        'download_count' => 7,
    ]);

    $response = $this->get(route('guest.download', [
        'order' => $order->id,
        'item' => $item->id,
        'token' => $order->access_token,
    ]));

    $response->assertRedirect('https://example.com/unlimited-link');
    expect($item->fresh()->download_count)->toBe(8);
    $this->assertDatabaseHas('downloads', [
        'order_item_id' => $item->id,
    ]);
});

test('guest cannot download after 24 hours of payment', function () {
    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subHours(25), // 25 hours ago
    ]);
    $variation = ProductVariation::factory()->create(['delivery_type' => 'url', 'file_url' => 'https://example.com/file']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_variation_id' => $variation->id,
    ]);

    $response = $this->get(route('guest.download', [
        'order' => $order->id,
        'item' => $item->id,
        'token' => $order->access_token,
    ]));

    // It should redirect back with an error
    $response->assertRedirect();
    $response->assertSessionHas('error');
});

test('guest download handles google drive failure gracefully without incrementing download count', function () {
    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subHour(),
    ]);
    $variation = ProductVariation::factory()->create([
        'delivery_type' => 'file',
        'file_path' => 'gdrive-broken-file-id',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_variation_id' => $variation->id,
        'download_count' => 0,
    ]);

    $failingDisk = Mockery::mock(Filesystem::class);
    $failingDisk->shouldReceive('exists')->andThrow(new RuntimeException('Google Drive unavailable'));

    Storage::set('google', $failingDisk);

    $response = $this->get(route('guest.download', [
        'order' => $order->id,
        'item' => $item->id,
        'token' => $order->access_token,
    ]));

    $response->assertRedirect()
        ->assertSessionHas('error', 'Terjadi kesalahan saat mengakses berkas produk. Silakan coba lagi.');

    expect($item->fresh()->download_count)->toBe(0);
});

test('checkout status exposes guestAccessExpired state after 24 hours for guest orders and redacts PII', function () {
    $expiredOrder = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subHours(25),
    ]);

    $this->followingRedirects()->get(route('checkout.status', [
        'order' => $expiredOrder->id,
        'token' => $expiredOrder->access_token,
    ]))->assertOk()->assertInertia(fn ($page) => $page
        ->where('guestAccessExpired', true)
        ->missing('order.customer_email')
        ->missing('order.customer_phone')
    );
});
