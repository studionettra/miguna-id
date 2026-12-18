<?php

use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Jobs\SendProductUpdateNotification;
use App\Mail\ProductUpdatedEmail;
use App\Models\AdminAlert;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CartPricingService;
use App\Services\DokuService;
use App\Services\EntitlementService;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

test('doku markOrderAsPaid blocks late activation on closed orders and raises admin alert', function () {
    $user = User::factory()->create();
    $order = Order::factory()->create([
        'user_id' => $user->id,
        'status' => 'expired',
        'external_id' => 'DIGIPROD-CLOSED-1',
    ]);

    app(DokuService::class)->markOrderAsPaid($order, 'QRIS');

    expect($order->fresh()->status)->toBe('expired')
        ->and(AdminAlert::where('type', 'late_payment_closed_order')->count())->toBe(1);
});

test('doku syncStatus keeps pending order pending when transaction status is FAILED', function () {
    Config::set('services.doku.client_id', 'BRN-TEST');
    Config::set('services.doku.secret_key', 'SK-TEST');

    $order = Order::factory()->create([
        'status' => 'pending',
        'external_id' => 'DIGIPROD-FAILED-SYNC',
    ]);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-FAILED-SYNC' => Http::response([
            'order' => ['status' => 'ORDER_GENERATED'],
            'transaction' => ['status' => 'FAILED'],
        ], 200),
    ]);

    app(DokuService::class)->syncStatus($order);

    expect($order->fresh()->status)->toBe('pending');
});

test('doku webhook records ignored and not_found statuses accurately', function () {
    Config::set('services.doku.client_id', 'BRN-TEST');
    Config::set('services.doku.secret_key', 'SK-TEST');

    $missingPayload = [
        'order' => ['invoice_number' => 'DIGIPROD-MISSING-999', 'amount' => 100000],
        'transaction' => ['status' => 'SUCCESS'],
    ];
    $rawBody = json_encode($missingPayload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $requestId = 'req-missing-1';
    $timestamp = now('UTC')->format('Y-m-d\TH:i:s\Z');
    $sig = app(DokuService::class)->generateSignature('BRN-TEST', $requestId, $timestamp, '/webhook/doku', 'SK-TEST', $rawBody);

    $this->withHeaders([
        'Client-Id' => 'BRN-TEST',
        'Request-Id' => $requestId,
        'Request-Timestamp' => $timestamp,
        'Signature' => $sig,
    ])->postJson(route('webhook.doku'), $missingPayload)->assertNotFound();

    expect(PaymentWebhookEvent::where('external_id', 'DIGIPROD-MISSING-999')->value('status'))
        ->toBe('not_found');
});

test('member drive email reassignment dispatches revoke job and preserves order_id on manual grant', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member', 'email' => 'lama@example.com']);
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/drive/folders/1TestFolderId',
    ]);
    $order = Order::factory()->create(['user_id' => $member->id, 'status' => 'paid']);

    $entitlement = app(EntitlementService::class)->grant($member->id, $product->id, $variation->id, $order->id);
    $entitlement->update([
        'drive_access_email' => 'lama@example.com',
        'drive_permission_id' => 'perm-old-123',
    ]);

    $this->actingAs($admin)
        ->post(route('admin.members.entitlements.store', $member), [
            'product_id' => $product->id,
            'product_variation_id' => $variation->id,
            'google_email' => 'baru@gmail.com',
        ])
        ->assertRedirect();

    $fresh = $entitlement->fresh();
    expect($fresh->order_id)->toBe($order->id)
        ->and($fresh->drive_access_email)->toBe('baru@gmail.com')
        ->and($fresh->drive_permission_id)->toBeNull();

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, fn ($job) => $job->permissionId === 'perm-old-123');
});

