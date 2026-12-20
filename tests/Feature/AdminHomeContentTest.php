<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\Tag;
use App\Models\User;
use App\Support\HomeContentDefaults;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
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

test('admin can update and reset header_nav, categories, bundles, reviews, articles, and extended featured sections', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $headerNav = [
        'show_category_dropdown' => false,
        'category_dropdown_label' => 'Jenis Produk',
        'max_dropdown_categories' => 8,
        'show_track_order_link' => false,
        'show_mobile_drawer_categories' => false,
        'show_mobile_bottom_bundle_tab' => false,
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'header_nav'), $headerNav)
        ->assertRedirect()
        ->assertSessionHas('success');

    $categoriesSection = [
        'enabled' => true,
        'eyebrow' => 'Eksplorasi',
        'title' => 'Kategori Pilihan',
        'subtitle' => 'Pilih kategori produk sesuai kebutuhan.',
        'view_all_label' => 'Semua Katalog',
        'limit' => 8,
        'sort_by' => 'name_asc',
        'show_description' => false,
        'show_product_count' => false,
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'categories_section'), $categoriesSection)
        ->assertRedirect();

    $bundlesSection = [
        'enabled' => false,
        'eyebrow' => 'Bundling',
        'title' => 'Paket Hemat Kustom',
        'subtitle' => 'Hemat lebih banyak dengan paket bundle.',
        'view_all_label' => 'Lihat Bundle',
        'limit' => 2,
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'bundles_section'), $bundlesSection)
        ->assertRedirect();

    $reviewsSection = [
        'enabled' => true,
        'eyebrow' => 'Testimoni',
        'title' => 'Kata Pembeli',
        'subtitle' => 'Pengalaman asli pembeli Miguna.',
        'limit' => 6,
        'min_rating' => 5,
        'verified_only' => false,
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'reviews_section'), $reviewsSection)
        ->assertRedirect();

    $articlesSection = [
        'enabled' => false,
        'eyebrow' => 'Edukasi',
        'title' => 'Artikel Terbaru',
        'subtitle' => 'Tips praktis produk digital.',
        'view_all_label' => 'Baca Semua',
        'limit' => 6,
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'articles_section'), $articlesSection)
        ->assertRedirect();

    $featuredSection = [
        ...HomeContentDefaults::defaults()['featured_section'],
        'show_category_tabs' => false,
        'max_category_tabs' => 3,
        'show_compare_price' => false,
        'show_free_badge' => false,
        'show_demo_badge' => false,
    ];

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'featured_section'), $featuredSection)
        ->assertRedirect();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.header_nav.show_category_dropdown', false)
            ->where('site_settings.header_nav.category_dropdown_label', 'Jenis Produk')
            ->where('site_settings.header_nav.show_mobile_bottom_bundle_tab', false)
            ->where('homeContent.categories_section.sort_by', 'name_asc')
            ->where('homeContent.categories_section.limit', 8)
            ->where('homeContent.bundles_section.enabled', false)
            ->where('homeContent.reviews_section.min_rating', 5)
            ->where('homeContent.reviews_section.verified_only', false)
            ->where('homeContent.articles_section.enabled', false)
            ->where('homeContent.featured_section.show_category_tabs', false)
            ->where('homeContent.featured_section.show_demo_badge', false)
        );

    $this->actingAs($admin)
        ->post(route('admin.home-content.reset', 'header_nav'))
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.header_nav.show_category_dropdown', true)
            ->where('site_settings.header_nav.show_mobile_bottom_bundle_tab', true)
        );
});

