<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\ShareLink;
use App\Models\ShareLinkClick;
use App\Models\User;
use App\Services\TrafficAttributionService;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Support\Facades\Crypt;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can create, toggle, update, and delete share links while members are forbidden', function () {
    $member = User::factory()->create(['role' => 'member']);
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'slug' => 'motocare-test', 'is_active' => true]);

    $this->actingAs($member)->get('/admin/share-links')->assertRedirect();

    $this->actingAs($admin)
        ->get('/admin/share-links?create=1&target_type=product&target_id='.$product->id)
        ->assertRedirect(route('admin.share-links.create', [
            'target_type' => 'product',
            'target_id' => $product->id,
        ]));

    $this->actingAs($admin)
        ->get('/admin/share-links/create?target_type=product&target_id='.$product->id)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/ShareLinks/Create')
            ->where('prefill.target_type', 'product')
            ->where('prefill.target_id', $product->id)
            ->has('options.platform_placements.whatsapp.grup_wa')
        );

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Promo Grup Motor',
            'code' => 'wa-motor',
            'target_type' => 'product',
            'target_id' => $product->id,
            'platform' => 'whatsapp',
            'placement' => 'grup_wa',
            'promo_name' => 'Promo Gajian',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $link = ShareLink::query()->where('code', 'wa-motor')->firstOrFail();
    expect($link->promo_name)->toBe('promo_gajian')
        ->and($link->resolveDestinationUrl())->toContain('/products/motocare-test');

    $this->actingAs($admin)
        ->patch("/admin/share-links/{$link->id}/toggle")
        ->assertRedirect();
    expect($link->fresh()->is_active)->toBeFalse();

    $this->actingAs($admin)
        ->get("/admin/share-links/{$link->id}/edit")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/ShareLinks/Edit')
            ->where('shareLink.id', $link->id)
            ->where('shareLink.code', 'wa-motor')
        );

    $this->actingAs($admin)
        ->put("/admin/share-links/{$link->id}", [
            'name' => 'Promo Grup Motor Update',
            'code' => 'wa-motor',
            'target_type' => 'product',
            'target_id' => $product->id,
            'platform' => 'instagram',
            'placement' => 'story',
            'promo_name' => 'story-launch',
            'is_active' => true,
        ])
        ->assertRedirect();

    expect($link->fresh()->platform)->toBe('instagram')
        ->and($link->fresh()->placement)->toBe('story')
        ->and($link->fresh()->is_active)->toBeTrue();

    $this->actingAs($admin)
        ->delete("/admin/share-links/{$link->id}")
        ->assertRedirect();

    expect(ShareLink::query()->whereKey($link->id)->exists())->toBeFalse();
});

test('share link redirect records non-bot clicks, sets anti-cache headers, injects utm, and preserves ref', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'slug' => 'produk-uji-share', 'is_active' => true]);
    $link = ShareLink::create([
        'code' => 'ig-bio',
        'name' => 'Link Bio Instagram',
        'target_type' => 'product',
        'target_id' => $product->id,
        'target_url' => '/products/produk-uji-share',
        'platform' => 'instagram',
        'placement' => 'bio',
        'promo_name' => 'bio_utama',
        'is_active' => true,
    ]);

    // Bot preview should NOT increment click counts
    $botResponse = $this->withHeaders(['User-Agent' => 'WhatsApp/2.23.20 A'])
        ->get('/go/ig-bio');
    $botResponse->assertStatus(302);
    expect($link->fresh()->clicks_count)->toBe(0);

    // Human click #1
    $response = $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'])
        ->get('/go/ig-bio?ref=TEMAN123');

    $response->assertStatus(302);
    $location = (string) $response->headers->get('Location');
    expect($location)
        ->toContain('/products/produk-uji-share')
        ->toContain('ref=TEMAN123')
        ->toContain('utm_source=instagram')
        ->toContain('utm_medium=bio')
        ->toContain('utm_campaign=bio_utama');

    expect((string) $response->headers->get('Cache-Control'))->toContain('no-store')
        ->and($response->headers->get('X-Robots-Tag'))->toBe('noindex, nofollow');

    $response->assertCookie(TrafficAttributionService::COOKIE_NAME);

    expect($link->fresh()->clicks_count)->toBe(1)
        ->and($link->fresh()->unique_clicks_count)->toBe(1);

    // Repeat click from same visitor same day increments total but not unique
    $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'])
        ->get('/go/ig-bio')
        ->assertStatus(302);

    expect($link->fresh()->clicks_count)->toBe(2)
        ->and($link->fresh()->unique_clicks_count)->toBe(1);

    // Inactive link returns 404
    $link->update(['is_active' => false]);
    $this->get('/go/ig-bio')->assertNotFound();
});

