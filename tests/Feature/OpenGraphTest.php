<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\ShareLink;
use App\Models\User;
use App\Services\OpenGraphImageService;
use App\Support\MaintenanceMode;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('public pages and auth pages emit complete Open Graph tags falling back to og-default.jpg', function (string $uri) {
    $response = $this->get($uri);

    $response->assertOk()
        ->assertSee('property="og:site_name"', false)
        ->assertSee('property="og:locale" content="id_ID"', false)
        ->assertSee('property="og:title"', false)
        ->assertSee('property="og:description"', false)
        ->assertSee('property="og:image" content="'.asset('/images/og-default.jpg'), false)
        ->assertSee('property="og:image:width" content="1200"', false)
        ->assertSee('property="og:image:height" content="630"', false)
        ->assertSee('property="og:image:type" content="image/jpeg"', false)
        ->assertSee('name="twitter:card" content="summary_large_image"', false)
        ->assertSee('name="twitter:image" content="'.asset('/images/og-default.jpg'), false);
})->with([
    'home' => ['/'],
    'products index' => ['/products'],
    'bundles index' => ['/bundles'],
    'articles index' => ['/articles'],
    'terms' => ['/terms'],
    'login page without explicit meta' => ['/login'],
]);

test('product page generates compressed 1200x630 JPEG OG image and emits product price metadata', function () {
    Storage::fake('public');

    $category = Category::factory()->create(['is_active' => true]);
    $coverPath = UploadedFile::fake()->image('cover.png', 1600, 900)->store('products/covers', 'public');

    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Template HRIS Lengkap',
        'slug' => 'template-hris-lengkap',
        'meta_description' => 'Kelola absensi dan payroll karyawan lebih rapi.',
        'cover_image' => $coverPath,
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 28000,
        'is_active' => true,
    ]);

    $ogService = app(OpenGraphImageService::class);
    $expectedOgPath = $ogService->ogPathFor($coverPath);
    $expectedOgUrl = url(Storage::disk('public')->url($expectedOgPath));

    $response = $this->get(route('products.show', $product->slug));

    $response->assertOk()
        ->assertSee('property="og:type" content="product"', false)
        ->assertSee('property="og:image" content="'.$expectedOgUrl.'"', false)
        ->assertSee('property="og:image:width" content="1200"', false)
        ->assertSee('property="og:image:height" content="630"', false)
        ->assertSee('property="og:image:type" content="image/jpeg"', false)
        ->assertSee('property="product:price:amount" content="28000"', false)
        ->assertSee('property="product:price:currency" content="IDR"', false)
        ->assertSee('name="twitter:image" content="'.$expectedOgUrl.'"', false);

    Storage::disk('public')->assertExists($expectedOgPath);

    $ogFullPath = Storage::disk('public')->path($expectedOgPath);
    $dimensions = getimagesize($ogFullPath);
    expect($dimensions)->toBeArray()
        ->and($dimensions[0])->toBe(1200)
        ->and($dimensions[1])->toBe(630)
        ->and($dimensions['mime'])->toBe('image/jpeg')
        ->and(filesize($ogFullPath))->toBeLessThanOrEqual(240 * 1024);
});

test('product with missing cover file falls back safely to og-default.jpg', function () {
    Storage::fake('public');

    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'slug' => 'produk-tanpa-file-cover',
        'cover_image' => 'products/covers/hilang.png',
        'is_active' => true,
    ]);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertSee('property="og:image" content="'.asset('/images/og-default.jpg'), false)
        ->assertSee('property="og:image:type" content="image/jpeg"', false);
});

