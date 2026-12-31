<?php

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can store a product with multiple gallery images', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $response = $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Produk Dengan Galeri',
        'category_id' => $category->id,
        'description' => 'Deskripsi lengkap produk',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'gallery_images' => [
            UploadedFile::fake()->image('gallery-1.jpg'),
            UploadedFile::fake()->image('gallery-2.png'),
        ],
        'variations' => [
            [
                'name' => 'Link Lisensi',
                'price' => 120000,
                'delivery_type' => 'url',
                'file_url' => 'https://example.com/resource',
            ],
        ],
    ]);

    $response->assertRedirect(route('admin.products.index'))
        ->assertSessionHas('success');

    $product = Product::where('title', 'Produk Dengan Galeri')->firstOrFail();
    $images = $product->images;

    expect($images)->toHaveCount(2)
        ->and($images[0]->sort_order)->toBe(0)
        ->and($images[1]->sort_order)->toBe(1)
        ->and(Storage::disk('public')->exists($images[0]->image_path))->toBeTrue()
        ->and(Storage::disk('public')->exists($images[1]->image_path))->toBeTrue();
});

test('admin can add and remove gallery images on product update and delete cleans them up', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/file',
    ]);

    $existingPath1 = UploadedFile::fake()->image('old-1.jpg')->store('products/gallery', 'public');
    $existingPath2 = UploadedFile::fake()->image('old-2.jpg')->store('products/gallery', 'public');

    $image1 = ProductImage::create([
        'product_id' => $product->id,
        'image_path' => $existingPath1,
        'sort_order' => 0,
    ]);
    $image2 = ProductImage::create([
        'product_id' => $product->id,
        'image_path' => $existingPath2,
        'sort_order' => 1,
    ]);

    $updateResponse = $this->actingAs($admin)->put(route('admin.products.update', $product), [
        'title' => $product->title,
        'category_id' => $category->id,
        'description' => $product->description,
        'is_active' => true,
        'removed_image_ids' => [$image1->id],
        'gallery_images' => [
            UploadedFile::fake()->image('new-3.jpg'),
        ],
        'variations' => [
            [
                'id' => $variation->id,
                'name' => $variation->name,
                'price' => $variation->price,
                'delivery_type' => 'url',
                'file_url' => 'https://example.com/file',
            ],
        ],
    ]);

    $updateResponse->assertRedirect(route('admin.products.index'))
        ->assertSessionHas('success');

    $product->refresh();
    expect(Storage::disk('public')->exists($existingPath1))->toBeFalse()
        ->and(Storage::disk('public')->exists($existingPath2))->toBeTrue()
        ->and($product->images)->toHaveCount(2);

    $newPath = $product->images->where('id', '!=', $image2->id)->firstOrFail()->image_path;

    $this->actingAs($admin)->delete(route('admin.products.destroy', $product))
        ->assertRedirect();

    expect(ProductImage::where('product_id', $product->id)->exists())->toBeFalse()
        ->and(Storage::disk('public')->exists($existingPath2))->toBeFalse()
        ->and(Storage::disk('public')->exists($newPath))->toBeFalse();
});

test('storefront product show includes gallery images in order', function () {
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'is_active' => true]);

    ProductImage::create([
        'product_id' => $product->id,
        'image_path' => 'products/gallery/second.jpg',
        'alt_text' => 'Second',
        'sort_order' => 2,
    ]);
    ProductImage::create([
        'product_id' => $product->id,
        'image_path' => 'products/gallery/first.jpg',
        'alt_text' => 'First',
        'sort_order' => 1,
    ]);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Show')
            ->has('product.images', 2)
            ->where('product.images.0.image_path', 'products/gallery/first.jpg')
            ->where('product.images.1.image_path', 'products/gallery/second.jpg')
        );
});

