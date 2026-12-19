<?php

use App\Models\AdminAuditLog;
use App\Models\Article;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Download;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\Referral;
use App\Models\User;
use App\Support\HomeContentDefaults;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

test('article manual slug works on create, stays intact when title changes, and validates uniqueness', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->post(route('admin.articles.store'), [
            'title' => 'Panduan Awal Produk Digital',
            'slug' => 'panduan-seo-kustom',
            'content' => '<p>Isi panduan lengkap.</p>',
            'is_published' => true,
        ])
        ->assertRedirect(route('admin.articles.index'))
        ->assertSessionHas('success');

    $article = Article::where('slug', 'panduan-seo-kustom')->firstOrFail();

    // Edit title without changing slug -> slug must be preserved
    $this->actingAs($admin)
        ->put(route('admin.articles.update', $article), [
            'title' => 'Panduan Lengkap Revisi 2026',
            'slug' => 'panduan-seo-kustom',
            'content' => '<p>Isi panduan revisi.</p>',
            'is_published' => true,
        ])
        ->assertRedirect(route('admin.articles.index'));

    expect($article->fresh()->title)->toBe('Panduan Lengkap Revisi 2026')
        ->and($article->fresh()->slug)->toBe('panduan-seo-kustom');

    // Explicitly change slug -> slug updates
    $this->actingAs($admin)
        ->put(route('admin.articles.update', $article), [
            'title' => 'Panduan Lengkap Revisi 2026',
            'slug' => 'panduan-baru-2026',
            'content' => '<p>Isi panduan revisi.</p>',
            'is_published' => true,
        ])
        ->assertRedirect(route('admin.articles.index'));

    expect($article->fresh()->slug)->toBe('panduan-baru-2026');

    // Duplicate slug rejected
    $other = Article::create([
        'title' => 'Artikel Lain',
        'slug' => 'artikel-lain',
        'content' => '<p>Konten lain.</p>',
        'author_id' => $admin->id,
    ]);

    $this->actingAs($admin)
        ->put(route('admin.articles.update', $other), [
            'title' => 'Artikel Lain',
            'slug' => 'panduan-baru-2026',
            'content' => '<p>Konten lain.</p>',
        ])
        ->assertSessionHasErrors('slug');
});

test('homepage includes FAQPage JSON-LD when FAQ is enabled and omits it when disabled', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertSee('"@type":"FAQPage"', false);

    $admin = User::factory()->create(['role' => 'admin']);
    $faqConfig = HomeContentDefaults::getSection('faq');
    $faqConfig['enabled'] = false;

    $this->actingAs($admin)
        ->put(route('admin.home-content.update', 'faq'), $faqConfig)
        ->assertRedirect();

    $this->get(route('home'))
        ->assertOk()
        ->assertDontSee('"@type":"FAQPage"', false);
});

test('admin order show redacts sensitive keys from webhook payloads', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $order = Order::create([
        'order_number' => 'ORD-WH-01',
        'external_id' => 'EXT-WH-01',
        'customer_name' => 'Pembeli Webhook',
        'customer_email' => 'webhook@example.com',
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    PaymentWebhookEvent::create([
        'provider' => 'doku',
        'event_type' => 'payment.completed',
        'external_id' => 'EXT-WH-01',
        'request_id' => 'REQ-123',
        'status' => 'processed',
        'payload' => [
            'transaction' => ['status' => 'SUCCESS'],
            'signature' => 'HMAC-SECRET-VALUE',
            'nested' => ['api_key' => 'PRIVATE-KEY-999'],
        ],
    ]);

    $this->actingAs($admin)
        ->get(route('admin.orders.show', $order))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('order.webhook_events.0.payload.transaction.status', 'SUCCESS')
            ->where('order.webhook_events.0.payload.signature', '[redacted]')
            ->where('order.webhook_events.0.payload.nested.api_key', '[redacted]')
        );
});

test('admin can retry all failed jobs and records queue.retry_all audit log', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    DB::table('failed_jobs')->insert([
        'uuid' => (string) Str::uuid(),
        'connection' => 'database',
        'queue' => 'default',
        'payload' => json_encode(['displayName' => 'App\\Jobs\\SampleJob']),
        'exception' => 'RuntimeException: temporary failure',
        'failed_at' => now(),
    ]);

    Artisan::shouldReceive('call')
        ->once()
        ->with('queue:retry', ['id' => ['all']])
        ->andReturn(0);

    $this->actingAs($admin)
        ->post(route('admin.operations.failed-jobs.retry-all'))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(AdminAuditLog::where('action', 'queue.retry_all')->exists())->toBeTrue();
});

