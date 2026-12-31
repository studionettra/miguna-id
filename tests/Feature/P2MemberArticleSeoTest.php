<?php

use App\Models\Article;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('member products index paginates and filters by search and category', function () {
    $member = User::factory()->create();
    $catTemplate = Category::factory()->create(['name' => 'Template Notion', 'slug' => 'template-notion']);
    $catEbook = Category::factory()->create(['name' => 'E-Book', 'slug' => 'e-book']);

    $order = Order::factory()->create(['user_id' => $member->id, 'status' => 'paid']);

    // 14 products in Template category (paginated at 12)
    for ($i = 1; $i <= 14; $i++) {
        $product = Product::factory()->create([
            'category_id' => $catTemplate->id,
            'title' => "Template Produktivitas {$i}",
        ]);
        $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
        Entitlement::create([
            'user_id' => $member->id,
            'product_id' => $product->id,
            'product_variation_id' => $variation->id,
            'order_id' => $order->id,
            'status' => 'active',
            'granted_at' => now(),
        ]);
    }

    $ebookProduct = Product::factory()->create([
        'category_id' => $catEbook->id,
        'title' => 'Panduan Bisnis Digital',
    ]);
    $ebookVar = ProductVariation::factory()->create(['product_id' => $ebookProduct->id]);
    Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $ebookProduct->id,
        'product_variation_id' => $ebookVar->id,
        'order_id' => $order->id,
        'status' => 'active',
        'granted_at' => now(),
    ]);

    $this->actingAs($member)
        ->get(route('member.products.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Member/Products/Index')
            ->has('entitlements.data', 12)
            ->where('entitlements.total', 15)
            ->has('categories', 2)
        );

    $this->actingAs($member)
        ->get(route('member.products.index', ['search' => 'Bisnis', 'category' => 'e-book']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('entitlements.data', 1)
            ->where('entitlements.data.0.product.id', $ebookProduct->id)
        );
});