test('home filters active variations only, excludes article-only categories, and populates bundles, reviews, and articles', function () {
    Cache::forget(Category::NAV_CATEGORIES_CACHE_KEY);

    $admin = User::factory()->create(['role' => 'admin']);

    $sheetCategory = Category::factory()->create([
        'name' => 'Template Google Sheet',
        'slug' => 'google-sheet',
        'description' => '<p>Catatan <strong>keuangan</strong> &amp; operasional UMKM.</p>',
        'icon' => 'file-spreadsheet',
        'is_active' => true,
    ]);

    $worksheetCategory = Category::factory()->create([
        'name' => 'Worksheet PDF',
        'slug' => 'worksheet-pdf',
        'description' => 'Lembar aktivitas anak siap cetak.',
        'icon' => 'book-open',
        'is_active' => true,
    ]);

    $articleOnlyCategory = Category::factory()->create([
        'name' => 'Berita Toko',
        'slug' => 'berita-toko',
        'is_active' => true,
    ]);

    $sheetProduct = Product::factory()->create([
        'category_id' => $sheetCategory->id,
        'title' => 'Kasir UMKM Google Sheet',
        'demo_url' => 'https://demo.miguna.id/kasir-sheet',
        'is_active' => true,
        'is_featured' => true,
    ]);

    // Inactive cheaper variation must NOT be loaded on home
    ProductVariation::factory()->create([
        'product_id' => $sheetProduct->id,
        'name' => 'Arsip Lama',
        'price' => 10000,
        'is_active' => false,
    ]);
    $activeSheetVariation = ProductVariation::factory()->create([
        'product_id' => $sheetProduct->id,
        'name' => 'Lisensi UMKM',
        'price' => 99000,
        'compare_at_price' => 149000,
        'is_active' => true,
    ]);

    $worksheetProduct = Product::factory()->create([
        'category_id' => $worksheetCategory->id,
        'title' => 'Worksheet Belajar Membaca',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $worksheetProduct->id,
        'name' => 'Sampel Gratis',
        'price' => 0,
        'is_active' => true,
    ]);

    // Available bundle (2 active products)
    $bundle = ProductBundle::create([
        'name' => 'Paket Hemat UMKM & Keluarga',
        'slug' => 'paket-hemat-umkm-keluarga',
        'description' => 'Gabungan produk populer.',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$sheetProduct->id, $worksheetProduct->id]);

    // Approved verified 5-star review (should show) + unverified / low-rating reviews (filtered out by defaults)
    $order = Order::factory()->create(['user_id' => $admin->id, 'status' => 'paid']);
    $reviewItems = collect([1, 2, 3])->map(fn () => OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $sheetProduct->id,
        'product_variation_id' => $activeSheetVariation->id,
        'price' => 99000,
    ]));

    Review::factory()->create([
        'user_id' => $admin->id,
        'order_item_id' => $reviewItems[0]->id,
        'product_id' => $sheetProduct->id,
        'customer_name' => 'Rina Kusuma',
        'rating' => 5,
        'comment' => 'Sangat membantu pencatatan harian toko kami.',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);
    Review::factory()->create([
        'user_id' => $admin->id,
        'order_item_id' => $reviewItems[1]->id,
        'product_id' => $sheetProduct->id,
        'customer_name' => 'Tamu Belum Verifikasi',
        'rating' => 5,
        'comment' => 'Tidak boleh tampil saat verified_only aktif.',
        'is_approved' => true,
        'is_verified_buyer' => false,
    ]);
    Review::factory()->create([
        'user_id' => $admin->id,
        'order_item_id' => $reviewItems[2]->id,
        'product_id' => $sheetProduct->id,
        'customer_name' => 'Rating Rendah',
        'rating' => 3,
        'comment' => 'Rating di bawah batas minimum.',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    // Published article + draft article
    Article::create([
        'user_id' => $admin->id,
        'category_id' => $articleOnlyCategory->id,
        'title' => 'Cara Menyalin Template Google Sheet',
        'slug' => 'cara-menyalin-template-google-sheet',
        'excerpt' => 'Panduan singkat menyalin file Google Sheet ke Drive pribadi.',
        'content' => '<p>Isi panduan lengkap.</p>',
        'is_published' => true,
        'published_at' => now(),
    ]);
    Article::create([
        'user_id' => $admin->id,
        'category_id' => $articleOnlyCategory->id,
        'title' => 'Draf Artikel Belum Terbit',
        'slug' => 'draf-artikel-belum-terbit',
        'excerpt' => 'Belum terbit.',
        'content' => '<p>Draf.</p>',
        'is_published' => false,
        'published_at' => null,
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('categories', 2)
            ->has('nav_categories', 2)
            ->where('categories', function ($cats) {
                $slugs = collect($cats)->pluck('slug')->all();
                $sheet = collect($cats)->firstWhere('slug', 'google-sheet');

                return ! in_array('berita-toko', $slugs, true)
                    && $sheet !== null
                    && $sheet['icon'] === 'file-spreadsheet'
                    && $sheet['plain_description'] === 'Catatan keuangan & operasional UMKM.';
            })
            ->where('featuredProducts', function ($products) use ($sheetProduct) {
                $sheet = collect($products)->firstWhere('id', $sheetProduct->id);

                return $sheet !== null
                    && count($sheet['variations']) === 1
                    && (float) $sheet['variations'][0]['price'] === 99000.0;
            })
            ->has('featuredProductsByCategory.google-sheet', 1)
            ->has('featuredProductsByCategory.worksheet-pdf', 1)
            ->has('homeBundles', 1)
            ->where('homeBundles.0.slug', 'paket-hemat-umkm-keluarga')
            ->has('homeReviews', 1)
            ->where('homeReviews.0.customer_name', 'Rina Kusuma')
            ->has('homeArticles', 1)
            ->where('homeArticles.0.slug', 'cara-menyalin-template-google-sheet')
        );

    // Admin HomeContent index reports accurate live data counts
    $this->actingAs($admin)
        ->get(route('admin.home-content.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('activeProductCategoryCount', 2)
            ->where('availableBundleCount', 1)
            ->where('approvedReviewCount', 1)
            ->where('publishedArticleCount', 1)
        );
});

test('admin can assign whitelisted category icon and cache invalidates nav_categories', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Reject unknown icon
    $this->actingAs($admin)
        ->post(route('admin.categories.store'), [
            'name' => 'Template Canva',
            'icon' => 'invalid-icon-name',
            'is_active' => true,
        ])
        ->assertSessionHasErrors(['icon']);

    // Accept whitelisted icon
    $this->actingAs($admin)
        ->post(route('admin.categories.store'), [
            'name' => 'Template Canva',
            'icon' => 'palette',
            'is_active' => true,
        ])
        ->assertRedirect(route('admin.categories.index'));

    $category = Category::where('name', 'Template Canva')->firstOrFail();
    expect($category->icon)->toBe('palette');

    // Warm nav_categories cache, then add an active product -> cache must invalidate
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('nav_categories', 0));

    Product::factory()->create([
        'category_id' => $category->id,
        'is_active' => true,
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('nav_categories', 1)
            ->where('nav_categories.0.icon', 'palette')
        );
});

test('admin can toggle floating whatsapp button visibility via footer settings and reset to default', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Default is enabled
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.footer.whatsapp_cta_enabled', true)
        );

    $footerPayload = HomeContentDefaults::defaults()['footer'];
    $footerPayload['whatsapp_cta_enabled'] = false;

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'footer'), $footerPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.footer.whatsapp_cta_enabled', false)
        );

    // Reset restores enabled = true
    $this->actingAs($admin)
        ->post(route('admin.home-content.reset', 'footer'))
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.footer.whatsapp_cta_enabled', true)
        );
});