test('article page generates compressed 1200x630 JPEG OG image', function () {
    Storage::fake('public');

    $author = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $coverPath = UploadedFile::fake()->image('article.png', 1600, 900)->store('articles', 'public');

    $article = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $category->id,
        'title' => 'Panduan Praktis Bisnis Digital',
        'slug' => 'panduan-praktis-bisnis-digital',
        'excerpt' => 'Langkah memulai toko produk digital sendiri.',
        'content' => '<p>Isi panduan bisnis digital.</p>',
        'cover_image' => $coverPath,
        'is_published' => true,
        'published_at' => now()->subHour(),
    ]);

    $expectedOgPath = app(OpenGraphImageService::class)->ogPathFor($coverPath);
    $expectedOgUrl = url(Storage::disk('public')->url($expectedOgPath));

    $this->get(route('articles.show', $article->slug))
        ->assertOk()
        ->assertSee('property="og:type" content="article"', false)
        ->assertSee('property="og:image" content="'.$expectedOgUrl.'"', false)
        ->assertSee('property="og:image:width" content="1200"', false)
        ->assertSee('property="og:image:height" content="630"', false)
        ->assertSee('property="og:image:type" content="image/jpeg"', false);

    Storage::disk('public')->assertExists($expectedOgPath);
});

test('share link serves direct 200 OK product OG preview to social crawlers without recording clicks', function (string $userAgent) {
    Storage::fake('public');

    $category = Category::factory()->create(['is_active' => true]);
    $coverPath = UploadedFile::fake()->image('promo-product.png', 1600, 900)->store('products/covers', 'public');

    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'The Screen-Free Bilingual Kit',
        'meta_title' => 'Screen-Free Bilingual Kit Anak 3-6 Tahun',
        'meta_description' => 'Panduan cetak 30 hari belajar bahasa Inggris tanpa gadget.',
        'slug' => 'screen-free-bilingual-kit',
        'cover_image' => $coverPath,
        'is_active' => true,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 9999,
        'is_active' => true,
    ]);

    $link = ShareLink::create([
        'code' => 'screen-free-og',
        'name' => 'Promo WA Screen Free',
        'target_type' => 'product',
        'target_id' => $product->id,
        'target_url' => '/products/screen-free-bilingual-kit',
        'platform' => 'whatsapp',
        'placement' => 'grup_wa',
        'promo_name' => 'group_wa_test',
        'is_active' => true,
    ]);

    $expectedOgPath = app(OpenGraphImageService::class)->ogPathFor($coverPath);
    $expectedOgUrl = url(Storage::disk('public')->url($expectedOgPath));

    $response = $this->withHeaders(['User-Agent' => $userAgent])
        ->get('/go/screen-free-og');

    $response->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertSee('property="og:title" content="Screen-Free Bilingual Kit Anak 3-6 Tahun"', false)
        ->assertSee('property="og:description" content="Panduan cetak 30 hari belajar bahasa Inggris tanpa gadget."', false)
        ->assertSee('property="og:image" content="'.$expectedOgUrl.'"', false)
        ->assertSee('property="og:image:width" content="1200"', false)
        ->assertSee('property="og:image:height" content="630"', false)
        ->assertSee('property="og:type" content="product"', false)
        ->assertSee('property="product:price:amount" content="9999"', false)
        ->assertSee('name="robots" content="noindex, nofollow"', false);

    expect((string) $response->headers->get('Vary'))->toContain('User-Agent')
        ->and((string) $response->headers->get('Cache-Control'))->toContain('public')
        ->and($link->fresh()->clicks_count)->toBe(0);
})->with([
    'WhatsApp' => ['WhatsApp/2.24.16.76 A'],
    'Facebook' => ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'],
    'X / Twitter' => ['Twitterbot/1.0'],
    'Telegram' => ['TelegramBot (like TwitterBot)'],
    'LinkedIn' => ['LinkedInBot/1.0'],
]);

