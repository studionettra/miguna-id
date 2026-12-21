<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\FunnelEvent;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductOrderBump;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\OrderFulfillmentService;

test('funnel events track product views, add to cart, checkout, paid orders and repeat customer rate on admin dashboard', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member', 'email' => 'repeat@example.com']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 100000, 'is_active' => true]);

    // Product view recorded once per session per day
    $this->actingAs($member)->get(route('products.show', $product->slug))->assertOk();
    $this->actingAs($member)->get(route('products.show', $product->slug))->assertOk();
    expect(FunnelEvent::where('event_type', 'product_view')->count())->toBe(1);

    // Add to cart recorded
    $this->actingAs($member)->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ])->assertRedirect();
    expect(FunnelEvent::where('event_type', 'add_to_cart')->count())->toBe(1);

    // Two paid orders for same customer email -> 100% repeat customer rate
    $order1 = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-FUN-1',
        'customer_name' => $member->name,
        'customer_email' => 'repeat@example.com',
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'pending',
    ]);
    $order2 = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-FUN-2',
        'customer_name' => $member->name,
        'customer_email' => 'repeat@example.com',
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'pending',
    ]);

    app(OrderFulfillmentService::class)->markAsPaid($order1, 'QRIS');
    app(OrderFulfillmentService::class)->markAsPaid($order2, 'QRIS');

    $this->actingAs($admin)->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('funnelSummary.product_views', 1)
            ->where('funnelSummary.add_to_carts', 1)
            ->where('funnelSummary.paid_orders', 2)
            ->where('funnelSummary.repeat_customer_rate', 100)
        );
});

test('article show resolves inline [[product:slug]] markers into embeddedProducts prop', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Template Kasir UMKM',
        'slug' => 'template-kasir-umkm',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 89000, 'is_active' => true]);

    $article = Article::factory()->create([
        'title' => 'Cara Mengelola Kasir UMKM',
        'slug' => 'cara-mengelola-kasir-umkm',
        'content' => '<p>Gunakan template berikut:</p>[[product:template-kasir-umkm]]<p>Selesai.</p>',
        'is_published' => true,
        'published_at' => now()->subDay(),
    ]);

    $this->get(route('articles.show', $article->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('embeddedProducts.template-kasir-umkm')
            ->where('embeddedProducts.template-kasir-umkm.title', 'Template Kasir UMKM')
        );
});