test('cart pricing service evaluates bundles strictly by matching bundle_id', function () {
    $user = User::factory()->create();
    $product1 = Product::factory()->create(['is_active' => true]);
    $product2 = Product::factory()->create(['is_active' => true]);

    $var1 = ProductVariation::factory()->create(['product_id' => $product1->id, 'price' => 100000, 'is_active' => true]);
    $var2 = ProductVariation::factory()->create(['product_id' => $product2->id, 'price' => 200000, 'is_active' => true]);

    $bundle = ProductBundle::create([
        'name' => 'Paket Uji',
        'slug' => 'paket-uji',
        'discount_percentage' => 25,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$product1->id, $product2->id]);

    $item1 = CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product1->id,
        'product_variation_id' => $var1->id,
        'bundle_id' => $bundle->id,
        'quantity' => 1,
    ]);
    $item2 = CartItem::create([
        'user_id' => $user->id,
        'product_id' => $product2->id,
        'product_variation_id' => $var2->id,
        'bundle_id' => null,
        'quantity' => 1,
    ]);

    $evaluation = app(CartPricingService::class)->evaluateCart(
        CartItem::where('user_id', $user->id)->get()
    );

    expect($evaluation['subtotal'])->toBe(300000.0)
        ->and($evaluation['item_prices'][$item1->id]['bundle_id'])->toBeNull();
});

test('admin product update without published_at defaults published_at to now so notified updates are visible', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();

    $this->actingAs($admin)->post(route('admin.product-updates.store'), [
        'product_id' => $product->id,
        'version' => '3.0.0',
        'changelog' => '- Major release',
        'notify_users' => true,
        'published_at' => null,
    ])->assertRedirect(route('admin.product-updates.index'));

    $update = ProductUpdate::where('version', '3.0.0')->firstOrFail();

    expect($update->published_at)->not->toBeNull()
        ->and($update->is_notified)->toBeTrue()
        ->and(ProductUpdate::published()->whereKey($update->id)->exists())->toBeTrue();

    Queue::assertPushed(SendProductUpdateNotification::class);
});

test('admin update product rejects foreign variation ids and non-http urls', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $productA = Product::factory()->create(['category_id' => $category->id]);
    $productB = Product::factory()->create(['category_id' => $category->id]);
    $variationA = ProductVariation::factory()->create(['product_id' => $productA->id]);
    $variationB = ProductVariation::factory()->create(['product_id' => $productB->id]);

    $this->actingAs($admin)->put(route('admin.products.update', $productA), [
        'title' => 'Updated Product A',
        'category_id' => $category->id,
        'demo_url' => 'javascript:alert(1)',
        'variations' => [
            [
                'id' => $variationB->id,
                'name' => 'Basic',
                'price' => 50000,
                'file_url' => 'ftp://example.com/file.zip',
            ],
        ],
    ])->assertSessionHasErrors(['demo_url', 'variations.0.id', 'variations.0.file_url']);

    expect($variationA->fresh())->not->toBeNull();
});

test('admin settings handles invalid flash_sale_ends_at gracefully and validates date on update', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    SiteSetting::set('flash_sale_ends_at', 'not-a-valid-date');

    $this->actingAs($admin)
        ->get(route('admin.settings.index'))
        ->assertOk();

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'flash_sale_ends_at' => 'not-a-valid-date',
    ])->assertSessionHasErrors('flash_sale_ends_at');
});

test('admin bundle validates normalized slug uniqueness instead of crashing with database error', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $product1 = Product::factory()->create(['is_active' => true]);
    $product2 = Product::factory()->create(['is_active' => true]);

    ProductBundle::create([
        'name' => 'Paket Satu',
        'slug' => 'paket-sama',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);

    $this->actingAs($admin)->post(route('admin.bundles.store'), [
        'name' => 'Paket Dua',
        'slug' => 'Paket Sama!',
        'discount_percentage' => 20,
        'product_ids' => [$product1->id, $product2->id],
    ])->assertSessionHasErrors('slug');
});

