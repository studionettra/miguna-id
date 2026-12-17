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
