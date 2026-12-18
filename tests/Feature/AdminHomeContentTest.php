<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\SiteSetting;
use App\Models\User;
use App\Support\HomeContentDefaults;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('guest and member cannot access or mutate home content editor', function () {
    $member = User::factory()->create(['role' => 'member']);

    $this->get(route('admin.home-content.index'))
        ->assertRedirect(route('login'));

    $this->actingAs($member)
        ->get(route('admin.home-content.index'))
        ->assertRedirect(route('member.dashboard'));

    $this->actingAs($member)
        ->put(route('admin.home-content.update', 'faq'), [])
        ->assertRedirect(route('member.dashboard'));

    $this->actingAs($member)
        ->post(route('admin.home-content.reset', 'faq'))
        ->assertRedirect(route('member.dashboard'));
});

test('admin can view home content editor page with defaults', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('admin.home-content.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/HomeContent/Index')
            ->has('sections.hero')
            ->has('sections.trust_bar.items', 4)
            ->has('sections.bento')
            ->has('sections.featured_section')
            ->has('sections.faq.items', 5)
            ->has('sections.footer.products_column.links', 4)
            ->has('sections.footer.legal_column.links', 3)
            ->has('sections.seo')
        );
});

test('admin can update hero, trust bar, bento, faq, seo, and footer sections and changes reflect on home', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['badge_text'] = 'Rilis Katalog Terbaru';
    $heroPayload['title_prefix'] = 'Koleksi aset digital untuk';
    $heroPayload['title_highlight'] = 'bisnis dan pendidikan.';
    $heroPayload['mockup']['enabled'] = false;

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $heroPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $faqPayload = [
        'enabled' => true,
        'badge_text' => 'Bantuan Cepat',
        'title' => 'Tanya Jawab Pelanggan',
        'subtitle' => 'Informasi penting seputar akses file.',
        'items' => [
            ['question' => 'Bagaimana cara unduh?', 'answer' => 'Masuk ke dasbor member setelah bayar.'],
        ],
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'faq'), $faqPayload)
        ->assertRedirect();

    $footerPayload = HomeContentDefaults::defaults()['footer'];
    $footerPayload['description'] = 'Deskripsi toko kustom dari admin.';
    $footerPayload['trust_badge'] = 'Transaksi Aman DOKU';
    $footerPayload['products_column']['title'] = 'Etalase';
    $footerPayload['products_column']['links'] = [
        ['label' => 'Semua Produk', 'href' => '/products', 'is_external' => false],
    ];
    $footerPayload['legal_column']['links'] = [
        ['label' => 'Ketentuan Layanan', 'href' => '/terms', 'is_external' => false],
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'footer'), $footerPayload)
        ->assertRedirect();

    $seoPayload = [
        'page_title' => 'Beranda Kustom Miguna',
        'meta_title' => 'Miguna Custom SEO Title',
        'meta_description' => 'Deskripsi SEO kustom untuk halaman beranda.',
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'seo'), $seoPayload)
        ->assertRedirect();

    $response = $this->get(route('home'));

    $response->assertOk()
        ->assertViewHas('meta', function (array $meta) {
            return $meta['title'] === 'Miguna Custom SEO Title'
                && $meta['description'] === 'Deskripsi SEO kustom untuk halaman beranda.';
        })
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.hero.badge_text', 'Rilis Katalog Terbaru')
            ->where('homeContent.hero.mockup.enabled', false)
            ->has('homeContent.faq.items', 1)
            ->where('homeContent.faq.items.0.question', 'Bagaimana cara unduh?')
            ->where('homeContent.seo.page_title', 'Beranda Kustom Miguna')
            ->where('site_settings.footer.description', 'Deskripsi toko kustom dari admin.')
            ->where('site_settings.footer.products_column.title', 'Etalase')
            ->has('site_settings.footer.products_column.links', 1)
        );
});

