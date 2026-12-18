<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\FunnelEvent;
use App\Models\Order;
use App\Models\Product;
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
