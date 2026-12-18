<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('public');

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->category = Category::factory()->create(['is_active' => true]);
});

test('product show page includes preview demo url prop', function () {
    $product = Product::factory()->create([
        'category_id' => $this->category->id,
        'is_active' => true,
        'demo_url' => 'https://drive.google.com/file/d/preview-sample/view',
    ]);
    ProductVariation::factory()->create(['product_id' => $product->id]);

    $response = $this->get(route('products.show', $product->slug));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('Products/Show')
        ->where('product.id', $product->id)
        ->where('product.demo_url', 'https://drive.google.com/file/d/preview-sample/view')
    );
});

test('admin can create product with preview demo url', function () {
    $cover = UploadedFile::fake()->image('cover.jpg', 600, 400);

    $response = $this->actingAs($this->admin)->post(route('admin.products.store'), [
        'title' => 'Worksheet Aktivitas Anak',
        'category_id' => $this->category->id,
        'description' => '<p>Deskripsi lembar aktivitas anak siap cetak.</p>',
        'demo_url' => 'https://drive.google.com/file/d/worksheet-preview/view',
        'cover_image' => $cover,
        'variations' => [
            [
                'name' => 'Lisensi Personal',
                'price' => '49000',
                'delivery_type' => 'url',
                'platform_type' => 'gdrive',
                'access_strategy' => 'public_url',
                'file_url' => 'https://drive.google.com/drive/folders/worksheet-pack',
            ],
        ],
    ]);

    $response->assertRedirect(route('admin.products.index'));

    $product = Product::where('title', 'Worksheet Aktivitas Anak')->first();
    expect($product)->not->toBeNull()
        ->and($product->demo_url)->toBe('https://drive.google.com/file/d/worksheet-preview/view');

    Storage::disk('public')->assertExists($product->cover_image);
});

test('admin can update and clear product preview demo url', function () {
    $product = Product::factory()->create([
        'category_id' => $this->category->id,
        'demo_url' => 'https://preview.miguna.id/lama',
    ]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'file_url' => 'https://docs.google.com/spreadsheets/d/demo123/copy',
    ]);

    $response = $this->actingAs($this->admin)->put(route('admin.products.update', $product->id), [
        'title' => $product->title,
        'category_id' => $this->category->id,
        'description' => $product->description,
        'demo_url' => null,
        'variations' => [
            [
                'id' => $variation->id,
                'name' => $variation->name,
                'price' => (string) $variation->price,
                'delivery_type' => 'url',
                'platform_type' => 'gsheet',
                'access_strategy' => 'public_url',
                'file_url' => 'https://docs.google.com/spreadsheets/d/demo123/copy',
            ],
        ],
    ]);

    $response->assertRedirect(route('admin.products.index'));

    expect($product->fresh()->demo_url)->toBeNull();
});

test('validation rejects non-http preview demo url', function () {
    $cover = UploadedFile::fake()->image('cover.jpg', 600, 400);

    $response = $this->actingAs($this->admin)->post(route('admin.products.store'), [
        'title' => 'Produk Dengan Tautan Tidak Valid',
        'category_id' => $this->category->id,
        'cover_image' => $cover,
        'demo_url' => 'javascript:alert(1)',
        'variations' => [
            [
                'name' => 'Standard',
                'price' => '50000',
                'delivery_type' => 'url',
                'file_url' => 'https://drive.google.com/drive/folders/sample',
            ],
        ],
    ]);

    $response->assertSessionHasErrors(['demo_url']);
});