test('admin can reset a home content section back to defaults', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $trustBar = HomeContentDefaults::defaults()['trust_bar'];
    $trustBar['enabled'] = false;
    $trustBar['items'] = [
        [
            'icon' => 'star',
            'color_theme' => 'amber',
            'title' => 'Custom Item',
            'description' => 'Custom description',
        ],
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'trust_bar'), $trustBar)
        ->assertRedirect();

    expect(SiteSetting::getJson('home_trust_bar')['enabled'])->toBeFalse();

    $this->actingAs($admin)
        ->post(route('admin.home-content.reset', 'trust_bar'))
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.trust_bar.enabled', true)
            ->has('homeContent.trust_bar.items', 4)
        );
});

test('home content validation rejects unsafe javascript hrefs and unknown icons', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['primary_cta']['href'] = 'javascript:alert(1)';
    $heroPayload['mockup']['badge_top']['icon'] = 'non-existent-icon';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $heroPayload)
        ->assertSessionHasErrors([
            'primary_cta.href',
            'mockup.badge_top.icon',
        ]);
});

test('admin can mark older products as featured with order and toggle featured status', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Produk Unggulan Pertama',
        'category_id' => $category->id,
        'description' => 'Deskripsi produk',
        'cover_image' => UploadedFile::fake()->image('cover.jpg'),
        'is_featured' => true,
        'featured_order' => 2,
        'variations' => [
            [
                'name' => 'Personal',
                'price' => 50000,
                'file_url' => 'https://drive.google.com/file/d/abc/view',
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::where('title', 'Produk Unggulan Pertama')->firstOrFail();
    expect($product->is_featured)->toBeTrue()
        ->and($product->featured_order)->toBe(2);

    $this->actingAs($admin)
        ->patch(route('admin.products.toggle-featured', $product))
        ->assertRedirect();

    expect($product->fresh()->is_featured)->toBeFalse();
});

test('home respects featured_first, featured_only, and latest selection modes', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $oldFeaturedSecond = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Old Featured #2',
        'is_active' => true,
        'is_featured' => true,
        'featured_order' => 2,
        'created_at' => now()->subDays(10),
    ]);

    $oldFeaturedFirst = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Old Featured #1',
        'is_active' => true,
        'is_featured' => true,
        'featured_order' => 1,
        'created_at' => now()->subDays(9),
    ]);

    $inactiveFeatured = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Inactive Featured',
        'is_active' => false,
        'is_featured' => true,
        'featured_order' => 0,
    ]);

    $newestRegular = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Newest Regular',
        'is_active' => true,
        'is_featured' => false,
        'created_at' => now(),
    ]);

    $baseConfig = HomeContentDefaults::defaults()['featured_section'];

    // 1. featured_first (default): featured ordered first, then filled with latest active regular
    $this->actingAs($admin)->put(route('admin.home-content.update', 'featured_section'), [
        ...$baseConfig,
        'selection_mode' => 'featured_first',
        'limit' => 3,
    ])->assertRedirect();

    $this->get(route('home'))->assertInertia(fn ($page) => $page
        ->has('featuredProducts', 3)
        ->where('featuredProducts.0.id', $oldFeaturedFirst->id)
        ->where('featuredProducts.1.id', $oldFeaturedSecond->id)
        ->where('featuredProducts.2.id', $newestRegular->id)
    );

    // 2. featured_only: only active featured products appear
    $this->actingAs($admin)->put(route('admin.home-content.update', 'featured_section'), [
        ...$baseConfig,
        'selection_mode' => 'featured_only',
        'limit' => 6,
    ])->assertRedirect();

    $this->get(route('home'))->assertInertia(fn ($page) => $page
        ->has('featuredProducts', 2)
        ->where('featuredProducts.0.id', $oldFeaturedFirst->id)
        ->where('featuredProducts.1.id', $oldFeaturedSecond->id)
    );

    // 3. latest: newest active products appear regardless of featured flag
    $this->actingAs($admin)->put(route('admin.home-content.update', 'featured_section'), [
        ...$baseConfig,
        'selection_mode' => 'latest',
        'limit' => 3,
    ])->assertRedirect();

    $this->get(route('home'))->assertInertia(fn ($page) => $page
        ->has('featuredProducts', 3)
        ->where('featuredProducts.0.id', $newestRegular->id)
    );
});