test('repeat_customer_rate filters buyers by period and checks cumulative paid orders', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Buyer A: bought 45 days ago + today -> 2 cumulative paid orders, active in 7d
    Order::factory()->create([
        'customer_email' => 'repeat.old@example.com',
        'status' => 'paid',
        'total_amount' => 100000,
        'paid_at' => now()->subDays(45),
        'created_at' => now()->subDays(45),
    ]);
    Order::factory()->create([
        'customer_email' => 'repeat.old@example.com',
        'status' => 'paid',
        'total_amount' => 100000,
        'paid_at' => now(),
    ]);

    // Buyer B: bought once today -> 1 cumulative paid order, active in 7d
    Order::factory()->create([
        'customer_email' => 'single.recent@example.com',
        'status' => 'paid',
        'total_amount' => 100000,
        'paid_at' => now(),
    ]);

    // Buyer C: bought once 45 days ago -> not active in 7d
    Order::factory()->create([
        'customer_email' => 'single.old@example.com',
        'status' => 'paid',
        'total_amount' => 100000,
        'paid_at' => now()->subDays(45),
        'created_at' => now()->subDays(45),
    ]);

    $this->actingAs($admin)->get(route('admin.dashboard', ['range' => '7d']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('funnelSummary.unique_buyers_count', 2)
            ->where('funnelSummary.repeat_buyers_count', 1)
            ->where('funnelSummary.repeat_customer_rate', 50)
        );

    $this->actingAs($admin)->get(route('admin.dashboard', ['range' => 'all']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('funnelSummary.unique_buyers_count', 3)
            ->where('funnelSummary.repeat_buyers_count', 1)
            ->where('funnelSummary.repeat_customer_rate', 33.3)
        );
});

test('bundle and order bump additions record add_to_cart while staff product previews do not record views', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);

    $product1 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $var1 = ProductVariation::factory()->create(['product_id' => $product1->id, 'price' => 100000, 'is_active' => true]);

    $product2 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $var2 = ProductVariation::factory()->create(['product_id' => $product2->id, 'price' => 80000, 'is_active' => true]);

    $product3 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $var3 = ProductVariation::factory()->create(['product_id' => $product3->id, 'price' => 50000, 'is_active' => true]);

    $bundle = ProductBundle::create([
        'name' => 'Paket Hemat',
        'slug' => 'paket-hemat',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$product1->id, $product2->id]);

    $bump = ProductOrderBump::create([
        'source_product_id' => $product1->id,
        'bump_product_id' => $product3->id,
        'bump_product_variation_id' => $var3->id,
        'bump_price' => 25000,
        'headline' => 'Tambah Addon',
        'is_active' => true,
    ]);

    // Staff preview should not increment product_view
    $this->actingAs($admin)->get(route('products.show', $product1->slug))->assertOk();
    expect(FunnelEvent::where('event_type', 'product_view')->count())->toBe(0);

    // Member adding bundle + order bump records add_to_cart for each product
    $this->actingAs($member)->post(route('cart.bundle'), ['bundle_id' => $bundle->id])->assertRedirect();
    $this->actingAs($member)->post(route('cart.order-bump.add', $bump->id))->assertRedirect();

    expect(FunnelEvent::where('event_type', 'add_to_cart')->count())->toBe(3);
});

test('free claims are separated from paid orders, aov, and paid conversion funnel, and refunded orders are excluded from funnel paid_orders', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);

    $paidProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $paidVar = ProductVariation::factory()->create(['product_id' => $paidProduct->id, 'price' => 120000, 'is_active' => true]);

    $freeProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $freeVar = ProductVariation::factory()->create(['product_id' => $freeProduct->id, 'price' => 0, 'is_active' => true]);

    // Claim free product
    $this->actingAs($member)->post(route('products.claim-free', $freeProduct), [
        'product_variation_id' => $freeVar->id,
    ])->assertRedirect();

    // Paid order
    $paidOrder = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-PAID-SEP',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 120000,
        'discount_amount' => 0,
        'total_amount' => 120000,
        'status' => 'pending',
    ]);
    OrderItem::create([
        'order_id' => $paidOrder->id,
        'product_id' => $paidProduct->id,
        'product_variation_id' => $paidVar->id,
        'price' => 120000,
        'quantity' => 1,
    ]);
    FunnelEvent::create(['event_type' => 'checkout_started', 'order_id' => $paidOrder->id, 'created_at' => now()]);
    app(OrderFulfillmentService::class)->markAsPaid($paidOrder, 'QRIS');

    // Refunded order (should be excluded from funnelSummary.paid_orders)
    $refundedOrder = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-REF-SEP',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 80000,
        'discount_amount' => 0,
        'total_amount' => 80000,
        'status' => 'refunded',
        'paid_at' => now(),
        'refunded_at' => now(),
        'refund_amount' => 80000,
    ]);
    FunnelEvent::create(['event_type' => 'order_paid', 'order_id' => $refundedOrder->id, 'created_at' => now()]);

    $this->actingAs($admin)->get(route('admin.dashboard', ['range' => '30d']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.orders', 1)
            ->where('stats.free_claims', 1)
            ->where('stats.average_order_value', 120000)
            ->where('funnelSummary.paid_orders', 1)
            ->where('funnelSummary.free_claims', 1)
            ->where('funnelSummary.checkout_to_paid_rate', 100)
            ->has('productFunnel', 1)
        );
});