test('member unread updates badge tracks updates_read_at and member product & dashboard expose download and masked referral history', function () {
    $member = User::factory()->create(['role' => 'member', 'updates_read_at' => null]);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'is_active' => true]);

    $entitlement = Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'is_active' => true,
        'download_count' => 2,
    ]);

    ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v1.2.0',
        'changelog' => 'Rilis fitur baru.',
        'published_at' => now()->subHour(),
    ]);

    Download::create([
        'entitlement_id' => $entitlement->id,
        'user_id' => $member->id,
        'ip_address' => '203.0.113.10',
        'downloaded_at' => now()->subMinutes(10),
    ]);

    $friendOrder = Order::create([
        'order_number' => 'ORD-REF-HIST',
        'customer_name' => 'Teman Belanja',
        'customer_email' => 'budi.santoso@gmail.com',
        'subtotal' => 100000,
        'discount_amount' => 10000,
        'total_amount' => 90000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    Referral::create([
        'referrer_user_id' => $member->id,
        'referred_order_id' => $friendOrder->id,
        'referred_email' => 'budi.santoso@gmail.com',
        'referral_code' => 'REF-TEST-01',
        'status' => 'rewarded',
        'rewarded_at' => now(),
    ]);

    // Before reading updates, unread_updates = 1 & referral email is masked
    $this->actingAs($member)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('member_badges.unread_updates', 1)
            ->has('referralSummary.recent_referrals', 1)
            ->where('referralSummary.recent_referrals.0.masked_email', 'bu***@gmail.com')
        );

    // Visiting /member/updates marks updates as read while highlighting is_unread for this first view
    $this->actingAs($member)
        ->get(route('member.updates.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('updates.data.0.is_unread', true)
        );

    expect($member->fresh()->updates_read_at)->not->toBeNull();

    // Subsequent visit shows unread_updates = 0
    $this->actingAs($member)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('member_badges.unread_updates', 0)
        );

    // Member product show returns download history
    $this->actingAs($member)
        ->get(route('member.products.show', $entitlement->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('entitlement.downloads', 1)
            ->where('entitlement.downloads.0.ip_address', '203.0.113.10')
        );
});

test('catalog and member CRUD actions record audit logs without leaking passwords', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Category create/update/delete
    $this->actingAs($admin)
        ->post(route('admin.categories.store'), ['name' => 'Kategori Audit', 'is_active' => true])
        ->assertRedirect();
    $category = Category::where('name', 'Kategori Audit')->firstOrFail();

    $this->actingAs($admin)
        ->put(route('admin.categories.update', $category), ['name' => 'Kategori Audit Edit', 'is_active' => true])
        ->assertRedirect();

    // Coupon create/update/delete
    $this->actingAs($admin)
        ->post(route('admin.coupons.store'), [
            'code' => 'AUDIT20',
            'discount_type' => 'percentage',
            'discount_amount' => 20,
            'is_active' => true,
            'applies_to' => 'all',
        ])
        ->assertRedirect();
    $coupon = Coupon::where('code', 'AUDIT20')->firstOrFail();

    $this->actingAs($admin)
        ->delete(route('admin.coupons.destroy', $coupon))
        ->assertRedirect();

    // Bundle create/delete
    $p1 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $p2 = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    $this->actingAs($admin)
        ->post(route('admin.bundles.store'), [
            'name' => 'Bundle Audit',
            'discount_percentage' => 15,
            'is_active' => true,
            'product_ids' => [$p1->id, $p2->id],
        ])
        ->assertRedirect();
    $bundle = ProductBundle::where('name', 'Bundle Audit')->firstOrFail();

    $this->actingAs($admin)
        ->delete(route('admin.bundles.destroy', $bundle))
        ->assertRedirect();

    // Product toggle featured
    $this->actingAs($admin)
        ->patch(route('admin.products.toggle-featured', $p1))
        ->assertRedirect();

    // Member create & update (without leaking password)
    $this->actingAs($admin)
        ->post(route('admin.members.store'), [
            'name' => 'Member Audit',
            'email' => 'member-audit@example.com',
            'password' => 'TopSecretMember#99',
        ])
        ->assertRedirect();
    $member = User::where('email', 'member-audit@example.com')->firstOrFail();

    $this->actingAs($admin)
        ->put(route('admin.members.update', $member), [
            'name' => 'Member Audit Updated',
            'email' => 'member-audit@example.com',
            'password' => 'NewSecretMember#99',
        ])
        ->assertRedirect();

    $actions = AdminAuditLog::pluck('action')->all();
    expect($actions)->toContain(
        'category.create',
        'category.update',
        'coupon.create',
        'coupon.delete',
        'bundle.create',
        'bundle.delete',
        'product.toggle_featured',
        'member.create',
        'member.update',
    );

    $memberAudit = AdminAuditLog::where('action', 'member.update')->latest('id')->firstOrFail();
    expect(json_encode($memberAudit->metadata))->not->toContain('NewSecretMember#99')
        ->and($memberAudit->metadata['password_changed'] ?? null)->toBeTrue();
});
