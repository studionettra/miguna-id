<?php

use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\CouponService;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;

test('admin can view orders list', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    Order::factory()->count(3)->create();

    $response = $this->actingAs($admin)->get(route('admin.orders.index'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('Admin/Orders/Index')
        ->has('orders.data', 3)
    );
});

test('non-admin cannot view orders list', function () {
    $user = User::factory()->create();
    Order::factory()->count(3)->create();

    $response = $this->actingAs($user)->get(route('admin.orders.index'));

    $response->assertRedirect(route('member.dashboard'));
});

test('admin can filter orders by status', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    Order::factory()->count(2)->create(['status' => 'paid']);
    Order::factory()->count(3)->create(['status' => 'pending']);

    $response = $this->actingAs($admin)->get(route('admin.orders.index', ['status' => 'paid']));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('Admin/Orders/Index')
        ->has('orders.data', 2)
    );
});

test('admin can view order details', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $order = Order::factory()->create();

    $response = $this->actingAs($admin)->get(route('admin.orders.show', $order));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('Admin/Orders/Show')
        ->has('order.id')
    );
});

test('admin can sync DOKU status, mark order paid, cancel order with coupon release, resend notifications, and reset guest downloads', function () {
    Mail::fake();
    Config::set('services.doku.client_id', 'BRN-TEST-123');
    Config::set('services.doku.secret_key', 'SK-test-secret');
    Config::set('services.doku.is_production', false);

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000]);

    // 1. Sync status to paid
    $syncOrder = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'pending',
        'external_id' => 'DIGIPROD-ADMINSYNC-1',
    ]);
    OrderItem::factory()->create([
        'order_id' => $syncOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
    ]);

    Http::fake([
        'https://api-sandbox.doku.com/orders/v1/status/DIGIPROD-ADMINSYNC-1' => Http::response([
            'order' => ['status' => 'ORDER_GENERATED'],
            'transaction' => ['status' => 'SUCCESS'],
            'channel' => ['id' => 'QRIS'],
        ], 200),
    ]);

    $this->actingAs($admin)
        ->post(route('admin.orders.sync', $syncOrder))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($syncOrder->fresh()->status)->toBe('paid');

    // 2. Resend notification & reset guest download count
    $item = $syncOrder->items()->first();
    $item->update(['download_count' => 5]);

    $this->actingAs($admin)
        ->post(route('admin.orders.resend-notification', $syncOrder))
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->actingAs($admin)
        ->post(route('admin.orders.items.reset-downloads', [$syncOrder, $item]))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($item->fresh()->download_count)->toBe(0);

    // 3. Manual mark paid
    $manualOrder = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'pending',
    ]);
    OrderItem::factory()->create([
        'order_id' => $manualOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
    ]);

    $this->actingAs($admin)
        ->post(route('admin.orders.mark-paid', $manualOrder))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($manualOrder->fresh()->status)->toBe('paid')
        ->and($manualOrder->fresh()->payment_method)->toBe('manual_admin');

    // 4. Cancel pending order and release coupon
    $coupon = Coupon::factory()->create([
        'discount_type' => 'fixed',
        'discount_amount' => 10000,
        'max_uses' => 5,
        'used_count' => 0,
    ]);
    $cancelOrder = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'pending',
    ]);
    app(CouponService::class)->recordUsage($coupon, $member->id, $cancelOrder->id);

    $this->actingAs($admin)
        ->post(route('admin.orders.cancel', $cancelOrder))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($cancelOrder->fresh()->status)->toBe('cancelled')
        ->and($coupon->fresh()->used_count)->toBe(0);
});

test('non-admin cannot execute order operational actions', function () {
    $member = User::factory()->create(['role' => 'member']);
    $order = Order::factory()->create(['status' => 'pending']);

    $this->actingAs($member)
        ->post(route('admin.orders.mark-paid', $order))
        ->assertRedirect(route('member.dashboard'));

    expect($order->fresh()->status)->toBe('pending');
});

test('admin can export filtered orders as csv and view dashboard analytics', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'title' => 'UI Kit Pro']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 120000]);

    $paidOrder = Order::factory()->create([
        'order_number' => 'ORD-EXPORT-1',
        'status' => 'paid',
        'subtotal' => 120000,
        'discount_amount' => 20000,
        'coupon_code' => 'HEMAT20',
        'total_amount' => 100000,
        'paid_at' => now(),
    ]);
    OrderItem::factory()->create([
        'order_id' => $paidOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 120000,
        'quantity' => 1,
    ]);

    Order::factory()->create([
        'order_number' => 'ORD-EXPORT-2',
        'status' => 'pending',
    ]);

    $csvResponse = $this->actingAs($admin)
        ->get(route('admin.orders.export', ['status' => 'paid']));

    $csvResponse->assertOk();
    expect($csvResponse->headers->get('Content-Type'))->toContain('text/csv');

    $csvContent = $csvResponse->streamedContent();
    expect($csvContent)->toContain('ORD-EXPORT-1')
        ->toContain('UI Kit Pro')
        ->not->toContain('ORD-EXPORT-2');

    $this->actingAs($admin)
        ->get(route('admin.dashboard', ['range' => '30d']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Dashboard')
            ->where('stats.orders', 1)
            ->where('stats.revenue', 100000)
            ->has('revenueChart', 30)
            ->has('topProducts', 1)
            ->has('topCoupons', 1)
        );
});