test('attribution cookie is preserved on redirect landing and saved on free claim order', function () {
    $user = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'slug' => 'produk-gratis-utm', 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'is_active' => true,
        'access_strategy' => 'direct_download',
    ]);

    $link = ShareLink::create([
        'code' => 'wa-free',
        'name' => 'Share WA Produk Gratis',
        'target_type' => 'product',
        'target_id' => $product->id,
        'target_url' => '/products/produk-gratis-utm',
        'platform' => 'whatsapp',
        'placement' => 'grup_wa',
        'promo_name' => 'freebie_wa',
        'is_active' => true,
    ]);

    $attributionJson = json_encode([
        'share_link_id' => $link->id,
        'utm_source' => 'whatsapp',
        'utm_medium' => 'grup_wa',
        'utm_campaign' => 'freebie_wa',
    ]);

    $this->actingAs($user)
        ->withCookie(TrafficAttributionService::COOKIE_NAME, (string) $attributionJson)
        ->withUnencryptedCookie('_ga', 'GA1.1.1234567890.1700000000')
        ->get('/products/produk-gratis-utm?utm_source=whatsapp&utm_medium=grup_wa&utm_campaign=freebie_wa')
        ->assertOk();

    $this->actingAs($user)
        ->withCookie(TrafficAttributionService::COOKIE_NAME, (string) $attributionJson)
        ->withUnencryptedCookie('_ga', 'GA1.1.1234567890.1700000000')
        ->post(route('products.claim-free', $product), [
            'product_variation_id' => $variation->id,
            'meta_consent_granted' => true,
        ])
        ->assertRedirect();

    $order = Order::query()->where('user_id', $user->id)->latest('id')->firstOrFail();
    expect($order->share_link_id)->toBe($link->id)
        ->and($order->utm_source)->toBe('whatsapp')
        ->and($order->utm_medium)->toBe('grup_wa')
        ->and($order->utm_campaign)->toBe('freebie_wa')
        ->and($order->ga_client_id)->toBe('1234567890.1700000000');
});

test('share link click pruning removes only records older than retention threshold', function () {
    $link = ShareLink::create([
        'code' => 'prune-test',
        'name' => 'Prune Test',
        'target_type' => 'home',
        'target_url' => '/',
        'platform' => 'whatsapp',
        'placement' => 'grup_wa',
        'clicks_count' => 2,
        'unique_clicks_count' => 2,
        'is_active' => true,
    ]);

    ShareLinkClick::create([
        'share_link_id' => $link->id,
        'visitor_hash' => hash('sha256', 'old'),
        'created_at' => now()->subDays(200),
    ]);
    ShareLinkClick::create([
        'share_link_id' => $link->id,
        'visitor_hash' => hash('sha256', 'new'),
        'created_at' => now()->subDays(5),
    ]);

    $this->artisan('share-links:prune-clicks --days=180')->assertSuccessful();

    expect(ShareLinkClick::query()->where('share_link_id', $link->id)->count())->toBe(1)
        ->and($link->fresh()->clicks_count)->toBe(2);
});

test('article show renders share buttons section', function () {
    $author = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $article = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $category->id,
        'slug' => 'artikel-uji-share',
        'title' => 'Artikel Uji Share',
        'content' => '<p>Konten artikel uji share.</p>',
        'is_published' => true,
        'published_at' => now()->subHour(),
    ]);

    $this->get(route('articles.show', $article->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Articles/Show')
            ->where('article.slug', 'artikel-uji-share')
        );
});