test('admin can switch hero mockup to product cover image, preserve interactive settings, and home falls back when product becomes inactive', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Template Kasir UMKM',
        'slug' => 'template-kasir-umkm',
        'cover_image' => 'products/covers/kasir-umkm.webp',
        'is_active' => true,
    ]);

    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['mockup']['browser_url'] = 'miguna.id/custom-interactive';
    $heroPayload['mockup']['title'] = 'Judul Interaktif Tersimpan';
    $heroPayload['mockup']['mode'] = 'image';
    $heroPayload['mockup']['badge_top']['text'] = 'Badge Atas Tetap';
    $heroPayload['mockup']['badge_bottom']['text'] = 'Badge Bawah Tetap';
    $heroPayload['mockup']['image'] = [
        'source_type' => 'product',
        'product_id' => $product->id,
        'uploaded_path' => null,
        'alt_text' => '',
        'show_browser_frame' => false,
        'use_product_link' => true,
        'link_href' => '',
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $heroPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $storedHero = SiteSetting::getJson('home_hero');
    expect($storedHero['mockup']['mode'])->toBe('image')
        ->and($storedHero['mockup']['browser_url'])->toBe('miguna.id/custom-interactive')
        ->and($storedHero['mockup']['title'])->toBe('Judul Interaktif Tersimpan')
        ->and($storedHero['mockup']['image']['show_browser_frame'])->toBeFalse();

    $this->get(route('home'))->assertInertia(fn ($page) => $page
        ->where('heroMockupMedia.active_mode', 'image')
        ->where('heroMockupMedia.image_url', '/storage/products/covers/kasir-umkm.webp')
        ->where('heroMockupMedia.alt', 'Template Kasir UMKM')
        ->where('heroMockupMedia.href', '/products/template-kasir-umkm')
        ->where('heroMockupMedia.show_browser_frame', false)
        ->where('homeContent.hero.mockup.badge_top.text', 'Badge Atas Tetap')
        ->where('homeContent.hero.mockup.badge_bottom.text', 'Badge Bawah Tetap')
    );

    // Deactivating product triggers automatic fallback to interactive mode on home and warning in admin
    $product->update(['is_active' => false]);

    $this->get(route('home'))->assertInertia(fn ($page) => $page
        ->where('heroMockupMedia.active_mode', 'interactive')
        ->where('heroMockupMedia.image_url', null)
    );

    $this->actingAs($admin)
        ->get(route('admin.home-content.index'))
        ->assertInertia(fn ($page) => $page
            ->where('selectedProductWarning', fn ($warning) => is_string($warning) && str_contains($warning, 'nonaktif'))
        );
});