test('admin dashboard counts expired orders, filters expired status, and allows manual mark paid on expired orders', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 75000]);

    $expiredOrder = Order::factory()->create([
        'user_id' => $member->id,
        'order_number' => 'ORD-EXP-100',
        'status' => 'expired',
        'total_amount' => 75000,
    ]);
    OrderItem::factory()->create([
        'order_id' => $expiredOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 75000,
    ]);

    Order::factory()->create([
        'user_id' => $member->id,
        'order_number' => 'ORD-FAIL-100',
        'status' => 'failed',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard', ['range' => '30d']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.status_breakdown.expired', 1)
            ->where('stats.status_breakdown.failed', 1)
        );

    $this->actingAs($admin)
        ->get(route('admin.orders.index', ['status' => 'expired']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('orders.data', 1)
            ->where('orders.data.0.order_number', 'ORD-EXP-100')
        );

    $this->actingAs($admin)
        ->post(route('admin.orders.mark-paid', $expiredOrder))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($expiredOrder->fresh()->status)->toBe('paid')
        ->and($expiredOrder->fresh()->payment_method)->toBe('manual_admin');
});

test('admin dashboard aligns paid status_breakdown with stats.orders via paid_at and exports csv with full preset dates', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'title' => 'SaaS Boilerplate']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 150000]);

    // Created 40 days ago, paid today
    $latePaidOrder = Order::factory()->create([
        'order_number' => 'ORD-LATEPAID-1',
        'status' => 'paid',
        'total_amount' => 150000,
        'created_at' => now()->subDays(40),
        'paid_at' => now(),
    ]);
    OrderItem::factory()->create([
        'order_id' => $latePaidOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 150000,
        'quantity' => 1,
    ]);

    // Created 40 days ago, still pending
    Order::factory()->create([
        'order_number' => 'ORD-OLDPENDING-1',
        'status' => 'pending',
        'created_at' => now()->subDays(40),
        'paid_at' => null,
    ]);

    $expectedStart = now()->subDays(6)->toDateString();
    $expectedEnd = now()->toDateString();

    $this->actingAs($admin)
        ->get(route('admin.dashboard', ['range' => '7d']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.orders', 1)
            ->where('stats.status_breakdown.paid', 1)
            ->where('stats.status_breakdown.pending', 0)
            ->where('filters.range', '7d')
            ->where('filters.start_date', $expectedStart)
            ->where('filters.end_date', $expectedEnd)
        );

    $paidBasisCsv = $this->actingAs($admin)
        ->get(route('admin.orders.export', [
            'start_date' => $expectedStart,
            'end_date' => $expectedEnd,
            'date_basis' => 'paid_at',
        ]))
        ->assertOk()
        ->streamedContent();

    expect($paidBasisCsv)->toContain('ORD-LATEPAID-1')
        ->not->toContain('ORD-OLDPENDING-1');

    $createdBasisCsv = $this->actingAs($admin)
        ->get(route('admin.orders.export', [
            'start_date' => $expectedStart,
            'end_date' => $expectedEnd,
        ]))
        ->assertOk()
        ->streamedContent();

    expect($createdBasisCsv)->not->toContain('ORD-LATEPAID-1')
        ->not->toContain('ORD-OLDPENDING-1');
});

test('admin dashboard range all spans historical revenue beyond 6 months, computes period comparison, and filters refunded by refunded_at', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Order paid 9 months ago (beyond old 6-month cutoff)
    Order::factory()->create([
        'order_number' => 'ORD-HIST-9M',
        'status' => 'paid',
        'total_amount' => 250000,
        'paid_at' => now()->subMonths(9),
        'created_at' => now()->subMonths(9),
    ]);

    // Previous 7d window order (10 days ago): 100000
    Order::factory()->create([
        'order_number' => 'ORD-PREV-7D',
        'status' => 'paid',
        'total_amount' => 100000,
        'paid_at' => now()->subDays(10),
        'created_at' => now()->subDays(10),
    ]);

    // Current 7d window order: 200000 (+100% revenue vs previous 7d)
    Order::factory()->create([
        'order_number' => 'ORD-CURR-7D',
        'status' => 'paid',
        'total_amount' => 200000,
        'paid_at' => now(),
    ]);

    // Created 45 days ago, refunded today -> should count in 7d refunded breakdown & total_refunded
    Order::factory()->create([
        'order_number' => 'ORD-LATE-REF',
        'status' => 'refunded',
        'total_amount' => 75000,
        'refund_amount' => 50000,
        'refunded_at' => now(),
        'created_at' => now()->subDays(45),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard', ['range' => 'all']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.orders', 3)
            ->where('stats.revenue', 550000)
            ->where('periodComparison', null)
            ->where('revenueChart.0.revenue', 250000)
        );

    $this->actingAs($admin)
        ->get(route('admin.dashboard', ['range' => '7d']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.orders', 1)
            ->where('stats.revenue', 200000)
            ->where('stats.total_refunded', 50000)
            ->where('stats.status_breakdown.refunded', 1)
            ->where('periodComparison.revenue.change_pct', 100)
            ->where('periodComparison.revenue.direction', 'up')
        );
});