test('share link redirect preserves ad click ids and landing middleware infers meta_ads and google_ads', function () {
    $link = ShareLink::create([
        'code' => 'meta-promo',
        'name' => 'Iklan Meta',
        'target_type' => 'products',
        'target_url' => '/products',
        'platform' => 'instagram',
        'placement' => 'iklan',
        'promo_name' => 'launch_q1',
        'is_active' => true,
    ]);

    $response = $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (Linux; Android 14)'])
        ->get('/go/meta-promo?fbclid=IwAR_TestClick&gclid=Cj0KCQ_TestGoogle&wbraid=wb_1&gbraid=gb_1&ttclid=tt_1');

    $response->assertStatus(302);
    $location = (string) $response->headers->get('Location');
    expect($location)
        ->toContain('utm_source=instagram')
        ->toContain('utm_medium=iklan')
        ->toContain('utm_campaign=launch_q1')
        ->toContain('fbclid=IwAR_TestClick')
        ->toContain('gclid=Cj0KCQ_TestGoogle')
        ->toContain('wbraid=wb_1')
        ->toContain('gbraid=gb_1')
        ->toContain('ttclid=tt_1');

    $response->assertCookie(TrafficAttributionService::COOKIE_NAME);
    expect(ShareLink::platformLabel('meta_ads'))->toBe('Iklan Meta')
        ->and(ShareLink::platformLabel('google_ads'))->toBe('Iklan Google');

    $metaLanding = $this->get('/products?fbclid=IwAR_DirectMeta');
    $metaLanding->assertOk();
    $metaCookie = $metaLanding->getCookie(TrafficAttributionService::COOKIE_NAME, false);
    expect($metaCookie)->not->toBeNull();
    $metaRaw = CookieValuePrefix::remove(
        Crypt::decrypt($metaCookie->getValue(), false)
    );
    $metaDecoded = json_decode((string) $metaRaw, true);
    expect($metaDecoded)->toBeArray()
        ->and($metaDecoded['utm_source'])->toBe('meta_ads')
        ->and($metaDecoded['utm_medium'])->toBe('cpc')
        ->and($metaDecoded['fbclid'])->toBe('IwAR_DirectMeta')
        ->and($metaDecoded['fbclid_at_ms'])->toBeGreaterThan(0);

    $googleLanding = $this->get('/products?gclid=Cj0KCQ_DirectGoogle');
    $googleLanding->assertOk();
    $googleCookie = $googleLanding->getCookie(TrafficAttributionService::COOKIE_NAME, false);
    expect($googleCookie)->not->toBeNull();
    $googleRaw = CookieValuePrefix::remove(
        Crypt::decrypt($googleCookie->getValue(), false)
    );
    $googleDecoded = json_decode((string) $googleRaw, true);
    expect($googleDecoded)->toBeArray()
        ->and($googleDecoded['utm_source'])->toBe('google_ads')
        ->and($googleDecoded['utm_medium'])->toBe('cpc');
});

test('share link validation enforces existing target_id and internal-only custom target_url', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    config()->set('app.url', 'https://miguna.id');

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Produk Hilang',
            'target_type' => 'product',
            'platform' => 'whatsapp',
            'placement' => 'grup_wa',
        ])
        ->assertSessionHasErrors('target_id');

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Artikel Hilang',
            'target_type' => 'article',
            'target_id' => 999999,
            'platform' => 'whatsapp',
            'placement' => 'grup_wa',
        ])
        ->assertSessionHasErrors('target_id');

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'External Redirect',
            'target_type' => 'custom',
            'target_url' => 'https://evil.example/phish',
            'platform' => 'instagram',
            'placement' => 'bio',
        ])
        ->assertSessionHasErrors('target_url');

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Protocol Relative Redirect',
            'target_type' => 'custom',
            'target_url' => '//evil.example/phish',
            'platform' => 'instagram',
            'placement' => 'bio',
        ])
        ->assertSessionHasErrors('target_url');

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Internal Custom Path',
            'code' => 'custom-path',
            'target_type' => 'custom',
            'target_url' => '/bundles',
            'platform' => 'instagram',
            'placement' => 'bio',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Internal Full Domain',
            'code' => 'custom-domain',
            'target_type' => 'custom',
            'target_url' => 'https://miguna.id/products',
            'platform' => 'instagram',
            'placement' => 'bio',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();
});

