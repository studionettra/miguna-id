<?php

use App\Jobs\GrantGoogleDriveAccessJob;
use App\Models\AdminAuditLog;
use App\Models\Article;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\FunnelEvent;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('bundle edit and product edit retain currently attached inactive relations', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $activeCategory = Category::factory()->create(['is_active' => true, 'name' => 'Kategori Aktif']);
    $inactiveCategory = Category::factory()->create(['is_active' => false, 'name' => 'Kategori Arsip']);

    $activeProduct = Product::factory()->create([
        'category_id' => $activeCategory->id,
        'title' => 'Produk Aktif',
        'is_active' => true,
    ]);
    $inactiveProduct = Product::factory()->create([
        'category_id' => $inactiveCategory->id,
        'title' => 'Produk Nonaktif Terpasang',
        'is_active' => false,
    ]);

    $bundle = ProductBundle::create([
        'name' => 'Paket Uji',
        'slug' => 'paket-uji',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->sync([$activeProduct->id, $inactiveProduct->id]);

    $this->actingAs($admin)
        ->get(route('admin.bundles.edit', $bundle))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('products', 2)
            ->where('bundle.product_ids', [$activeProduct->id, $inactiveProduct->id])
        );

    $this->actingAs($admin)
        ->get(route('admin.products.edit', $inactiveProduct))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('categories', 2)
        );
});

test('category index filters by status and destroy blocks categories still used by articles', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $activeCategory = Category::factory()->create(['is_active' => true, 'name' => 'Panduan Aktif']);
    $inactiveCategory = Category::factory()->create(['is_active' => false, 'name' => 'Arsip Nonaktif']);

    Article::create([
        'title' => 'Panduan Memulai',
        'slug' => 'panduan-memulai',
        'content' => '<p>Konten panduan.</p>',
        'category_id' => $activeCategory->id,
        'author_id' => $admin->id,
        'is_published' => true,
        'published_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.categories.index', ['status' => 'inactive']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('categories.data', 1)
            ->where('categories.data.0.id', $inactiveCategory->id)
        );

    $this->actingAs($admin)
        ->delete(route('admin.categories.destroy', $activeCategory))
        ->assertRedirect(route('admin.categories.index'))
        ->assertSessionHas('error');

    expect(Category::whereKey($activeCategory->id)->exists())->toBeTrue();

    $this->actingAs($admin)
        ->delete(route('admin.categories.destroy', $inactiveCategory))
        ->assertRedirect(route('admin.categories.index'))
        ->assertSessionHas('success');

    expect(Category::whereKey($inactiveCategory->id)->exists())->toBeFalse();
});

test('free checkout via store delegates to OrderFulfillmentService and records order_paid funnel event', function () {
    Mail::fake();

    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'is_active' => true,
        'delivery_type' => 'file',
    ]);

    CartItem::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);

    $this->actingAs($member)
        ->post(route('checkout.store'), [])
        ->assertRedirect();

    $order = Order::where('user_id', $member->id)->latest('id')->firstOrFail();

    expect($order->status)->toBe('paid')
        ->and($order->payment_method)->toBe('free')
        ->and($order->paid_at)->not->toBeNull()
        ->and(Entitlement::where('user_id', $member->id)->where('product_id', $product->id)->exists())->toBeTrue()
        ->and(FunnelEvent::where('event_type', 'order_paid')->where('order_id', $order->id)->exists())->toBeTrue();
});

test('claimFree accepts custom google_email for gdrive_restricted free product', function () {
    Mail::fake();
    Queue::fake();

    $member = User::factory()->create(['role' => 'member', 'email' => 'akun@example.com']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 0,
        'is_active' => true,
        'delivery_type' => 'url',
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/file/d/1234567890/view',
    ]);

    $this->actingAs($member)
        ->post(route('products.claim-free', $product), [
            'product_variation_id' => $variation->id,
            'google_email' => 'drive.khusus@gmail.com',
        ])
        ->assertRedirect();

    $order = Order::where('user_id', $member->id)->latest('id')->firstOrFail();
    expect($order->google_email)->toBe('drive.khusus@gmail.com')
        ->and($order->status)->toBe('paid');

    Queue::assertPushed(GrantGoogleDriveAccessJob::class);
});

test('admin settings update can remove custom logo and records logo_removed in audit log', function () {
    Storage::fake('public');
    Storage::disk('public')->put('settings/custom-logo.png', 'fake-image-content');
    SiteSetting::set('logo_url', '/storage/settings/custom-logo.png', 'general', 'image');

    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->post(route('admin.settings.update'), [
            'site_name' => 'Miguna',
            'support_email' => 'support@miguna.id',
            'remove_logo' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(SiteSetting::get('logo_url'))->toBe('')
        ->and(Storage::disk('public')->exists('settings/custom-logo.png'))->toBeFalse();

    $audit = AdminAuditLog::where('action', 'setting.update')->latest('id')->firstOrFail();
    expect($audit->metadata['logo_removed'] ?? null)->toBeTrue();
});

test('featured_section enabled toggle persists and renders on welcome props', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'featured_section'), [
            'enabled' => false,
            'eyebrow' => 'Rilis Terbaru',
            'title' => 'Produk Terbaru',
            'subtitle' => 'Produk digital terbaru yang tersedia di katalog Miguna.',
            'view_all_label' => 'Lihat Semua Katalog',
            'selection_mode' => 'featured_first',
            'limit' => 6,
            'show_category_tabs' => true,
            'max_category_tabs' => 5,
            'show_compare_price' => true,
            'show_free_badge' => true,
            'show_demo_badge' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('homeContent.featured_section.enabled', false)
        );
});
