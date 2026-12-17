<?php

use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\DokuService;
use App\Services\EntitlementService;
use App\Services\GoogleDrivePermissionService;
use App\Support\HtmlSanitizer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

uses(RefreshDatabase::class);

test('product variation hides file_url and file_path in public responses but shows them on admin edit', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'is_active' => true,
    ]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'delivery_type' => 'url',
        'file_path' => 'secret/legacy.zip',
        'file_url' => 'https://drive.google.com/drive/folders/super-secret-folder',
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->missing('featuredProducts.0.variations.0.file_url')
            ->missing('featuredProducts.0.variations.0.file_path')
        );

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->missing('product.variations.0.file_url')
            ->missing('product.variations.0.file_path')
        );

    CartItem::create([
        'user_id' => $admin->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($admin)
        ->get(route('cart.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->missing('cartItems.0.product_variation.file_url')
            ->missing('cartItems.0.product_variation.file_path')
        );

    $this->actingAs($admin)
        ->get(route('admin.products.edit', $product))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('product.variations.0.file_url', 'https://drive.google.com/drive/folders/super-secret-folder')
            ->where('product.variations.0.file_path', 'secret/legacy.zip')
        );
});

test('product show includes ownedEntitlements map only for active entitlements of authenticated user', function () {
    $user = User::factory()->create();
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $ownedVariation = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Owned']);
    $revokedVariation = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Revoked']);

    $order = Order::factory()->create(['user_id' => $user->id, 'status' => 'paid']);

    $activeEntitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $ownedVariation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
    ]);

    Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $revokedVariation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
        'revoked_at' => now(),
    ]);

    $this->actingAs($user)
        ->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('ownedEntitlements', [$ownedVariation->id => $activeEntitlement->id])
        );
});

test('html sanitizer and product updates exclude dangerous markup and future scheduled updates', function () {
    $sanitized = HtmlSanitizer::sanitize('<p onclick="alert(1)">Halo <a href="javascript:alert(1)">klik</a> <a href="https://miguna.id">Aman</a></p><script>evil()</script>');

    expect($sanitized)->not->toContain('<script>')
        ->and($sanitized)->not->toContain('onclick')
        ->and($sanitized)->not->toContain('javascript:')
        ->and($sanitized)->toContain('https://miguna.id');

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('admin.categories.store'), [
        'name' => 'Worksheet Anak',
        'description' => '<p>Belajar seru</p><script>alert(1)</script>',
        'is_active' => true,
    ])->assertRedirect();

    $category = Category::where('name', 'Worksheet Anak')->firstOrFail();
    expect($category->description)->not->toContain('<script>');

    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    $order = Order::factory()->create(['user_id' => $admin->id, 'status' => 'paid']);
    $entitlement = Entitlement::create([
        'user_id' => $admin->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
    ]);

    $publishedUpdate = ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v1.0.0',
        'changelog' => "Rilis aman\n\n<script>alert(1)</script>\n\n[Link](javascript:alert(1))",
        'published_at' => now()->subDay(),
    ]);
    $futureUpdate = ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v2.0.0-draft',
        'changelog' => 'Belum rilis',
        'published_at' => now()->addDays(3),
    ]);

    expect($publishedUpdate->html_changelog)->not->toContain('<script>')
        ->and($publishedUpdate->html_changelog)->not->toContain('javascript:');

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('product.updates', 1)
            ->where('product.updates.0.id', $publishedUpdate->id)
        );

    $this->actingAs($admin)
        ->get(route('member.products.show', $entitlement->id))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('product.updates', 1)
            ->where('product.updates.0.id', $publishedUpdate->id)
        );

    $this->actingAs($admin)
        ->get(route('member.updates.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('updates.data', 1)
            ->where('updates.data.0.id', $publishedUpdate->id)
        );
});

test('doku status sync rejects mismatched order amount', function () {
    Config::set('services.doku.client_id', 'BRN-TEST');
    Config::set('services.doku.secret_key', 'SK-TEST');

    $order = Order::factory()->create([
        'status' => 'pending',
        'total_amount' => 150000,
        'external_id' => 'DIGIPROD-MISMATCH-1',
    ]);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-MISMATCH-1' => Http::response([
            'order' => ['amount' => 5000],
            'transaction' => ['status' => 'SUCCESS'],
            'channel' => ['id' => 'QRIS'],
        ], 200),
    ]);

    app(DokuService::class)->syncStatus($order);

    expect($order->fresh()->status)->toBe('pending')
        ->and(Entitlement::where('order_id', $order->id)->exists())->toBeFalse();
});