test('share link targeting home or custom product path serves matching OG image to social crawlers', function () {
    Storage::fake('public');

    $homeLink = ShareLink::create([
        'code' => 'beranda-wa',
        'name' => 'Share Beranda',
        'target_type' => 'home',
        'target_url' => '/',
        'platform' => 'whatsapp',
        'placement' => 'grup_wa',
        'is_active' => true,
    ]);

    $this->withHeaders(['User-Agent' => 'WhatsApp/2.23.20.0'])
        ->get('/go/'.$homeLink->code)
        ->assertOk()
        ->assertSee('property="og:image" content="'.asset('/images/og-default.jpg'), false)
        ->assertSee('property="og:type" content="website"', false);

    $category = Category::factory()->create(['is_active' => true]);
    $coverPath = UploadedFile::fake()->image('custom-prod.png', 1600, 900)->store('products/covers', 'public');
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Custom Link',
        'slug' => 'produk-custom-link',
        'cover_image' => $coverPath,
        'is_active' => true,
    ]);

    $customLink = ShareLink::create([
        'code' => 'custom-produk',
        'name' => 'Custom ke Produk',
        'target_type' => 'custom',
        'target_url' => '/products/produk-custom-link',
        'platform' => 'telegram',
        'placement' => 'grup_channel',
        'is_active' => true,
    ]);

    $expectedOgPath = app(OpenGraphImageService::class)->ogPathFor($coverPath);
    $expectedOgUrl = url(Storage::disk('public')->url($expectedOgPath));

    $this->withHeaders(['User-Agent' => 'TelegramBot (like TwitterBot)'])
        ->get('/go/'.$customLink->code)
        ->assertOk()
        ->assertSee('property="og:image" content="'.$expectedOgUrl.'"', false);
});

test('robots.txt allows social preview crawlers on /go/ while keeping /go/ disallowed for search engines', function () {
    $this->get('/robots.txt')
        ->assertOk()
        ->assertSee("User-agent: *\nDisallow: /admin", false)
        ->assertSee('Disallow: /go/', false)
        ->assertSee("User-agent: Twitterbot\nAllow: /go/", false)
        ->assertSee("User-agent: facebookexternalhit\nAllow: /go/", false)
        ->assertSee("User-agent: WhatsApp\nAllow: /go/", false)
        ->assertSee("User-agent: TelegramBot\nAllow: /go/", false);
});

test('og:generate artisan command backfills compressed OG images for products and articles', function () {
    Storage::fake('public');

    $category = Category::factory()->create(['is_active' => true]);
    $author = User::factory()->create(['role' => 'admin']);
    $productCover = UploadedFile::fake()->image('prod-backfill.png', 1600, 900)->store('products/covers', 'public');
    $articleCover = UploadedFile::fake()->image('art-backfill.png', 1600, 900)->store('articles', 'public');

    Product::factory()->create([
        'category_id' => $category->id,
        'cover_image' => $productCover,
        'is_active' => true,
    ]);
    Article::create([
        'author_id' => $author->id,
        'category_id' => $category->id,
        'title' => 'Artikel Backfill OG',
        'slug' => 'artikel-backfill-og',
        'excerpt' => 'Ringkasan artikel backfill OG.',
        'content' => '<p>Isi artikel backfill OG.</p>',
        'cover_image' => $articleCover,
        'is_published' => true,
        'published_at' => now()->subHour(),
    ]);

    $ogService = app(OpenGraphImageService::class);

    $this->artisan('og:generate')
        ->expectsOutputToContain('Dibuat: 2, Dilewati: 0, Gagal/Hilang: 0')
        ->assertSuccessful();

    Storage::disk('public')->assertExists($ogService->ogPathFor($productCover));
    Storage::disk('public')->assertExists($ogService->ogPathFor($articleCover));

    // Second run skips already generated images
    $this->artisan('og:generate')
        ->expectsOutputToContain('Dibuat: 0, Dilewati: 2, Gagal/Hilang: 0')
        ->assertSuccessful();

    // --force regenerates them
    $this->artisan('og:generate --force')
        ->expectsOutputToContain('Dibuat: 2, Dilewati: 0, Gagal/Hilang: 0')
        ->assertSuccessful();
});

test('maintenance mode page renders default Open Graph metadata', function () {
    MaintenanceMode::enable('Sedang Pemeliharaan', 'Kami sedang meningkatkan layanan Miguna.');

    $this->get('/')
        ->assertStatus(503)
        ->assertSee('property="og:image" content="'.asset('/images/og-default.jpg'), false)
        ->assertSee('property="og:image:width" content="1200"', false)
        ->assertSee('name="twitter:card" content="summary_large_image"', false);
});