test('admin can upload, replace, and clean up manual hero mockup image via multipart spoofed put and reset', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['mockup']['mode'] = 'image';
    $heroPayload['mockup']['image'] = [
        'source_type' => 'upload',
        'product_id' => null,
        'uploaded_path' => null,
        'alt_text' => 'Banner Kampanye Beranda',
        'show_browser_frame' => true,
        'use_product_link' => false,
        'link_href' => '/products?category=umkm',
    ];

    $firstFile = UploadedFile::fake()->image('hero-first.webp', 1200, 750);

    $this->actingAs($admin)
        ->post(route('admin.home-content.update', 'hero'), [
            ...$heroPayload,
            '_method' => 'PUT',
            'mockup_image_file' => $firstFile,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $firstPath = SiteSetting::getJson('home_hero')['mockup']['image']['uploaded_path'];
    expect($firstPath)->toStartWith('home/mockup/');
    Storage::disk('public')->assertExists($firstPath);

    $this->get(route('home'))->assertInertia(fn ($page) => $page
        ->where('heroMockupMedia.active_mode', 'image')
        ->where('heroMockupMedia.image_url', "/storage/{$firstPath}")
        ->where('heroMockupMedia.alt', 'Banner Kampanye Beranda')
        ->where('heroMockupMedia.href', '/products?category=umkm')
        ->where('heroMockupMedia.show_browser_frame', true)
    );

    // Replace uploaded image and verify old file is removed
    $secondFile = UploadedFile::fake()->image('hero-second.png', 1200, 750);

    $this->actingAs($admin)
        ->post(route('admin.home-content.update', 'hero'), [
            ...$heroPayload,
            '_method' => 'PUT',
            'mockup_image_file' => $secondFile,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $secondPath = SiteSetting::getJson('home_hero')['mockup']['image']['uploaded_path'];
    expect($secondPath)->not->toBe($firstPath);
    Storage::disk('public')->assertMissing($firstPath);
    Storage::disk('public')->assertExists($secondPath);

    // Resetting hero section cleans up stored uploaded image
    $this->actingAs($admin)
        ->post(route('admin.home-content.reset', 'hero'))
        ->assertRedirect()
        ->assertSessionHas('success');

    Storage::disk('public')->assertMissing($secondPath);
});

test('hero mockup image mode validates product status, uploaded file requirement, file size, and safe href', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $inactiveProduct = Product::factory()->create([
        'category_id' => $category->id,
        'cover_image' => 'products/covers/inactive.jpg',
        'is_active' => false,
    ]);

    $baseHero = HomeContentDefaults::defaults()['hero'];

    // 1. Inactive product and unsafe link rejected
    $productPayload = $baseHero;
    $productPayload['mockup']['mode'] = 'image';
    $productPayload['mockup']['image']['source_type'] = 'product';
    $productPayload['mockup']['image']['product_id'] = $inactiveProduct->id;
    $productPayload['mockup']['image']['link_href'] = 'javascript:alert(1)';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $productPayload)
        ->assertSessionHasErrors([
            'mockup.image.product_id',
            'mockup.image.link_href',
        ]);

    // 2. Upload mode without existing or uploaded file rejected
    $uploadPayload = $baseHero;
    $uploadPayload['mockup']['mode'] = 'image';
    $uploadPayload['mockup']['image']['source_type'] = 'upload';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $uploadPayload)
        ->assertSessionHasErrors(['mockup_image_file']);

    // 3. Oversized file (> 2048 KB) rejected
    $oversizedFile = UploadedFile::fake()->image('huge.png')->size(2500);

    $this->actingAs($admin)
        ->post(route('admin.home-content.update', 'hero'), [
            ...$uploadPayload,
            '_method' => 'PUT',
            'mockup_image_file' => $oversizedFile,
        ])
        ->assertSessionHasErrors(['mockup_image_file']);
});

test('admin can configure hero featured_products mockup mode with custom tabs, real pricing, conditional demo url, and inactive fallback', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['name' => 'Google Sheet', 'is_active' => true]);

    $productWithDemo = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Kas UMKM Pro',
        'slug' => 'kas-umkm-pro',
        'meta_description' => 'Template pencatatan arus kas usaha harian.',
        'demo_url' => 'https://demo.miguna.id/kas-umkm',
        'is_active' => true,
    ]);
    $productWithDemo->variations()->create([
        'name' => 'Personal',
        'price' => 25000,
        'is_active' => true,
    ]);
    $productWithDemo->variations()->create([
        'name' => 'Tim',
        'price' => 75000,
        'is_active' => true,
    ]);

    $productWithoutDemo = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Worksheet Belajar Anak',
        'slug' => 'worksheet-belajar-anak',
        'description' => '<p>Lembar kerja cetak siap pakai untuk anak usia dini.</p>',
        'meta_description' => null,
        'demo_url' => null,
        'is_active' => true,
    ]);
    $productWithoutDemo->variations()->create([
        'name' => 'Standar',
        'price' => 15000,
        'is_active' => true,
    ]);

    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['mockup']['mode'] = 'featured_products';
    $heroPayload['mockup']['featured_products'] = [
        'card_title' => '3 Produk Pilihan',
        'card_subtitle' => 'Pilih kebutuhan harian Anda',
        'card_badge' => 'Siap Pakai',
        'cta_label' => 'Lihat Produk',
        'demo_label' => 'Live Demo',
        'items' => [
            [
                'product_id' => $productWithDemo->id,
                'tab_title' => 'Arus Kas UMKM',
                'tab_subtitle' => 'Catat pemasukan dan pengeluaran rapi',
            ],
            [
                'product_id' => $productWithoutDemo->id,
                'tab_title' => '',
                'tab_subtitle' => '',
            ],
        ],
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $heroPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('heroMockupMedia.active_mode', 'featured_products')
            ->where('heroMockupMedia.show_browser_frame', false)
            ->has('heroMockupMedia.featured_products_items', 2)
            ->where('heroMockupMedia.featured_products_items.0.id', $productWithDemo->id)
            ->where('heroMockupMedia.featured_products_items.0.tab_title', 'Arus Kas UMKM')
            ->where('heroMockupMedia.featured_products_items.0.tab_subtitle', 'Catat pemasukan dan pengeluaran rapi')
            ->where('heroMockupMedia.featured_products_items.0.min_price', 25000)
            ->where('heroMockupMedia.featured_products_items.0.variations_count', 2)
            ->where('heroMockupMedia.featured_products_items.0.demo_url', 'https://demo.miguna.id/kas-umkm')
            ->where('heroMockupMedia.featured_products_items.0.href', '/products/kas-umkm-pro')
            ->where('heroMockupMedia.featured_products_items.1.id', $productWithoutDemo->id)
            ->where('heroMockupMedia.featured_products_items.1.tab_title', 'Worksheet Belajar Anak')
            ->where('heroMockupMedia.featured_products_items.1.tab_subtitle', 'Google Sheet')
            ->where('heroMockupMedia.featured_products_items.1.demo_url', null)
        );

    // Deactivate both products -> storefront falls back to interactive and admin sees warning
    $productWithDemo->update(['is_active' => false]);
    $productWithoutDemo->update(['is_active' => false]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('heroMockupMedia.active_mode', 'interactive')
            ->has('heroMockupMedia.featured_products_items', 0)
        );

    $this->actingAs($admin)
        ->get(route('admin.home-content.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('featuredProductsWarning', fn ($val) => is_string($val) && str_contains($val, 'sedang nonaktif'))
        );
});