test('license issuance, verification binding, revocation, and guest order merge work end-to-end', function () {
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
        'requires_license_key' => true,
        'max_activations' => 2,
    ]);

    $guestOrder = Order::factory()->create([
        'user_id' => null,
        'customer_email' => 'buyer@example.com',
        'total_amount' => 100000,
        'status' => 'pending',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $guestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 100000,
    ]);

    app(DokuService::class)->markOrderAsPaid($guestOrder, 'QRIS');

    $license = License::where('order_item_id', $item->id)->firstOrFail();
    expect($license->license_key)->toStartWith('MGN-')
        ->and($license->max_activations)->toBe(2)
        ->and($license->is_active)->toBeTrue()
        ->and($license->activations_count)->toBe(0);

    // 1st instance binding succeeds
    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-id-001',
    ])->assertOk()->assertJson([
        'valid' => true,
        'activations_used' => 1,
        'max_activations' => 2,
    ]);

    // Repeating same instance does not consume extra activation slot
    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-id-001',
    ])->assertOk()->assertJson([
        'valid' => true,
        'activations_used' => 1,
    ]);

    // 2nd instance succeeds
    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-id-002',
    ])->assertOk()->assertJson([
        'valid' => true,
        'activations_used' => 2,
    ]);

    // 3rd instance hits max activations limit
    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-id-003',
    ])->assertStatus(403)->assertJson(['valid' => false]);

    // Merging guest order into member account attaches license & entitlement
    $member = User::factory()->create(['email' => 'buyer@example.com']);
    app(EntitlementService::class)->mergeGuestOrders($member);

    $license->refresh();
    expect($license->user_id)->toBe($member->id)
        ->and($license->entitlement_id)->not->toBeNull();

    // Admin resets activations and toggles license status
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('admin.licenses.reset-activations', $license))->assertRedirect();
    expect($license->fresh()->activations_count)->toBe(0);

    $this->actingAs($admin)->patch(route('admin.licenses.toggle', $license))->assertRedirect();
    expect($license->fresh()->is_active)->toBeFalse();

    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-id-004',
    ])->assertStatus(403)->assertJson(['valid' => false]);
});

test('gdrive restricted checkout saves google_email, grants permission via job, and revokes on entitlement toggle', function () {
    Queue::fake();

    $user = User::factory()->create(['email' => 'miguna-user@example.com']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'delivery_type' => 'url',
        'platform_type' => 'gdrive',
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp',
    ]);

    CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($user)->post(route('checkout.store'), [
        'google_email' => 'Pembeli.Gmail@gmail.com',
    ])->assertRedirect();

    $order = Order::where('user_id', $user->id)->firstOrFail();
    expect($order->google_email)->toBe('pembeli.gmail@gmail.com');

    Queue::assertPushed(GrantGoogleDriveAccessJob::class, fn ($job) => $job->orderId === $order->id);

    $mockDrive = Mockery::mock(GoogleDrivePermissionService::class);
    $mockDrive->shouldReceive('grantReaderAccess')
        ->once()
        ->with('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp', 'pembeli.gmail@gmail.com')
        ->andReturn('perm-xyz-999');

    (new GrantGoogleDriveAccessJob($order->id))->handle($mockDrive);

    $item = $order->items()->firstOrFail();
    $entitlement = Entitlement::where('order_id', $order->id)->firstOrFail();

    expect($item->fresh()->drive_permission_id)->toBe('perm-xyz-999')
        ->and($item->fresh()->drive_access_email)->toBe('pembeli.gmail@gmail.com')
        ->and($entitlement->fresh()->drive_permission_id)->toBe('perm-xyz-999')
        ->and($entitlement->fresh()->drive_access_email)->toBe('pembeli.gmail@gmail.com');

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->patch(route('admin.entitlements.toggle', $entitlement))->assertRedirect();

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, function ($job) {
        return $job->fileUrl === 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp'
            && $job->permissionId === 'perm-xyz-999';
    });

    $this->actingAs($admin)->post(route('admin.orders.sync-drive', $order))->assertRedirect();
    Queue::assertPushed(GrantGoogleDriveAccessJob::class, fn ($job) => $job->orderId === $order->id);
});

