<?php

use App\Jobs\SendProductUpdateNotification;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Models\User;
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