test('hero featured_products mode validates required active unique products and per-mode typing phrases', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $activeProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $inactiveProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => false]);

    // 1. Empty items when featured_products mode is active
    $emptyPayload = HomeContentDefaults::defaults()['hero'];
    $emptyPayload['mockup']['mode'] = 'featured_products';
    $emptyPayload['mockup']['featured_products']['items'] = [];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $emptyPayload)
        ->assertSessionHasErrors(['mockup.featured_products.items']);

    // 2. Duplicate product IDs, inactive product, and empty typing phrase rejected
    $invalidPayload = HomeContentDefaults::defaults()['hero'];
    $invalidPayload['typing_phrases_by_mode']['featured_products'] = [''];
    $invalidPayload['mockup']['mode'] = 'featured_products';
    $invalidPayload['mockup']['featured_products']['items'] = [
        ['product_id' => $activeProduct->id, 'tab_title' => 'Satu', 'tab_subtitle' => ''],
        ['product_id' => $activeProduct->id, 'tab_title' => 'Duplikat', 'tab_subtitle' => ''],
        ['product_id' => $inactiveProduct->id, 'tab_title' => 'Nonaktif', 'tab_subtitle' => ''],
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $invalidPayload)
        ->assertSessionHasErrors([
            'typing_phrases_by_mode.featured_products.0',
            'mockup.featured_products.items.0.product_id',
            'mockup.featured_products.items.1.product_id',
            'mockup.featured_products.items.2.product_id',
        ]);
});

test('admin can customize per-mode typing phrases and toggle typing animation across modes', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['typing_enabled'] = false;
    $heroPayload['typing_phrases_by_mode']['interactive'] = [
        'tim kecil dan UMKM.',
        'akses cepat tanpa antre.',
    ];
    $heroPayload['typing_phrases_by_mode']['image'] = [
        'tampilan produk unggulan.',
    ];
    $heroPayload['typing_phrases_by_mode']['featured_products'] = [
        'pilihan siap pakai setiap hari.',
        'solusi praktis untuk usaha.',
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $heroPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.hero.typing_enabled', false)
            ->where('homeContent.hero.typing_phrases_by_mode.interactive.0', 'tim kecil dan UMKM.')
            ->where('homeContent.hero.typing_phrases_by_mode.interactive.1', 'akses cepat tanpa antre.')
            ->where('homeContent.hero.typing_phrases_by_mode.image.0', 'tampilan produk unggulan.')
            ->where('homeContent.hero.typing_phrases_by_mode.featured_products.0', 'pilihan siap pakai setiap hari.')
        );
});