test('ip anomaly detection flags order items and entitlements when distinct 24h ips reach threshold', function () {
    Config::set('services.security.suspicious_ip_threshold', 3);

    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'delivery_type' => 'url',
        'file_url' => 'https://docs.google.com/spreadsheets/d/demo-sheet/copy',
    ]);

    $order = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'paid',
        'access_token' => 'anomaly-token-123',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    $entitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
    ]);

    foreach (['198.51.100.1', '198.51.100.2'] as $ip) {
        $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->actingAs($user)
            ->get(route('member.products.download', $entitlement->id))
            ->assertRedirect('https://docs.google.com/spreadsheets/d/demo-sheet/copy');
    }

    expect($entitlement->fresh()->suspicious_flagged_at)->toBeNull()
        ->and($entitlement->fresh()->download_count)->toBe(2);

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.3'])
        ->actingAs($user)
        ->get(route('member.products.download', $entitlement->id))
        ->assertRedirect('https://docs.google.com/spreadsheets/d/demo-sheet/copy');

    expect($entitlement->fresh()->suspicious_flagged_at)->not->toBeNull()
        ->and($entitlement->fresh()->download_count)->toBe(3);

    foreach (['203.0.113.10', '203.0.113.11', '203.0.113.12'] as $guestIp) {
        $this->withServerVariables(['REMOTE_ADDR' => $guestIp])
            ->get(route('guest.download', [
                'order' => $order->id,
                'item' => $item->id,
                'token' => 'anomaly-token-123',
            ]))
            ->assertRedirect('https://docs.google.com/spreadsheets/d/demo-sheet/copy');
    }

    expect($item->fresh()->suspicious_flagged_at)->not->toBeNull()
        ->and($item->fresh()->download_count)->toBe(3);
});

test('license verify rejects mismatched product_id, supports api deactivation, and allows member self-unbind', function () {
    $member = User::factory()->create(['role' => 'member']);
    $otherMember = User::factory()->create(['role' => 'member']);
    $product = Product::factory()->create(['is_active' => true]);
    $otherProduct = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
        'requires_license_key' => true,
        'max_activations' => 2,
    ]);

    $order = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'pending',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 100000,
    ]);

    app(DokuService::class)->markOrderAsPaid($order, 'QRIS');
    $license = License::where('order_item_id', $item->id)->firstOrFail();

    // Reject mismatched product_id
    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-A',
        'product_id' => $otherProduct->id,
    ])->assertStatus(403)->assertJson(['valid' => false]);

    // Verify with matching product_id
    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-A',
        'product_id' => $product->id,
    ])->assertOk()->assertJson(['valid' => true, 'activations_used' => 1]);

    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-B',
        'product_id' => $product->id,
    ])->assertOk()->assertJson(['valid' => true, 'activations_used' => 2]);

    // API deactivate removes sheet-A
    $this->postJson(route('api.licenses.deactivate'), [
        'license_key' => $license->license_key,
        'instance_id' => 'sheet-A',
        'product_id' => $product->id,
    ])->assertOk()->assertJson(['valid' => true, 'activations_used' => 1]);

    expect($license->fresh()->bound_instances)->toBe(['sheet-B']);

    // Other member cannot unbind
    $this->actingAs($otherMember)
        ->delete(route('member.licenses.unbind', $license), ['instance_id' => 'sheet-B'])
        ->assertNotFound();

    // Owner member can unbind sheet-B
    $this->actingAs($member)
        ->delete(route('member.licenses.unbind', $license), ['instance_id' => 'sheet-B'])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($license->fresh()->bound_instances)->toBe([]);
});

test('guest buyer can unbind license instance with valid access token', function () {
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
        'requires_license_key' => true,
        'max_activations' => 2,
    ]);

    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'pending',
        'access_token' => 'guest-token-999',
        'customer_email' => 'guest@example.com',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 100000,
    ]);

    app(DokuService::class)->markOrderAsPaid($order, 'QRIS');
    $license = License::where('order_item_id', $item->id)->firstOrFail();

    $this->postJson(route('api.licenses.verify'), [
        'license_key' => $license->license_key,
        'instance_id' => 'guest-sheet-1',
        'product_id' => $product->id,
    ])->assertOk();

    // Invalid token rejected
    $this->delete(route('checkout.licenses.unbind', [
        'order' => $order->id,
        'license' => $license->id,
        'token' => 'wrong-token',
    ]), ['instance_id' => 'guest-sheet-1'])->assertForbidden();

    // Valid token unbinds instance
    $this->delete(route('checkout.licenses.unbind', [
        'order' => $order->id,
        'license' => $license->id,
        'token' => 'guest-token-999',
    ]), ['instance_id' => 'guest-sheet-1'])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($license->fresh()->bound_instances)->toBe([]);
});
