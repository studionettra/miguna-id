<?php

use App\Jobs\SendProductUpdateNotification;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Queue;

test('admin can view product updates list', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();
    ProductUpdate::factory()->count(3)->create(['product_id' => $product->id]);

    $response = $this->actingAs($admin)->get(route('admin.product-updates.index'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('Admin/ProductUpdates/Index')
        ->has('updates.data', 3)
    );
});

test('admin can create a product update without notifying users', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();

    $response = $this->actingAs($admin)->post(route('admin.product-updates.store'), [
        'product_id' => $product->id,
        'version' => '2.0.0',
        'changelog' => '- Added feature A',
        'notify_users' => false,
    ]);

    $response->assertRedirect(route('admin.product-updates.index'));

    $this->assertDatabaseHas('product_updates', [
        'product_id' => $product->id,
        'version' => '2.0.0',
        'is_notified' => false,
    ]);

    Queue::assertNotPushed(SendProductUpdateNotification::class);
});

test('admin can create a product update and notify users', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();

    $response = $this->actingAs($admin)->post(route('admin.product-updates.store'), [
        'product_id' => $product->id,
        'version' => '2.1.0',
        'changelog' => '- Added feature B',
        'notify_users' => true,
    ]);

    $response->assertRedirect(route('admin.product-updates.index'));

    $this->assertDatabaseHas('product_updates', [
        'product_id' => $product->id,
        'version' => '2.1.0',
        'is_notified' => true,
    ]);

    Queue::assertPushed(SendProductUpdateNotification::class);
});

test('admin can delete a product update', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();
    $update = ProductUpdate::factory()->create(['product_id' => $product->id]);

    $response = $this->actingAs($admin)->delete(route('admin.product-updates.destroy', $update));

    $response->assertRedirect(route('admin.product-updates.index'));
    $this->assertModelMissing($update);
});

test('scheduled product update waits until published_at and is dispatched by command', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();

    $this->actingAs($admin)->post(route('admin.product-updates.store'), [
        'product_id' => $product->id,
        'version' => '3.0.0',
        'changelog' => '- Scheduled release',
        'notify_users' => true,
        'published_at' => now()->addHour()->toDateTimeString(),
    ])->assertRedirect(route('admin.product-updates.index'));

    $update = ProductUpdate::query()->where('version', '3.0.0')->firstOrFail();
    expect($update->is_notified)->toBeFalse();
    Queue::assertNotPushed(SendProductUpdateNotification::class);

    // Command sebelum waktu rilis belum mengirim apa pun
    $this->artisan('updates:dispatch-scheduled')->assertExitCode(0);
    Queue::assertNotPushed(SendProductUpdateNotification::class);

    // Setelah waktu rilis tiba, command mengirim notifikasi sekali saja
    $update->update(['published_at' => now()->subMinute()]);

    $this->artisan('updates:dispatch-scheduled')->assertExitCode(0);
    Queue::assertPushed(SendProductUpdateNotification::class, 1);

    $update->refresh();
    expect($update->is_notified)->toBeTrue();

    // Pemanggilan ulang bersifat idempoten
    $this->artisan('updates:dispatch-scheduled')->assertExitCode(0);
    Queue::assertPushed(SendProductUpdateNotification::class, 1);
});

test('admin can filter product updates by search, product, and notification status', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $productA = Product::factory()->create(['title' => 'Kasir Sheet']);
    $productB = Product::factory()->create(['title' => 'Planner Notion']);

    ProductUpdate::factory()->create([
        'product_id' => $productA->id,
        'version' => '1.2.0',
        'is_notified' => true,
    ]);
    ProductUpdate::factory()->create([
        'product_id' => $productB->id,
        'version' => '2.0.0',
        'is_notified' => false,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.product-updates.index', [
            'search' => '1.2',
            'product_id' => $productA->id,
            'notified' => '1',
        ]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/ProductUpdates/Index')
            ->has('updates.data', 1)
            ->where('updates.data.0.version', '1.2.0')
        );
});

test('product update with local timezone offset is normalized to utc and appears immediately on product page', function () {
    $this->travelTo(Carbon::parse('2026-12-27 01:35:00', 'UTC'));

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create(['is_active' => true]);

    // 08:30 WIB (+07:00) == 01:30 UTC (5 minutes ago, must be immediately published)
    $this->actingAs($admin)->post(route('admin.product-updates.store'), [
        'product_id' => $product->id,
        'version' => '1.0.5',
        'changelog' => '- Perbaikan tampilan',
        'notify_users' => false,
        'published_at' => '2026-12-27T08:30:00+07:00',
    ])->assertRedirect(route('admin.product-updates.index'));

    $update = ProductUpdate::query()->where('version', '1.0.5')->firstOrFail();
    expect($update->published_at?->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-27 01:30:00');

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('product.updates', 1)
            ->where('product.updates.0.version', '1.0.5')
        );

    // Editing with ISO UTC string keeps the exact same instant (no +7h drift)
    $this->actingAs($admin)->put(route('admin.product-updates.update', $update), [
        'product_id' => $product->id,
        'version' => '1.0.5',
        'changelog' => '- Perbaikan tampilan diperbarui',
        'notify_users' => false,
        'published_at' => '2026-12-27T01:30:00.000Z',
    ])->assertRedirect(route('admin.product-updates.index'));

    $update->refresh();
    expect($update->published_at?->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-27 01:30:00');
});

test('coupon validity dates and flash sale end date normalize timezone offsets to utc', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.coupons.store'), [
        'code' => 'TZTEST',
        'discount_type' => 'fixed',
        'discount_amount' => 10000,
        'is_active' => true,
        'applies_to' => 'all',
        'valid_from' => '2026-12-27T08:00:00+07:00',
        'valid_until' => '2026-12-31T00:00:00+07:00',
    ])->assertRedirect(route('admin.coupons.index'));

    $coupon = Coupon::query()->where('code', 'TZTEST')->firstOrFail();
    expect($coupon->valid_from?->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-27 01:00:00')
        ->and($coupon->valid_until?->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-30 17:00:00');

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_ends_at' => '2026-12-31T00:00:00+07:00',
    ])->assertRedirect();

    expect(Carbon::parse((string) SiteSetting::get('flash_sale_ends_at'))->utc()->format('Y-m-d H:i:s'))
        ->toBe('2026-12-30 17:00:00');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.flash_sale_ends_at', '2026-12-30T17:00:00+00:00')
        );
});