test('admin can configure bento buying guide layout mode, payment methods strip, and reset to 3 default steps', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Default uses steps mode with 3 steps and DOKU payment methods strip
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.bento.layout_mode', 'steps')
            ->where('homeContent.bento.show_payment_methods', true)
            ->has('homeContent.bento.cards', 3)
        );

    // Reject unknown layout_mode
    $invalidPayload = HomeContentDefaults::defaults()['bento'];
    $invalidPayload['layout_mode'] = 'unknown-mode';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'bento'), $invalidPayload)
        ->assertSessionHasErrors(['layout_mode']);

    // Switch to classic bento mode, hide payment methods, and allow empty eyebrow
    $customPayload = HomeContentDefaults::defaults()['bento'];
    $customPayload['layout_mode'] = 'bento';
    $customPayload['eyebrow'] = '';
    $customPayload['show_payment_methods'] = false;
    $customPayload['payment_methods_label'] = 'QRIS, Virtual Account';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'bento'), $customPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.bento.layout_mode', 'bento')
            ->where('homeContent.bento.show_payment_methods', false)
            ->where('homeContent.bento.payment_methods_label', 'QRIS, Virtual Account')
        );

    // Reset restores steps mode with 3 default buying steps
    $this->actingAs($admin)
        ->post(route('admin.home-content.reset', 'bento'))
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.bento.layout_mode', 'steps')
            ->where('homeContent.bento.show_payment_methods', true)
            ->has('homeContent.bento.cards', 3)
        );
});