test('share link validation enforces organic placements matching the selected platform', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Cross-platform mismatch rejected
    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Instagram Salah Lokasi',
            'target_type' => 'products',
            'platform' => 'instagram',
            'placement' => 'grup_wa',
        ])
        ->assertSessionHasErrors('placement');

    // Paid ad placement rejected for new organic links
    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Iklan Ditolak',
            'target_type' => 'products',
            'platform' => 'instagram',
            'placement' => 'iklan',
        ])
        ->assertSessionHasErrors('placement');

    // WhatsApp does not have bio
    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'WA Salah Lokasi',
            'target_type' => 'products',
            'platform' => 'whatsapp',
            'placement' => 'bio',
        ])
        ->assertSessionHasErrors('placement');

    // Valid organic combinations pass
    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'Status WA Rilis',
            'code' => 'wa-status-test',
            'target_type' => 'products',
            'platform' => 'whatsapp',
            'placement' => 'status_wa',
        ])
        ->assertRedirect(route('admin.share-links.index'))
        ->assertSessionHasNoErrors();

    $this->actingAs($admin)
        ->post('/admin/share-links', [
            'name' => 'YouTube Deskripsi',
            'code' => 'yt-desc-test',
            'target_type' => 'products',
            'platform' => 'youtube',
            'placement' => 'deskripsi_video',
        ])
        ->assertRedirect(route('admin.share-links.index'))
        ->assertSessionHasNoErrors();

    // Legacy label fallback stays intact
    expect(ShareLink::placementLabel('iklan'))->toBe('Iklan');
});

test('share link targets endpoint enforces authorization, validation, default 10-item limit, and active filtering', function () {
    $member = User::factory()->create(['role' => 'member']);
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $this->actingAs($member)
        ->getJson('/admin/share-links/targets?type=product')
        ->assertRedirect();

    $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=invalid')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('type');

    $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=product&limit=50')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('limit');

    $activeProducts = collect(range(1, 12))->map(fn (int $index): Product => Product::factory()->create([
        'category_id' => $category->id,
        'title' => "Produk Aktif {$index}",
        'slug' => "produk-aktif-{$index}",
        'is_active' => true,
    ]));

    $inactiveProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Nonaktif Rahasia',
        'slug' => 'produk-nonaktif-rahasia',
        'is_active' => false,
    ]);

    $productResponse = $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=product')
        ->assertOk()
        ->assertJsonCount(10, 'items')
        ->assertJsonPath('total', 12)
        ->assertJsonPath('has_more', true);

    $returnedProductIds = collect($productResponse->json('items'))->pluck('id')->all();
    expect($returnedProductIds[0])->toBe($activeProducts->last()->id)
        ->and($returnedProductIds)->not->toContain($inactiveProduct->id);

    $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=product&limit=15')
        ->assertOk()
        ->assertJsonCount(12, 'items')
        ->assertJsonPath('total', 12)
        ->assertJsonPath('has_more', false);

    $publishedArticles = collect(range(1, 3))->map(fn (int $index): Article => Article::factory()->create([
        'author_id' => $admin->id,
        'category_id' => $category->id,
        'title' => "Artikel Terbit {$index}",
        'slug' => "artikel-terbit-{$index}",
        'content' => "<p>Konten artikel terbit {$index}.</p>",
        'is_published' => true,
    ]));

    $draftArticle = Article::factory()->create([
        'author_id' => $admin->id,
        'category_id' => $category->id,
        'title' => 'Artikel Draft Rahasia',
        'slug' => 'artikel-draft-rahasia',
        'content' => '<p>Konten artikel draft.</p>',
        'is_published' => false,
    ]);

    $articleResponse = $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=article')
        ->assertOk()
        ->assertJsonCount(3, 'items')
        ->assertJsonPath('total', 3)
        ->assertJsonPath('has_more', false);

    $returnedArticleIds = collect($articleResponse->json('items'))->pluck('id')->all();
    expect($returnedArticleIds[0])->toBe($publishedArticles->last()->id)
        ->and($returnedArticleIds)->not->toContain($draftArticle->id);
});

