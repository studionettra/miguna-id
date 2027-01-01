<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductSlugRedirect;
use App\Models\ProductVariation;
use App\Models\User;
use App\Support\HtmlSanitizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can store a product with url variations and strategy settings', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $response = $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Template Admin Google Sheet',
        'category_id' => $category->id,
        'description' => '<p>Deskripsi <strong>aman</strong></p><script>alert(1)</script>',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'variations' => [
            [
                'name' => 'Single License',
                'price' => 150000,
                'delivery_type' => 'url',
                'platform_type' => 'gsheet',
                'access_strategy' => 'public_url',
                'requires_license_key' => true,
                'max_activations' => 3,
                'file_url' => 'https://docs.google.com/spreadsheets/d/sheet-123/copy',
            ],
        ],
    ]);

    $response->assertRedirect(route('admin.products.index'))
        ->assertSessionHas('success');

    $product = Product::where('title', 'Template Admin Google Sheet')->firstOrFail();
    expect($product->cover_image)->not->toBeNull()
        ->and(Storage::disk('public')->exists($product->cover_image))->toBeTrue()
        ->and($product->description)->not->toContain('<script>')
        ->and($product->description)->toContain('<strong>aman</strong>');

    $variation = $product->variations()->firstOrFail();
    expect($variation->delivery_type)->toBe('url')
        ->and($variation->platform_type)->toBe('gsheet')
        ->and($variation->access_strategy)->toBe('public_url')
        ->and($variation->requires_license_key)->toBeTrue()
        ->and($variation->max_activations)->toBe(3)
        ->and($variation->file_url)->toBe('https://docs.google.com/spreadsheets/d/sheet-123/copy')
        ->and($variation->toArray())->not->toHaveKeys(['file_url', 'file_path']);
});

test('admin product store rolls back database and cleans up uploaded cover when persistence fails', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    ProductVariation::creating(function () {
        throw new RuntimeException('Simulated variation failure');
    });

    $response = $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Produk Gagal Simpan',
        'category_id' => $category->id,
        'description' => 'Deskripsi',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'variations' => [
            [
                'name' => 'Basic',
                'price' => 100000,
                'delivery_type' => 'url',
                'file_url' => 'https://drive.google.com/drive/folders/abc123',
            ],
        ],
    ]);

    ProductVariation::flushEventListeners();

    $response->assertRedirect()
        ->assertSessionHas('error');

    expect(Product::where('title', 'Produk Gagal Simpan')->exists())->toBeFalse()
        ->and(Storage::disk('public')->allFiles('products/covers'))->toBe([]);
});

test('admin product update keeps existing files and database intact when persistence fails', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $existingCoverPath = UploadedFile::fake()->image('old-cover.jpg')->store('products/covers', 'public');
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Judul Lama',
        'cover_image' => $existingCoverPath,
    ]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Basic',
        'price' => 100000,
        'delivery_type' => 'url',
        'file_url' => 'https://drive.google.com/drive/folders/old-folder',
    ]);

    ProductVariation::saving(function () {
        throw new RuntimeException('Simulated update failure');
    });

    $response = $this->actingAs($admin)->put(route('admin.products.update', $product), [
        'title' => 'Judul Baru Gagal',
        'category_id' => $category->id,
        'description' => 'Updated',
        'cover_image' => UploadedFile::fake()->image('new-cover.jpg'),
        'variations' => [
            [
                'id' => $variation->id,
                'name' => 'Basic Updated',
                'price' => 120000,
                'delivery_type' => 'url',
                'file_url' => 'https://drive.google.com/drive/folders/new-folder',
            ],
        ],
    ]);

    ProductVariation::flushEventListeners();

    $response->assertRedirect()
        ->assertSessionHas('error');

    $product->refresh();
    expect($product->title)->toBe('Judul Lama')
        ->and($product->cover_image)->toBe($existingCoverPath)
        ->and(Storage::disk('public')->exists($existingCoverPath))->toBeTrue()
        ->and(Storage::disk('public')->allFiles('products/covers'))->toBe([$existingCoverPath]);
});

