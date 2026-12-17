<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductVariation;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('public bundles page lists available bundles and sitemap includes bundles index', function () {
    $category = Category::factory()->create();
    $prodA = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $prodB = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $prodA->id, 'price' => 100000, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $prodB->id, 'price' => 100000, 'is_active' => true]);

    $activeBundle = ProductBundle::create([
        'name' => 'Paket Hemat UMKM',
        'slug' => 'paket-hemat-umkm',
        'discount_percentage' => 25,
        'is_active' => true,
    ]);
    $activeBundle->products()->attach([$prodA->id, $prodB->id]);

    $inactiveBundle = ProductBundle::create([
        'name' => 'Paket Nonaktif',
        'slug' => 'paket-nonaktif',
        'discount_percentage' => 20,
        'is_active' => false,
    ]);
    $inactiveBundle->products()->attach([$prodA->id, $prodB->id]);

    $this->get(route('bundles.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Bundles/Index')
            ->has('bundles', 1)
            ->where('bundles.0.name', 'Paket Hemat UMKM')
        );

    $this->get('/sitemap.xml')
        ->assertOk()
        ->assertSee(route('bundles.index'), false);
});

test('live search suggestions return matching active products and published articles only', function () {
    $category = Category::factory()->create();
    $activeProd = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Kasir Pintar Sheet',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create(['product_id' => $activeProd->id, 'price' => 75000, 'is_active' => true]);

    Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Kasir Draft Tersembunyi',
        'is_active' => false,
    ]);

    Article::create([
        'title' => 'Tips Kasir Modern',
        'slug' => 'tips-kasir-modern',
        'content' => '<p>Konten</p>',
        'is_published' => true,
    ]);
    Article::create([
        'title' => 'Kasir Draft Artikel',
        'slug' => 'kasir-draft-artikel',
        'content' => '<p>Draft</p>',
        'is_published' => false,
    ]);

    $this->getJson(route('search.suggestions', ['q' => 'Kasir']))
        ->assertOk()
        ->assertJsonCount(1, 'products')
        ->assertJsonCount(1, 'articles')
        ->assertJsonPath('products.0.title', 'Kasir Pintar Sheet')
        ->assertJsonPath('articles.0.title', 'Tips Kasir Modern');
});

test('verified member can 1-click claim a free product variation while paid variations are rejected', function () {
    $member = User::factory()->create(['email_verified_at' => now()]);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    $freeVariation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'requires_license_key' => true,
        'is_active' => true,
    ]);
    $paidVariation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'is_active' => true,
    ]);

    // Guest redirected to login
    $this->post(route('products.claim-free', $product), [
        'product_variation_id' => $freeVariation->id,
    ])->assertRedirect(route('login'));

    // Paid variation cannot use free claim
    $this->actingAs($member)
        ->post(route('products.claim-free', $product), [
            'product_variation_id' => $paidVariation->id,
        ])
        ->assertSessionHas('error');

    // Free variation claims immediately and grants entitlement + license
    $response = $this->actingAs($member)
        ->post(route('products.claim-free', $product), [
            'product_variation_id' => $freeVariation->id,
        ]);

    $entitlement = Entitlement::where('user_id', $member->id)
        ->where('product_id', $product->id)
        ->where('product_variation_id', $freeVariation->id)
        ->firstOrFail();

    $response->assertRedirect(route('member.products.show', $entitlement->id));

    expect(License::where('entitlement_id', $entitlement->id)->exists())->toBeTrue();
});

test('wishlist page loads active variations ordered by price for move to cart', function () {
    $member = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Pro', 'price' => 200000, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Starter', 'price' => 50000, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Arsip', 'price' => 10000, 'is_active' => false]);

    $member->wishlistProducts()->attach($product->id);

    $this->actingAs($member)
        ->get(route('wishlist.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Wishlist/Index')
            ->has('products', 1)
            ->has('products.0.variations', 2)
            ->where('products.0.variations.0.name', 'Starter')
        );
});