test('admin orders handles array search input without 500 and neutralizes csv formulas', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    Order::factory()->create([
        'customer_name' => '=CMD()',
        'customer_email' => 'csv@example.com',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.orders.index', ['search' => ['array-val']]))
        ->assertOk();

    $csvResponse = $this->actingAs($admin)->get(route('admin.orders.export'));
    $csvResponse->assertOk();
    expect($csvResponse->streamedContent())->toContain("'=CMD()");
});

test('api routes receive json error response rather than inertia html', function () {
    $this->postJson('/api/non-existent-endpoint')
        ->assertNotFound()
        ->assertJsonStructure(['message']);
});

test('user role is not mass assignable via fill or create', function () {
    $user = new User([
        'name' => 'Attacker',
        'email' => 'attacker@example.com',
        'password' => 'secret',
        'role' => 'admin',
    ]);

    expect($user->role)->toBeNull();
});

test('order success email and product updated email render safely with edge case inputs', function () {
    $user = User::factory()->make(['name' => 'Budi']);
    $order = Order::factory()->create([
        'order_number' => 'ORD-SAFE-1',
        'total_amount' => 200000,
        'payment_method' => 'qris',
    ]);
    $item = new OrderItem([
        'price' => 100000,
        'quantity' => 2,
    ]);
    $order->setRelation('items', collect([$item]));

    $successHtml = view('emails.orders.success', compact('order', 'user'))->render();

    expect($successHtml)
        ->toContain('Produk Digital')
        ->toContain('200.000');

    $member = User::factory()->create(['name' => 'Budi']);
    $product = Product::factory()->create(['title' => 'Template Pro']);
    $update = ProductUpdate::factory()->create([
        'product_id' => $product->id,
        'version' => '1.1.0',
        'changelog' => '<script>alert(1)</script> Rilis baru [link](javascript:alert(1))',
        'email_message' => 'Ada pembaruan.',
    ]);

    $updateHtml = (new ProductUpdatedEmail($update, $member))->render();

    expect($updateHtml)
        ->not->toContain('<script>')
        ->not->toContain('javascript:');
});

test('public, member, and admin endpoints ignore array query parameters without 500 errors', function () {
    $member = User::factory()->create(['role' => 'member']);
    $admin = User::factory()->create(['role' => 'admin']);

    $this->get('/products?search[]=foo&category[]=bar&min_price[]=100&max_price[]=abc&min_rating[]=5&sort[]=latest')
        ->assertOk();

    $this->getJson('/search/suggestions?q[]=lar')
        ->assertOk()
        ->assertExactJson([
            'products' => [],
            'articles' => [],
        ]);

    $this->get('/articles?search[]=foo&category[]=bar')
        ->assertOk();

    $this->actingAs($member)
        ->get('/member/orders?search[]=ord&status[]=paid')
        ->assertOk();

    $this->actingAs($member)
        ->get('/member/products?search[]=tpl&category[]=cat')
        ->assertOk();

    $this->actingAs($admin)
        ->get('/admin/products?search[]=foo&category_id[]=1&status[]=active&featured[]=1')
        ->assertOk();

    $this->actingAs($admin)
        ->get('/admin/coupons?search[]=promo')
        ->assertOk();

    $this->actingAs($admin)
        ->get('/admin/dashboard?range[]=30d&start_date[]=2026-01-01&end_date[]=2026-01-31')
        ->assertOk();
});

test('doku webhook deduplicates duplicate Request-Id deliveries', function () {
    Queue::fake();
    Config::set('services.doku.client_id', 'BRN-TEST');
    Config::set('services.doku.secret_key', 'SK-TEST');

    $order = Order::factory()->create([
        'status' => 'pending',
        'total_amount' => 100000,
        'external_id' => 'DIGIPROD-DEDUP-1',
    ]);

    $payload = [
        'order' => ['invoice_number' => 'DIGIPROD-DEDUP-1', 'amount' => 100000],
        'transaction' => ['status' => 'EXPIRED'],
    ];
    $rawBody = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $requestId = 'req-dedup-unique-1';
    $timestamp = now('UTC')->format('Y-m-d\TH:i:s\Z');
    $sig = app(DokuService::class)->generateSignature('BRN-TEST', $requestId, $timestamp, '/webhook/doku', 'SK-TEST', $rawBody);

    $headers = [
        'Client-Id' => 'BRN-TEST',
        'Request-Id' => $requestId,
        'Request-Timestamp' => $timestamp,
        'Signature' => $sig,
    ];

    $this->withHeaders($headers)->postJson(route('webhook.doku'), $payload)->assertOk();
    $this->withHeaders($headers)
        ->postJson(route('webhook.doku'), $payload)
        ->assertOk()
        ->assertJson(['message' => 'Duplicate request ignored']);

    expect($order->fresh()->status)->toBe('expired')
        ->and(PaymentWebhookEvent::where('request_id', $requestId)->count())->toBe(1);
});