test('member orders index paginates filters and order show includes item review', function () {
    $member = User::factory()->create();
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id, 'title' => 'Kit Desain Pro']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    for ($i = 1; $i <= 11; $i++) {
        Order::factory()->create([
            'user_id' => $member->id,
            'order_number' => "ORD-PAG-{$i}",
            'status' => $i === 1 ? 'pending' : 'paid',
        ]);
    }

    $reviewedOrder = Order::factory()->create([
        'user_id' => $member->id,
        'order_number' => 'ORD-TARGET-999',
        'status' => 'paid',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $reviewedOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    Review::create([
        'user_id' => $member->id,
        'order_item_id' => $item->id,
        'product_id' => $product->id,
        'customer_name' => $member->name,
        'rating' => 5,
        'comment' => 'Sangat membantu kerja tim!',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    $this->actingAs($member)
        ->get(route('member.orders.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Member/Orders/Index')
            ->has('orders.data', 10)
            ->where('orders.total', 12)
        );

    $this->actingAs($member)
        ->get(route('member.orders.index', ['search' => 'ORD-TARGET-999', 'status' => 'paid']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('orders.data', 1)
            ->where('orders.data.0.id', $reviewedOrder->id)
        );

    $this->actingAs($member)
        ->get(route('member.orders.show', $reviewedOrder->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Member/Orders/Show')
            ->where('order.items.0.review.rating', 5)
            ->where('order.items.0.review.comment', 'Sangat membantu kerja tim!')
        );
});

test('articles index filters by search and category and show loads related items', function () {
    $author = User::factory()->create(['role' => 'admin']);
    $catDev = Category::factory()->create(['name' => 'Developer', 'slug' => 'developer', 'is_active' => true]);
    $catBiz = Category::factory()->create(['name' => 'Bisnis', 'slug' => 'bisnis', 'is_active' => true]);

    $mainArticle = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $catDev->id,
        'title' => 'Membangun SaaS Dengan Laravel',
        'slug' => 'membangun-saas-laravel',
        'excerpt' => 'Panduan lengkap starter kit SaaS.',
        'content' => '<p>Panduan lengkap membangun SaaS dengan Laravel.</p>',
        'is_published' => true,
        'published_at' => now()->subDay(),
    ]);

    $relatedArticle = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $catDev->id,
        'title' => 'Tips Optimasi Query Eloquent',
        'slug' => 'optimasi-query-eloquent',
        'content' => '<p>Tips optimasi query Eloquent di Laravel.</p>',
        'is_published' => true,
        'published_at' => now()->subDays(2),
    ]);

    $otherArticle = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $catBiz->id,
        'title' => 'Strategi Pricing Produk Digital',
        'slug' => 'strategi-pricing',
        'content' => '<p>Strategi menentukan harga produk digital.</p>',
        'is_published' => true,
        'published_at' => now()->subDays(3),
    ]);

    $devProduct = Product::factory()->create([
        'category_id' => $catDev->id,
        'title' => 'Laravel SaaS Boilerplate',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create(['product_id' => $devProduct->id, 'price' => 250000, 'is_active' => true]);

    $this->get(route('articles.index', ['search' => 'Laravel', 'category' => 'developer']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Articles/Index')
            ->has('articles.data', 1)
            ->where('articles.data.0.id', $mainArticle->id)
            ->has('categories', 2)
        );

    $this->get(route('articles.show', $mainArticle->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Articles/Show')
            ->where('article.id', $mainArticle->id)
            ->has('relatedArticles', 2)
            ->where('relatedArticles.0.id', $relatedArticle->id)
            ->has('recommendedProducts', 1)
            ->where('recommendedProducts.0.id', $devProduct->id)
        );
});

test('home, product detail, and article detail render canonical url, meta description, and json-ld', function () {
    $author = User::factory()->create(['name' => 'Tim Miguna', 'role' => 'admin']);
    $category = Category::factory()->create(['name' => 'UI Kit', 'is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Miguna UI Design System',
        'slug' => 'miguna-ui-system',
        'description' => '<p>Komponen UI lengkap siap pakai.</p>',
        'is_active' => true,
    ]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 199000,
        'is_active' => true,
    ]);

    $order = Order::factory()->create(['user_id' => $author->id, 'status' => 'paid']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    Review::create([
        'user_id' => $author->id,
        'order_item_id' => $item->id,
        'product_id' => $product->id,
        'customer_name' => $author->name,
        'rating' => 5,
        'comment' => 'Mantap!',
        'is_approved' => true,
    ]);

    $article = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $category->id,
        'title' => 'Panduan Desain Modern',
        'slug' => 'panduan-desain-modern',
        'content' => '<p>Prinsip desain modern untuk UI dan produk digital.</p>',
        'meta_description' => 'Pelajari prinsip desain modern untuk produk digital.',
        'is_published' => true,
        'published_at' => now()->subHour(),
    ]);

    $this->get('/')
        ->assertOk()
        ->assertSee('<link rel="canonical" href="'.url('/').'">', false)
        ->assertSee('<meta name="description"', false)
        ->assertSee('"@type":"Organization"', false)
        ->assertSee('"@type":"WebSite"', false)
        ->assertSee('SearchAction', false);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertSee('<link rel="canonical" href="'.route('products.show', $product->slug).'">', false)
        ->assertSee('<meta name="description" content="Komponen UI lengkap siap pakai.">', false)
        ->assertSee('"@type":"Product"', false)
        ->assertSee('"sku":"miguna-ui-system"', false)
        ->assertSee('"@type":"Brand"', false)
        ->assertSee('"seller"', false)
        ->assertSee('"priceCurrency":"IDR"', false)
        ->assertSee('"@type":"AggregateRating"', false)
        ->assertSee('"@type":"BreadcrumbList"', false);

    $this->get(route('articles.show', $article->slug))
        ->assertOk()
        ->assertSee('<link rel="canonical" href="'.route('articles.show', $article->slug).'">', false)
        ->assertSee('<meta name="description" content="Pelajari prinsip desain modern untuk produk digital.">', false)
        ->assertSee('"@type":"Article"', false)
        ->assertSee('"@type":"BreadcrumbList"', false);
});

test('product meta description truncates on word boundaries when longer than 160 characters', function () {
    $category = Category::factory()->create(['name' => 'Web App', 'is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'MotoCare Pro',
        'slug' => 'motocare-pro-test',
        'meta_description' => 'Kelola jadwal servis, riwayat biaya, & 13 komponen motor dengan MotoCare Pro. Web App berbasis Google Sheets dengan notif Email & WA otomatis. Tanpa biaya server bulanan.',
        'is_active' => true,
    ]);

    $response = $this->get(route('products.show', $product->slug))->assertOk();
    $html = $response->getContent();

    expect(preg_match('/<meta name="description" content="([^"]*)">/', $html, $matches))->toBe(1);
    $renderedDescription = html_entity_decode($matches[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');

    expect($renderedDescription)->toEndWith('...')
        ->not->toContain('serve...')
        ->toContain('Tanpa biaya...');
    expect(mb_strlen($renderedDescription))->toBeLessThanOrEqual(160);
});

test('article meta description truncates on word boundaries when longer than 160 characters', function () {
    $author = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $article = Article::factory()->create([
        'author_id' => $author->id,
        'category_id' => $category->id,
        'slug' => 'artikel-deskripsi-panjang',
        'title' => 'Artikel Deskripsi Panjang',
        'content' => '<p>Konten artikel deskripsi panjang.</p>',
        'meta_description' => 'Panduan lengkap mengatur operasional toko digital, mengelola stok produk digital, meningkatkan penjualan lewat WhatsApp, dan membaca laporan keuangan usaha setiap bulan.',
        'is_published' => true,
        'published_at' => now()->subHour(),
    ]);

    $response = $this->get(route('articles.show', $article->slug))->assertOk();
    $html = $response->getContent();

    expect(preg_match('/<meta name="description" content="([^"]*)">/', $html, $matches))->toBe(1);
    $renderedDescription = html_entity_decode($matches[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');

    expect($renderedDescription)->toEndWith('...')
        ->and(mb_strlen($renderedDescription))->toBeLessThanOrEqual(160);
});

test('blade head falls back to meta title when ssr is disabled', function () {
    config()->set('inertia.ssr.enabled', false);

    $category = Category::factory()->create(['name' => 'Template', 'is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Template Kasir UMKM',
        'slug' => 'template-kasir-umkm',
        'description' => '<p>Template kasir siap pakai.</p>',
        'is_active' => true,
    ]);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertSee('<title>'.$product->title.' | '.config('app.name').'</title>', false);
});

test('filtered catalogs and utility pages render robots noindex meta while clean catalogs remain indexable', function () {
    $this->get(route('products.index'))
        ->assertOk()
        ->assertSee('<link rel="canonical" href="'.route('products.index').'">', false)
        ->assertDontSee('<meta name="robots"', false);

    $this->get(route('products.index', ['category' => 'ui-kit']))
        ->assertOk()
        ->assertSee('<link rel="canonical" href="'.route('products.index').'">', false)
        ->assertSee('<meta name="robots" content="noindex, follow">', false);

    $this->get(route('products.index', ['search' => 'template']))
        ->assertOk()
        ->assertSee('<meta name="robots" content="noindex, follow">', false);

    $this->get(route('articles.index'))
        ->assertOk()
        ->assertDontSee('<meta name="robots"', false);

    $this->get(route('articles.index', ['search' => 'panduan']))
        ->assertOk()
        ->assertSee('<meta name="robots" content="noindex, follow">', false);

    $this->get(route('orders.track'))
        ->assertOk()
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false);

    $this->get(route('wishlist.index'))
        ->assertOk()
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false);

    $this->get(route('cart.index'))
        ->assertOk()
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false);
});

test('member orders filter expired separately from failed and show exposes checkout customer snapshot', function () {
    $member = User::factory()->create([
        'name' => 'Akun Member',
        'email' => 'akun@example.com',
        'phone' => null,
    ]);

    $expiredOrder = Order::factory()->create([
        'user_id' => $member->id,
        'order_number' => 'ORD-MEM-EXP-1',
        'customer_name' => 'Nama Checkout',
        'customer_email' => 'checkout@example.com',
        'customer_phone' => '081234560000',
        'status' => 'expired',
    ]);

    Order::factory()->create([
        'user_id' => $member->id,
        'order_number' => 'ORD-MEM-FAIL-1',
        'status' => 'failed',
    ]);

    $this->actingAs($member)
        ->get(route('member.orders.index', ['status' => 'expired']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('orders.data', 1)
            ->where('orders.data.0.order_number', 'ORD-MEM-EXP-1')
        );

    $this->actingAs($member)
        ->get(route('member.orders.show', $expiredOrder->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('order.customer_name', 'Nama Checkout')
            ->where('order.customer_email', 'checkout@example.com')
            ->where('order.customer_phone', '081234560000')
        );
});

test('admin can remove existing cover_image from article without uploading replacement', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $coverPath = UploadedFile::fake()->image('cover.jpg')->store('articles', 'public');

    $article = Article::factory()->create([
        'author_id' => $admin->id,
        'category_id' => $category->id,
        'title' => 'Artikel Hapus Cover',
        'slug' => 'artikel-hapus-cover',
        'content' => '<p>Konten awal artikel</p>',
        'cover_image' => $coverPath,
    ]);

    $this->actingAs($admin)
        ->put(route('admin.articles.update', $article), [
            'title' => $article->title,
            'content' => '<p>Konten artikel diperbarui</p>',
            'category_id' => $category->id,
            'is_published' => true,
            'remove_cover_image' => true,
        ])
        ->assertRedirect(route('admin.articles.index'))
        ->assertSessionHas('success');

    expect($article->fresh()->cover_image)->toBeNull()
        ->and(Storage::disk('public')->exists($coverPath))->toBeFalse();
});
