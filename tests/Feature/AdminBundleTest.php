<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductVariation;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can list, create, update, and delete product bundles', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $p1 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $p1->id, 'price' => 100000]);

    $p2 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $p2->id, 'price' => 200000]);

    $p3 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $p3->id, 'price' => 150000]);

    // Store
    $this->actingAs($admin)
        ->post(route('admin.bundles.store'), [
            'name' => 'Paket Hemat Web',
            'description' => 'Gabungan 2 produk unggulan',
            'discount_percentage' => 25,
            'is_active' => true,
            'product_ids' => [$p1->id, $p2->id],
        ])
        ->assertRedirect(route('admin.bundles.index'));

    $bundle = ProductBundle::where('name', 'Paket Hemat Web')->firstOrFail();
    expect($bundle->discount_percentage)->toBe(25)
        ->and($bundle->products()->count())->toBe(2);

    // Index
    $this->actingAs($admin)
        ->get(route('admin.bundles.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Bundles/Index')
            ->has('bundles.data', 1)
        );

    // Update
    $this->actingAs($admin)
        ->put(route('admin.bundles.update', $bundle), [
            'name' => 'Paket Hemat Pro',
            'discount_percentage' => 30,
            'is_active' => true,
            'product_ids' => [$p1->id, $p2->id, $p3->id],
        ])
        ->assertRedirect(route('admin.bundles.index'));

    expect($bundle->fresh()->name)->toBe('Paket Hemat Pro')
        ->and($bundle->fresh()->discount_percentage)->toBe(30)
        ->and($bundle->fresh()->products()->count())->toBe(3);

    // Delete
    $this->actingAs($admin)
        ->delete(route('admin.bundles.destroy', $bundle))
        ->assertRedirect(route('admin.bundles.index'));

    $this->assertModelMissing($bundle);
});

test('bundle creation requires at least two active products', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $p1 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    $this->actingAs($admin)
        ->post(route('admin.bundles.store'), [
            'name' => 'Paket Invalid',
            'discount_percentage' => 20,
            'product_ids' => [$p1->id],
        ])
        ->assertSessionHasErrors('product_ids');
});

test('non-admin cannot manage product bundles', function () {
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($member)
        ->get(route('admin.bundles.index'))
        ->assertRedirect(route('member.dashboard'));
});