test('admin can configure hero search visibility, chip source, free tab, member benefit note, and blank optional eyebrows', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Reject invalid search_bar_visibility and chip_source
    $invalidHero = HomeContentDefaults::defaults()['hero'];
    $invalidHero['search_bar_visibility'] = 'desktop_only';
    $invalidHero['chip_source'] = 'unknown';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $invalidHero)
        ->assertSessionHasErrors(['search_bar_visibility', 'chip_source']);

    // Save valid hero conversion options
    $validHero = HomeContentDefaults::defaults()['hero'];
    $validHero['search_bar_visibility'] = 'hidden';
    $validHero['chip_source'] = 'tags';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $validHero)
        ->assertRedirect()
        ->assertSessionHas('success');

    // Save featured_section with blank eyebrow and disabled free tab
    $featuredPayload = HomeContentDefaults::defaults()['featured_section'];
    $featuredPayload['eyebrow'] = '';
    $featuredPayload['show_free_tab'] = false;

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'featured_section'), $featuredPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    // Save bento with custom member_benefit_note
    $bentoPayload = HomeContentDefaults::defaults()['bento'];
    $bentoPayload['member_benefit_note'] = 'Daftar akun gratis dengan email yang sama agar riwayat tersimpan.';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'bento'), $bentoPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    // Save FAQ with blank badge_text
    $faqPayload = HomeContentDefaults::defaults()['faq'];
    $faqPayload['badge_text'] = '';

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'faq'), $faqPayload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('homeContent.hero.search_bar_visibility', 'hidden')
            ->where('homeContent.hero.chip_source', 'tags')
            ->where('homeContent.featured_section.eyebrow', '')
            ->where('homeContent.featured_section.show_free_tab', false)
            ->where('homeContent.bento.member_benefit_note', 'Daftar akun gratis dengan email yang sama agar riwayat tersimpan.')
            ->where('homeContent.faq.badge_text', '')
        );
});

test('home populates freeProducts, heroTags, hasAvailableBundles, and admin bundle CTA warnings accurately', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['name' => 'Worksheet PDF', 'is_active' => true]);

    $freeProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Worksheet Angka Gratis',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $freeProduct->id,
        'name' => 'Sampel PDF',
        'price' => 0,
        'is_active' => true,
    ]);

    $paidProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Template Kasir UMKM',
        'is_active' => true,
    ]);
    // Inactive Rp 0 variation must NOT classify paidProduct as free
    ProductVariation::factory()->create([
        'product_id' => $paidProduct->id,
        'name' => 'Promo Lama',
        'price' => 0,
        'is_active' => false,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $paidProduct->id,
        'name' => 'Lisensi UMKM',
        'price' => 45000,
        'is_active' => true,
    ]);

    $activeTag = Tag::create(['name' => 'Keuangan UMKM', 'slug' => 'keuangan-umkm']);
    $unusedTag = Tag::create(['name' => 'Tag Kosong', 'slug' => 'tag-kosong']);
    $paidProduct->tags()->attach($activeTag->id);

    // Enable tag chips on hero
    $heroPayload = HomeContentDefaults::defaults()['hero'];
    $heroPayload['chip_source'] = 'tags';
    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'hero'), $heroPayload)
        ->assertRedirect();

    // Without bundles: hasAvailableBundles = false, freeProducts = 1, heroTags = 1
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('hasAvailableBundles', false)
            ->has('freeProducts', 1)
            ->where('freeProducts.0.id', $freeProduct->id)
            ->has('heroTags', 1)
            ->where('heroTags.0.slug', 'keuangan-umkm')
        );

    // Admin sees bundle CTA warnings and accurate counts
    $this->actingAs($admin)
        ->get(route('admin.home-content.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('freeProductCount', 1)
            ->where('activeTagCount', 1)
            ->where('heroBundleCtaWarning', fn ($w) => is_string($w) && str_contains($w, '/bundles'))
            ->where('bentoBundleCtaWarning', fn ($w) => is_string($w) && str_contains($w, '/bundles'))
        );

    // Create an available bundle -> hasAvailableBundles becomes true even when bundles_section is disabled, and admin warnings disappear
    $bundle = ProductBundle::create([
        'name' => 'Paket Lengkap',
        'slug' => 'paket-lengkap',
        'description' => 'Dua produk aktif.',
        'discount_percentage' => 15,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$freeProduct->id, $paidProduct->id]);

    $bundlesPayload = HomeContentDefaults::defaults()['bundles_section'];
    $bundlesPayload['enabled'] = false;
    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'bundles_section'), $bundlesPayload)
        ->assertRedirect();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('hasAvailableBundles', true)
            ->has('homeBundles', 0)
        );

    $this->actingAs($admin)
        ->get(route('admin.home-content.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('heroBundleCtaWarning', null)
            ->where('bentoBundleCtaWarning', null)
        );
});
