<?php

use App\Http\Controllers\SitemapController;
use App\Models\Article;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

test('sitemap returns successful response', function () {
    $response = $this->get('/sitemap.xml');

    $response->assertStatus(200);
    $response->assertHeader('Content-Type', 'application/xml');
    $response->assertSee(route('legal.terms'), false);
    $response->assertSee(route('legal.privacy'), false);
    $response->assertSee(route('legal.refund'), false);
    $response->assertSee('<lastmod>2026-12-17T00:00:00+00:00</lastmod>', false);
});

test('sitemap caches output and invalidates when product or article changes', function () {
    Cache::forget(SitemapController::CACHE_KEY);

    $this->get('/sitemap.xml')
        ->assertOk()
        ->assertDontSee('produk-seo-baru');

    expect(Cache::has(SitemapController::CACHE_KEY))->toBeTrue();

    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'slug' => 'produk-seo-baru',
        'is_active' => true,
    ]);

    expect(Cache::has(SitemapController::CACHE_KEY))->toBeFalse();

    $this->get('/sitemap.xml')
        ->assertOk()
        ->assertSee(route('products.show', $product->slug), false);

    $author = User::factory()->create(['role' => 'admin']);
    $article = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $category->id,
        'title' => 'Artikel SEO Baru',
        'slug' => 'artikel-seo-baru',
        'content' => '<p>Konten artikel SEO baru.</p>',
        'is_published' => true,
    ]);

    expect(Cache::has(SitemapController::CACHE_KEY))->toBeFalse();

    $this->get('/sitemap.xml')
        ->assertOk()
        ->assertSee(route('articles.show', $article->slug), false);
});

test('articles index returns successful response', function () {
    $response = $this->get('/articles');
    $response->assertStatus(200);
});

test('dynamic robots.txt blocks private paths and declares dynamic sitemap url', function () {
    $response = $this->get('/robots.txt');

    $response->assertStatus(200);
    expect($response->headers->get('Content-Type'))->toContain('text/plain');
    $response->assertSee('User-agent: *', false);
    $response->assertSee('Disallow: /admin', false);
    $response->assertSee('Disallow: /member', false);
    $response->assertSee('Disallow: /checkout', false);
    $response->assertSee('Disallow: /track-order', false);
    $response->assertSee('Disallow: /search/', false);
    $response->assertSee('Disallow: /go/', false);
    $response->assertSee('Sitemap: '.url('/sitemap.xml'), false);
    expect($response->headers->getCookies())->toBeEmpty()
        ->and((string) $response->headers->get('Cache-Control'))->toContain('public');

    $sitemapResponse = $this->get('/sitemap.xml');
    $sitemapResponse->assertOk();
    expect($sitemapResponse->headers->getCookies())->toBeEmpty()
        ->and((string) $sitemapResponse->headers->get('Cache-Control'))->toContain('public');
});