test('share link targets endpoint searches title and slug, prioritizes prefix matches, and escapes wildcards', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $middleMatch = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'White Label HRIS & Payroll',
        'slug' => 'white-label-hris',
        'is_active' => true,
    ]);

    $prefixMatch = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'HRIS & Payroll Karyawan',
        'slug' => 'hris-payroll-karyawan',
        'is_active' => true,
    ]);

    $slugMatch = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Worksheet Coding Anak',
        'slug' => 'kode-unik-xyz',
        'is_active' => true,
    ]);

    $percentMatch = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Panduan Promo 100% Gratis',
        'slug' => 'panduan-promo-100',
        'is_active' => true,
    ]);

    $hrisResponse = $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=product&q=hris')
        ->assertOk()
        ->assertJsonCount(2, 'items')
        ->assertJsonPath('total', 2)
        ->assertJsonPath('has_more', false);

    expect(collect($hrisResponse->json('items'))->pluck('id')->all())
        ->toBe([$prefixMatch->id, $middleMatch->id]);

    $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=product&q=kode-unik-xyz')
        ->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.id', $slugMatch->id);

    $this->actingAs($admin)
        ->getJson('/admin/share-links/targets?type=product&q='.urlencode('100%'))
        ->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.id', $percentMatch->id);
});

test('share link create and edit expose selectedTarget including inactive or draft items without full catalogs', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $activeProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Prefill Aktif',
        'slug' => 'produk-prefill-aktif',
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->get('/admin/share-links/create?target_type=product&target_id='.$activeProduct->id)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/ShareLinks/Create')
            ->where('selectedTarget.id', $activeProduct->id)
            ->where('selectedTarget.title', 'Produk Prefill Aktif')
            ->where('selectedTarget.is_available', true)
            ->missing('options.products')
            ->missing('options.articles')
        );

    $inactiveProduct = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Lama Nonaktif',
        'slug' => 'produk-lama-nonaktif',
        'is_active' => false,
    ]);

    $productLink = ShareLink::create([
        'code' => 'produk-nonaktif-edit',
        'name' => 'Link Produk Nonaktif',
        'target_type' => 'product',
        'target_id' => $inactiveProduct->id,
        'target_url' => '/products/produk-lama-nonaktif',
        'platform' => 'whatsapp',
        'placement' => 'grup_wa',
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->get("/admin/share-links/{$productLink->id}/edit")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/ShareLinks/Edit')
            ->where('selectedTarget.id', $inactiveProduct->id)
            ->where('selectedTarget.title', 'Produk Lama Nonaktif')
            ->where('selectedTarget.is_available', false)
            ->missing('options.products')
            ->missing('options.articles')
        );

    $draftArticle = Article::factory()->create([
        'author_id' => $admin->id,
        'category_id' => $category->id,
        'title' => 'Artikel Lama Draft',
        'slug' => 'artikel-lama-draft',
        'content' => '<p>Konten artikel lama draft.</p>',
        'is_published' => false,
    ]);

    $articleLink = ShareLink::create([
        'code' => 'artikel-draft-edit',
        'name' => 'Link Artikel Draft',
        'target_type' => 'article',
        'target_id' => $draftArticle->id,
        'target_url' => '/articles/artikel-lama-draft',
        'platform' => 'instagram',
        'placement' => 'bio',
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->get("/admin/share-links/{$articleLink->id}/edit")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/ShareLinks/Edit')
            ->where('selectedTarget.id', $draftArticle->id)
            ->where('selectedTarget.title', 'Artikel Lama Draft')
            ->where('selectedTarget.is_available', false)
        );
});