test('admin cannot remove a purchased variation during product update', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $buyer = User::factory()->create();
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);

    $purchasedVariation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Pro License',
        'price' => 150000,
        'delivery_type' => 'url',
        'file_url' => 'https://drive.google.com/drive/folders/pro-license',
    ]);

    $newVariation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Starter License',
        'price' => 50000,
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/starter',
    ]);

    $order = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'paid',
    ]);
    OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $purchasedVariation->id,
        'price' => 150000,
    ]);
    $entitlement = Entitlement::create([
        'user_id' => $buyer->id,
        'product_id' => $product->id,
        'product_variation_id' => $purchasedVariation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
    ]);

    $response = $this->actingAs($admin)->put(route('admin.products.update', $product), [
        'title' => $product->title,
        'category_id' => $category->id,
        'description' => $product->description,
        'variations' => [
            [
                'id' => $newVariation->id,
                'name' => 'Starter License',
                'price' => 50000,
                'delivery_type' => 'url',
                'file_url' => 'https://example.com/starter',
            ],
        ],
    ]);

    $response->assertRedirect()
        ->assertSessionHas('error');

    expect(ProductVariation::find($purchasedVariation->id))->not->toBeNull()
        ->and(Entitlement::find($entitlement->id))->not->toBeNull();
});

test('admin product validation rejects invalid google drive url for restricted strategy', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $response = $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Produk Drive Tidak Valid',
        'category_id' => $category->id,
        'description' => 'Deskripsi',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'variations' => [
            [
                'name' => 'Restricted',
                'price' => 100000,
                'delivery_type' => 'url',
                'platform_type' => 'gdrive',
                'access_strategy' => 'gdrive_restricted',
                'file_url' => 'https://example.com/not-a-google-drive-link',
            ],
        ],
    ]);

    $response->assertSessionHasErrors('variations.0.file_url');
    expect(Product::where('title', 'Produk Drive Tidak Valid')->exists())->toBeFalse();
});

test('admin can deactivate a purchased variation without deleting history', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Old Plan',
        'price' => 100000,
        'is_active' => true,
        'file_url' => 'https://drive.google.com/drive/folders/abc123',
    ]);

    $response = $this->actingAs($admin)->put(route('admin.products.update', $product), [
        'title' => $product->title,
        'category_id' => $category->id,
        'description' => $product->description,
        'variations' => [
            [
                'id' => $variation->id,
                'name' => 'Old Plan',
                'price' => 100000,
                'delivery_type' => 'url',
                'platform_type' => 'gdrive',
                'access_strategy' => 'public_url',
                'file_url' => 'https://drive.google.com/drive/folders/abc123',
                'is_active' => false,
            ],
        ],
    ]);

    $response->assertRedirect(route('admin.products.index'))
        ->assertSessionHas('success');

    expect($variation->fresh()->is_active)->toBeFalse();
});