test('storefront catalog filters by price range and minimum rating and sorts by rating or popularity', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $buyer = User::factory()->create();

    $cheapLowRated = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Murah Rating Rendah',
        'is_active' => true,
    ]);
    $cheapVar = ProductVariation::factory()->create([
        'product_id' => $cheapLowRated->id,
        'price' => 50000,
        'is_active' => true,
    ]);

    $midTopRated = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Menengah Rating Tinggi',
        'is_active' => true,
    ]);
    $midVar = ProductVariation::factory()->create([
        'product_id' => $midTopRated->id,
        'price' => 150000,
        'is_active' => true,
    ]);

    $expensivePopular = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Mahal Terlaris',
        'is_active' => true,
    ]);
    $expensiveVar = ProductVariation::factory()->create([
        'product_id' => $expensivePopular->id,
        'price' => 300000,
        'is_active' => true,
    ]);

    $order1 = Order::factory()->create(['user_id' => $buyer->id, 'status' => 'paid']);
    $itemCheap = OrderItem::factory()->create([
        'order_id' => $order1->id,
        'product_id' => $cheapLowRated->id,
        'product_variation_id' => $cheapVar->id,
        'price' => 50000,
    ]);
    $itemMid = OrderItem::factory()->create([
        'order_id' => $order1->id,
        'product_id' => $midTopRated->id,
        'product_variation_id' => $midVar->id,
        'price' => 150000,
    ]);

    // Give expensivePopular 2 paid order items so it ranks #1 for popular
    $order2 = Order::factory()->create(['user_id' => $buyer->id, 'status' => 'paid']);
    OrderItem::factory()->create([
        'order_id' => $order1->id,
        'product_id' => $expensivePopular->id,
        'product_variation_id' => $expensiveVar->id,
        'price' => 300000,
    ]);
    $itemExp = OrderItem::factory()->create([
        'order_id' => $order2->id,
        'product_id' => $expensivePopular->id,
        'product_variation_id' => $expensiveVar->id,
        'price' => 300000,
    ]);

    Review::create([
        'user_id' => $buyer->id,
        'product_id' => $cheapLowRated->id,
        'order_item_id' => $itemCheap->id,
        'customer_name' => $buyer->name,
        'rating' => 2,
        'comment' => 'Kurang lengkap',
        'is_approved' => true,
    ]);
    Review::create([
        'user_id' => $buyer->id,
        'product_id' => $midTopRated->id,
        'order_item_id' => $itemMid->id,
        'customer_name' => $buyer->name,
        'rating' => 5,
        'comment' => 'Sangat bagus',
        'is_approved' => true,
    ]);
    Review::create([
        'user_id' => $buyer->id,
        'product_id' => $expensivePopular->id,
        'order_item_id' => $itemExp->id,
        'customer_name' => $buyer->name,
        'rating' => 4,
        'comment' => 'Bagus dan laris',
        'is_approved' => true,
    ]);

    // Filter price range 100k - 200k
    $this->get(route('products.index', ['min_price' => 100000, 'max_price' => 200000]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Index')
            ->has('products.data', 1)
            ->where('products.data.0.id', $midTopRated->id)
        );

    // Filter min_rating = 4 & sort rating_desc
    $this->get(route('products.index', ['min_rating' => 4, 'sort' => 'rating_desc']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 2)
            ->where('products.data.0.id', $midTopRated->id)
            ->where('products.data.1.id', $expensivePopular->id)
        );

    // Sort popular
    $this->get(route('products.index', ['sort' => 'popular']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 3)
            ->where('products.data.0.id', $expensivePopular->id)
        );
});

test('storefront catalog price_asc sort ignores inactive variations', function () {
    $category = Category::factory()->create(['is_active' => true]);

    $productWithCheapInactiveVar = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Mahal Punya Variasi Nonaktif',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $productWithCheapInactiveVar->id,
        'price' => 1000,
        'is_active' => false,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $productWithCheapInactiveVar->id,
        'price' => 300000,
        'is_active' => true,
    ]);

    $cheaperActiveProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Lebih Murah Aktif',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $cheaperActiveProduct->id,
        'price' => 100000,
        'is_active' => true,
    ]);

    $this->get(route('products.index', ['sort' => 'price_asc']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Index')
            ->has('products.data', 2)
            ->where('products.data.0.id', $cheaperActiveProduct->id)
            ->where('products.data.1.id', $productWithCheapInactiveVar->id)
        );
});

test('storefront catalog hides categories that have no active products', function () {
    $popularCategory = Category::factory()->create([
        'name' => 'Perangkat Lunak & Alat Bantu',
        'slug' => 'perangkat-lunak',
        'is_active' => true,
    ]);
    $secondCategory = Category::factory()->create([
        'name' => 'Edukasi & Publikasi',
        'slug' => 'edukasi-publikasi',
        'is_active' => true,
    ]);
    Category::factory()->create([
        'name' => 'Aset Kreatif Kosong',
        'slug' => 'aset-kreatif-kosong',
        'is_active' => true,
    ]);
    $inactiveProductOnlyCategory = Category::factory()->create([
        'name' => 'Kategori Hanya Draft',
        'slug' => 'kategori-hanya-draft',
        'is_active' => true,
    ]);
    $inactiveCategory = Category::factory()->create([
        'name' => 'Kategori Nonaktif',
        'slug' => 'kategori-nonaktif',
        'is_active' => false,
    ]);

    Product::factory()->count(2)->create([
        'category_id' => $popularCategory->id,
        'is_active' => true,
    ]);
    Product::factory()->create([
        'category_id' => $secondCategory->id,
        'is_active' => true,
    ]);
    Product::factory()->create([
        'category_id' => $secondCategory->id,
        'is_active' => false,
    ]);
    Product::factory()->create([
        'category_id' => $inactiveProductOnlyCategory->id,
        'is_active' => false,
    ]);
    Product::factory()->create([
        'category_id' => $inactiveCategory->id,
        'is_active' => true,
    ]);

    $this->get(route('products.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Index')
            ->has('categories', 2)
            ->where('categories.0.id', $popularCategory->id)
            ->where('categories.0.products_count', 2)
            ->where('categories.1.id', $secondCategory->id)
            ->where('categories.1.products_count', 1)
        );
});
