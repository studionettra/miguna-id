<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('admin can attach and update tags on a product', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Template Excel Kasir UMKM',
        'category_id' => $category->id,
        'description' => 'Template pencatatan penjualan harian.',
        'tags' => 'Excel, UMKM, Keuangan',
        'cover_image' => UploadedFile::fake()->image('cover.png'),
        'variations' => [
            [
                'name' => 'Personal',
                'price' => 99000,
                'file_url' => 'https://drive.google.com/file/d/123456/view',
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::with('tags')->where('title', 'Template Excel Kasir UMKM')->firstOrFail();

    expect($product->tags->pluck('slug')->sort()->values()->all())
        ->toBe(['excel', 'keuangan', 'umkm']);
});

test('catalog supports multi-word search across title, category, and tags plus tag filtering and suggestions', function () {
    $category = Category::factory()->create(['name' => 'Template Bisnis', 'slug' => 'template-bisnis', 'is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Aplikasi Kasir Harian',
        'description' => 'Mudah digunakan untuk toko retail.',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 120000, 'is_active' => true]);

    $tag = Tag::create(['name' => 'Google Sheet', 'slug' => 'google-sheet']);
    $product->tags()->attach($tag->id);

    // Multi-word out-of-order search combining title + tag
    $this->get(route('products.index', ['search' => 'sheet kasir']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.id', $product->id)
        );

    // Filter by tag slug
    $this->get(route('products.index', ['tag' => 'google-sheet']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.id', $product->id)
            ->where('filters.tag', 'google-sheet')
        );

    // Live search suggestions match tag name
    $this->getJson(route('search.suggestions', ['q' => 'google sheet']))
        ->assertOk()
        ->assertJsonCount(1, 'products')
        ->assertJsonPath('products.0.id', $product->id);
});