test('admin adding a new inactive variation during product update persists is_active false', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $existing = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Varian Aktif',
        'price' => 100000,
        'is_active' => true,
        'file_url' => 'https://drive.google.com/drive/folders/abc123',
    ]);

    $this->actingAs($admin)->put(route('admin.products.update', $product), [
        'title' => $product->title,
        'category_id' => $category->id,
        'description' => $product->description,
        'variations' => [
            [
                'id' => $existing->id,
                'name' => 'Varian Aktif',
                'price' => 100000,
                'delivery_type' => 'url',
                'platform_type' => 'gdrive',
                'access_strategy' => 'public_url',
                'file_url' => 'https://drive.google.com/drive/folders/abc123',
                'is_active' => true,
            ],
            [
                'name' => 'Varian Baru Nonaktif',
                'price' => 250000,
                'delivery_type' => 'url',
                'platform_type' => 'gdrive',
                'access_strategy' => 'public_url',
                'file_url' => 'https://drive.google.com/drive/folders/def456',
                'is_active' => false,
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $newVariation = ProductVariation::where('product_id', $product->id)
        ->where('name', 'Varian Baru Nonaktif')
        ->firstOrFail();

    expect($newVariation->is_active)->toBeFalse();
});

test('admin can save and update product gallery alt text and sort order', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $this->actingAs($admin)
        ->post(route('admin.products.store'), [
            'title' => 'Produk Galeri Alt',
            'category_id' => $category->id,
            'description' => 'Deskripsi',
            'cover_image' => UploadedFile::fake()->image('cover.jpg'),
            'gallery_images' => [
                UploadedFile::fake()->image('gal-1.jpg'),
                UploadedFile::fake()->image('gal-2.jpg'),
            ],
            'gallery_alts' => ['Tampilan depan', 'Tampilan belakang'],
            'variations' => [
                [
                    'name' => 'Standard',
                    'price' => 50000,
                    'delivery_type' => 'url',
                    'file_url' => 'https://example.com/file',
                ],
            ],
        ])
        ->assertRedirect(route('admin.products.index'));

    $product = Product::where('title', 'Produk Galeri Alt')->with('images')->firstOrFail();
    expect($product->images)->toHaveCount(2)
        ->and($product->images[0]->alt_text)->toBe('Tampilan depan')
        ->and($product->images[0]->sort_order)->toBe(0)
        ->and($product->images[1]->alt_text)->toBe('Tampilan belakang')
        ->and($product->images[1]->sort_order)->toBe(1);

    $firstImage = $product->images[0];
    $secondImage = $product->images[1];
    $variation = $product->variations()->firstOrFail();

    $this->actingAs($admin)
        ->put(route('admin.products.update', $product), [
            'title' => $product->title,
            'category_id' => $category->id,
            'description' => $product->description,
            'existing_images' => [
                ['id' => $secondImage->id, 'alt_text' => 'Urutan pertama baru', 'sort_order' => 0],
                ['id' => $firstImage->id, 'alt_text' => 'Urutan kedua baru', 'sort_order' => 1],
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
        ])
        ->assertRedirect(route('admin.products.index'));

    $reloaded = $product->fresh(['images']);
    expect($reloaded->images[0]->id)->toBe($secondImage->id)
        ->and($reloaded->images[0]->alt_text)->toBe('Urutan pertama baru')
        ->and($reloaded->images[1]->id)->toBe($firstImage->id)
        ->and($reloaded->images[1]->alt_text)->toBe('Urutan kedua baru');
});

test('admin index filters work for products, categories, and articles and editor image upload works', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $catA = Category::factory()->create(['name' => 'Template Notion']);
    $catB = Category::factory()->create(['name' => 'Worksheet Anak']);

    Product::factory()->create(['title' => 'Sistem Keuangan UMKM', 'category_id' => $catA->id, 'is_active' => true]);
    Product::factory()->create(['title' => 'Draft Produk Rahasia', 'category_id' => $catB->id, 'is_active' => false]);

    Article::create([
        'title' => 'Panduan Pembukuan',
        'slug' => 'panduan-pembukuan',
        'content' => '<p>Isi panduan</p>',
        'category_id' => $catA->id,
        'is_published' => true,
    ]);
    Article::create([
        'title' => 'Draft Artikel',
        'slug' => 'draft-artikel',
        'content' => '<p>Isi draft</p>',
        'category_id' => $catB->id,
        'is_published' => false,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.products.index', ['search' => 'Keuangan', 'category_id' => $catA->id, 'status' => 'active']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('products.data', 1));

    $this->actingAs($admin)
        ->get(route('admin.categories.index', ['search' => 'Worksheet']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('categories.data', 1));

    $this->actingAs($admin)
        ->get(route('admin.articles.index', ['search' => 'Pembukuan', 'status' => 'published']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('articles.data', 1));

    // Member cannot upload to editor endpoint
    $this->actingAs($member)
        ->postJson(route('admin.editor.upload'), [
            'file' => UploadedFile::fake()->image('inline.png'),
        ])
        ->assertRedirect(route('member.dashboard'));

    // Admin can upload image and HtmlSanitizer keeps Trix figure + img
    $uploadResponse = $this->actingAs($admin)
        ->postJson(route('admin.editor.upload'), [
            'file' => UploadedFile::fake()->image('inline.png'),
        ])
        ->assertCreated();

    $uploadedUrl = $uploadResponse->json('url');
    expect($uploadedUrl)->toStartWith('/storage/editor/');

    $sanitized = HtmlSanitizer::sanitize(
        '<figure data-trix-attachment="{}" data-trix-content-type="image/png"><img src="'.$uploadedUrl.'" alt="Ilustrasi"><figcaption>Keterangan</figcaption></figure>'
    );

    expect($sanitized)->toContain('<figure')
        ->toContain('src="'.$uploadedUrl.'"')
        ->toContain('<figcaption>Keterangan</figcaption>');
});

test('admin can set custom seo meta title and description on products and storefront renders them', function () {
    config()->set('inertia.ssr.enabled', false);
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Starter Kit Kasir',
        'category_id' => $category->id,
        'description' => '<p>Deskripsi panjang produk kasir digital.</p>',
        'meta_title' => 'Aplikasi Kasir UMKM Siap Pakai | Miguna',
        'meta_description' => 'Kelola stok dan penjualan toko lebih rapi dengan Starter Kit Kasir.',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'is_active' => true,
        'variations' => [
            [
                'name' => 'Lisensi Personal',
                'price' => 199000,
                'delivery_type' => 'url',
                'file_url' => 'https://drive.google.com/drive/folders/kasir-demo',
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::where('title', 'Starter Kit Kasir')->firstOrFail();

    expect($product->meta_title)->toBe('Aplikasi Kasir UMKM Siap Pakai | Miguna')
        ->and($product->meta_description)->toBe('Kelola stok dan penjualan toko lebih rapi dengan Starter Kit Kasir.');

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertSee('<title>Aplikasi Kasir UMKM Siap Pakai | Miguna</title>', false)
        ->assertSee('<meta name="description" content="Kelola stok dan penjualan toko lebih rapi dengan Starter Kit Kasir.">', false);

    // Updating to empty clears custom SEO back to automatic title/description fallback
    $this->actingAs($admin)->put(route('admin.products.update', $product), [
        'title' => 'Starter Kit Kasir',
        'category_id' => $category->id,
        'description' => '<p>Deskripsi ringkas otomatis.</p>',
        'meta_title' => '',
        'meta_description' => '',
        'is_active' => true,
        'variations' => [
            [
                'id' => $product->variations()->firstOrFail()->id,
                'name' => 'Lisensi Personal',
                'price' => 199000,
                'delivery_type' => 'url',
                'file_url' => 'https://drive.google.com/drive/folders/kasir-demo',
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $product->refresh();
    expect($product->meta_title)->toBeNull()
        ->and($product->meta_description)->toBeNull();

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertSee('<meta name="description" content="Deskripsi ringkas otomatis.">', false);
});

test('admin products index respects allowed per_page values and falls back to 10 for invalid input', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    Product::factory()->count(12)->create([
        'category_id' => $category->id,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.products.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Products/Index')
            ->has('products.data', 10)
            ->where('products.total', 12)
            ->where('filters.per_page', 10)
        );

    $this->actingAs($admin)
        ->get(route('admin.products.index', ['per_page' => 25]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Products/Index')
            ->has('products.data', 12)
            ->where('products.total', 12)
            ->where('filters.per_page', 25)
        );

    $this->actingAs($admin)
        ->get(route('admin.products.index', ['per_page' => 999]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Products/Index')
            ->has('products.data', 10)
            ->where('products.total', 12)
            ->where('filters.per_page', 10)
        );
});

test('admin products index orders tied created_at deterministically by id descending and limits variation payload', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['name' => 'Template Bisnis']);
    $timestamp = now()->subDay()->startOfSecond();

    $first = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Pertama',
        'created_at' => $timestamp,
        'updated_at' => $timestamp,
    ]);

    $second = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Kedua',
        'created_at' => $timestamp,
        'updated_at' => $timestamp,
    ]);

    ProductVariation::factory()->create([
        'product_id' => $second->id,
        'price' => 99000,
        'is_active' => true,
        'file_url' => 'https://drive.google.com/drive/folders/secret-folder',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.products.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Products/Index')
            ->where('products.data.0.id', $second->id)
            ->where('products.data.1.id', $first->id)
            ->where('products.data.0.category.id', $category->id)
            ->where('products.data.0.category.name', 'Template Bisnis')
            ->has('products.data.0.variations.0', fn (Assert $variation) => $variation
                ->hasAll(['id', 'product_id', 'price', 'is_active'])
                ->missing('file_url')
                ->missing('file_path')
            )
        );
});

test('admin product store generates clean unique slugs without random suffix and supports custom slug', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $basePayload = fn (array $overrides = []): array => array_merge([
        'title' => 'Loan Tracker Pencatat Hutang',
        'category_id' => $category->id,
        'description' => '<p>Aplikasi pencatat hutang.</p>',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'is_active' => true,
        'variations' => [
            [
                'name' => 'Personal',
                'price' => 99000,
                'delivery_type' => 'url',
                'file_url' => 'https://example.com/loan-tracker',
            ],
        ],
    ], $overrides);

    $this->actingAs($admin)
        ->post(route('admin.products.store'), $basePayload())
        ->assertRedirect(route('admin.products.index'));

    $first = Product::query()->latest('id')->firstOrFail();
    expect($first->slug)->toBe('loan-tracker-pencatat-hutang');

    // Second product with identical title appends clean numeric suffix
    $this->actingAs($admin)
        ->post(route('admin.products.store'), $basePayload())
        ->assertRedirect(route('admin.products.index'));

    $second = Product::query()->latest('id')->firstOrFail();
    expect($second->slug)->toBe('loan-tracker-pencatat-hutang-2');

    // Custom slug is normalized cleanly
    $this->actingAs($admin)
        ->post(route('admin.products.store'), $basePayload([
            'title' => 'Produk Khusus',
            'slug' => '  Paket Hemat 2027! ',
        ]))
        ->assertRedirect(route('admin.products.index'));

    $third = Product::query()->latest('id')->firstOrFail();
    expect($third->slug)->toBe('paket-hemat-2027');

    // Duplicate custom slug is rejected
    $this->actingAs($admin)
        ->post(route('admin.products.store'), $basePayload([
            'title' => 'Produk Duplikat',
            'slug' => 'paket-hemat-2027',
        ]))
        ->assertSessionHasErrors('slug');
});

test('changing product slug creates 301 redirect preserving query parameters and prevents redirect loops', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Loan Tracker',
        'slug' => 'loan-tracker-6b30e613c2fcc',
        'is_active' => true,
    ]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Personal',
        'price' => 99000,
        'is_active' => true,
        'file_url' => 'https://example.com/loan-tracker',
    ]);

    $updatePayload = fn (string $slug): array => [
        'title' => $product->title,
        'slug' => $slug,
        'category_id' => $category->id,
        'description' => $product->description,
        'is_active' => true,
        'variations' => [
            [
                'id' => $variation->id,
                'name' => $variation->name,
                'price' => $variation->price,
                'delivery_type' => 'url',
                'file_url' => 'https://example.com/loan-tracker',
            ],
        ],
    ];

    $this->actingAs($admin)
        ->put(route('admin.products.update', $product), $updatePayload('loan-tracker-pencatat-hutang'))
        ->assertRedirect(route('admin.products.index'));

    expect($product->fresh()->slug)->toBe('loan-tracker-pencatat-hutang')
        ->and(ProductSlugRedirect::query()->where('old_slug', 'loan-tracker-6b30e613c2fcc')->value('product_id'))
        ->toBe($product->id);

    // Old slug redirects 301 while preserving attribution query parameters
    $redirectResponse = $this->get('/products/loan-tracker-6b30e613c2fcc?utm_source=whatsapp&fbclid=IwAR_123');
    $redirectResponse->assertStatus(301);
    $location = (string) $redirectResponse->headers->get('Location');
    expect($location)
        ->toStartWith(route('products.show', 'loan-tracker-pencatat-hutang').'?')
        ->toContain('utm_source=whatsapp')
        ->toContain('fbclid=IwAR_123');

    // New slug serves 200 OK
    $this->get('/products/loan-tracker-pencatat-hutang')->assertOk();

    // Switching back to the old slug removes stale redirect to avoid loops
    $this->actingAs($admin)
        ->put(route('admin.products.update', $product), $updatePayload('loan-tracker-6b30e613c2fcc'))
        ->assertRedirect(route('admin.products.index'));

    expect(ProductSlugRedirect::query()->where('old_slug', 'loan-tracker-6b30e613c2fcc')->exists())->toBeFalse()
        ->and(ProductSlugRedirect::query()->where('old_slug', 'loan-tracker-pencatat-hutang')->value('product_id'))
        ->toBe($product->id);

    $this->get('/products/loan-tracker-6b30e613c2fcc')->assertOk();
    $this->get('/products/loan-tracker-pencatat-hutang')
        ->assertStatus(301)
        ->assertRedirect(route('products.show', 'loan-tracker-6b30e613c2fcc'));

    // Inactive product redirect returns 404 to guests
    $product->update(['is_active' => false]);
    auth()->logout();
    $this->get('/products/loan-tracker-pencatat-hutang')->assertNotFound();
});
