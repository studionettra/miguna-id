<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariation;

test('product show page filters inactive variations on related products and sorts active variations by price', function () {
    $category = Category::factory()->create(['is_active' => true]);

    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'MotoCare Pro',
        'slug' => 'motocare-pro-test',
        'is_active' => true,
    ]);

    ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Instalasi Sendiri',
        'price' => 5000,
        'is_active' => true,
    ]);

    $related = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Aplikasi Catatan Bengkel',
        'slug' => 'aplikasi-catatan-bengkel',
        'is_active' => true,
    ]);

    // Inactive cheaper variation must NOT be included on relatedProducts
    ProductVariation::factory()->create([
        'product_id' => $related->id,
        'name' => 'Varian Arsip',
        'price' => 1000,
        'is_active' => false,
    ]);

    ProductVariation::factory()->create([
        'product_id' => $related->id,
        'name' => 'Paket Bisnis',
        'price' => 75000,
        'is_active' => true,
    ]);

    ProductVariation::factory()->create([
        'product_id' => $related->id,
        'name' => 'Paket Personal',
        'price' => 25000,
        'compare_at_price' => 45000,
        'is_active' => true,
    ]);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Products/Show')
            ->has('relatedProducts', 1)
            ->where('relatedProducts.0.slug', 'aplikasi-catatan-bengkel')
            ->where('relatedProducts.0.variations', function ($variations) {
                return count($variations) === 2
                    && (float) $variations[0]['price'] === 25000.0
                    && (float) $variations[0]['compare_at_price'] === 45000.0
                    && (float) $variations[1]['price'] === 75000.0;
            })
        );
});
