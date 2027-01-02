<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;

test('catalog product lookup enforces role permissions and validates query parameters', function () {
    $member = User::factory()->create(['role' => 'member']);
    $finance = User::factory()->create(['role' => 'finance']);
    $contentEditor = User::factory()->create(['role' => 'content_editor']);
    $orderSupport = User::factory()->create(['role' => 'order_support']);
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($member)
        ->getJson('/admin/lookups/products')
        ->assertRedirect();

    $this->actingAs($finance)
        ->getJson('/admin/lookups/products')
        ->assertForbidden();

    $this->actingAs($contentEditor)
        ->getJson('/admin/lookups/products')
        ->assertOk();

    $this->actingAs($orderSupport)
        ->getJson('/admin/lookups/products')
        ->assertOk();

    $this->actingAs($admin)
        ->getJson('/admin/lookups/products?limit=50')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('limit');
});

test('catalog product lookup enforces default 10-item limit, filters, exclusions, variations, and wildcard-safe search', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $products = collect(range(1, 12))->map(fn (int $idx): Product => Product::factory()->create([
        'category_id' => $category->id,
        'title' => "Produk Katalog {$idx}",
        'slug' => "produk-katalog-{$idx}",
        'is_active' => true,
    ]));

    $inactiveProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Draft 100% Khusus',
        'slug' => 'produk-draft-khusus',
        'is_active' => false,
    ]);

    $targetProduct = $products->last();
    $activeVariation = ProductVariation::factory()->create([
        'product_id' => $targetProduct->id,
        'name' => 'Lisensi Aktif',
        'price' => 49000,
        'is_active' => true,
    ]);
    $inactiveVariation = ProductVariation::factory()->create([
        'product_id' => $targetProduct->id,
        'name' => 'Lisensi Lama',
        'price' => 19000,
        'is_active' => false,
    ]);

    // Default limit = 10, newest first
    $this->actingAs($admin)
        ->getJson('/admin/lookups/products?active_only=1')
        ->assertOk()
        ->assertJsonCount(10, 'items')
        ->assertJsonPath('total', 12)
        ->assertJsonPath('has_more', true)
        ->assertJsonPath('items.0.id', $targetProduct->id);

    // Exclude current product + active variations only
    $excludedResponse = $this->actingAs($admin)
        ->getJson('/admin/lookups/products?active_only=1&exclude_id='.$targetProduct->id.'&with_variations=1&active_variations_only=1')
        ->assertOk()
        ->assertJsonPath('total', 11);

    expect(collect($excludedResponse->json('items'))->pluck('id')->all())
        ->not->toContain($targetProduct->id);

    // With variations & active_variations_only filters out inactive variation
    $withVarResponse = $this->actingAs($admin)
        ->getJson('/admin/lookups/products?q='.urlencode('Produk Katalog 12').'&with_variations=1&active_variations_only=1')
        ->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.id', $targetProduct->id);

    $returnedVarIds = collect($withVarResponse->json('items.0.variations'))->pluck('id')->all();
    expect($returnedVarIds)->toBe([$activeVariation->id])
        ->and($returnedVarIds)->not->toContain($inactiveVariation->id);

    // Wildcard-safe search matches literal '%' without matching other rows
    $this->actingAs($admin)
        ->getJson('/admin/lookups/products?q='.urlencode('100%'))
        ->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.id', $inactiveProduct->id)
        ->assertJsonPath('items.0.is_active', false);
});
