<?php

use App\Jobs\DispatchMarketingCampaignJob;
use App\Mail\ProductQuestionAnsweredMail;
use App\Models\Article;
use App\Models\Category;
use App\Models\FunnelEvent;
use App\Models\MarketingCampaign;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\ProductVariation;
use App\Models\Referral;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\DokuService;
use App\Services\WhatsAppService;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

test('answering member product question queues notification email and exposes answered Q&A on product page', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member', 'email' => 'penanya@example.com']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'slug' => 'produk-tanya-jawab',
        'is_active' => true,
    ]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'is_active' => true]);

    $this->actingAs($member)
        ->post(route('products.questions.store', $product), [
            'question' => 'Apakah template ini bisa langsung dipakai di Google Sheet?',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $question = ProductQuestion::where('product_id', $product->id)->firstOrFail();

    $this->actingAs($admin)
        ->patch(route('admin.questions.answer', $question), [
            'answer' => 'Ya, berkas langsung bisa disalin ke akun Google Drive Anda.',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    Mail::assertQueued(ProductQuestionAnsweredMail::class, function (ProductQuestionAnsweredMail $mail) use ($member, $question): bool {
        return $mail->hasTo($member->email) && $mail->question->id === $question->id;
    });

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Show')
            ->has('product.questions', 1)
            ->where('product.questions.0.answer', 'Ya, berkas langsung bisa disalin ke akun Google Drive Anda.')
        );
});

test('answering guest product question without user account publishes without queuing email', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    $question = ProductQuestion::create([
        'product_id' => $product->id,
        'user_id' => null,
        'asker_name' => 'Pengunjung Tamu',
        'question' => 'Apakah tersedia panduan instalasi lengkap?',
        'is_published' => false,
    ]);

    $this->actingAs($admin)
        ->patch(route('admin.questions.answer', $question), [
            'answer' => 'Tersedia panduan tertulis di dalam berkas produk.',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($question->fresh()->is_published)->toBeTrue();
    Mail::assertNothingQueued();
});

test('admin dashboard passes funnel summary and repeat customer rate to inertia page', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    FunnelEvent::create(['event_type' => 'product_view', 'created_at' => now()]);
    FunnelEvent::create(['event_type' => 'product_view', 'created_at' => now()]);
    FunnelEvent::create(['event_type' => 'add_to_cart', 'created_at' => now()]);
    FunnelEvent::create(['event_type' => 'checkout_started', 'created_at' => now()]);
    FunnelEvent::create(['event_type' => 'order_paid', 'created_at' => now()]);

    Order::factory()->create([
        'customer_email' => 'repeat@example.com',
        'status' => 'paid',
        'paid_at' => now(),
    ]);
    Order::factory()->create([
        'customer_email' => 'repeat@example.com',
        'status' => 'paid',
        'paid_at' => now(),
    ]);
    Order::factory()->create([
        'customer_email' => 'single@example.com',
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('funnelSummary.product_views', 2)
            ->where('funnelSummary.add_to_carts', 1)
            ->where('funnelSummary.checkouts', 1)
            ->where('funnelSummary.paid_orders', 1)
            ->where('funnelSummary.view_to_cart_rate', 50)
            ->where('stats.repeat_customer_rate', 50)
        );
});

test('campaign store validates target existence and dispatch job accurately counts delivered recipients', function () {
    Mail::fake();
    SiteSetting::set('whatsapp_notification_active', '0');

    $admin = User::factory()->create(['role' => 'admin']);
    User::factory()->create(['role' => 'member', 'phone' => '081234567890']);
    User::factory()->create(['role' => 'member', 'phone' => null]);

    $this->actingAs($admin)
        ->post(route('admin.campaigns.store'), [
            'title' => 'Promo Kategori Invalid',
            'subject' => 'Subjek',
            'body' => 'Isi pesan',
            'channel' => 'email',
            'segment_type' => 'category_buyers',
            'segment_target_id' => 999999,
        ])
        ->assertSessionHasErrors('segment_target_id');

    $this->actingAs($admin)
        ->post(route('admin.campaigns.store'), [
            'title' => 'Promo Produk Invalid',
            'subject' => 'Subjek',
            'body' => 'Isi pesan',
            'channel' => 'email',
            'segment_type' => 'product_buyers',
            'segment_target_id' => 999999,
        ])
        ->assertSessionHasErrors('segment_target_id');

    $waCampaign = MarketingCampaign::create([
        'title' => 'Broadcast WA Saat Nonaktif',
        'subject' => 'Subjek WA',
        'body' => 'Isi pesan WA',
        'channel' => 'whatsapp',
        'segment_type' => 'all_members',
        'recipients_count' => 2,
        'sent_count' => 0,
        'status' => 'queued',
        'created_by' => $admin->id,
    ]);

    (new DispatchMarketingCampaignJob($waCampaign->id))->handle(app(WhatsAppService::class));

    $waCampaign->refresh();
    expect($waCampaign->status)->toBe('sent')
        ->and($waCampaign->recipients_count)->toBe(2)
        ->and($waCampaign->sent_count)->toBe(0);
});

test('cancelling or expiring unpaid referred order cancels pending referral and clears pending count', function () {
    $referrer = User::factory()->create([
        'role' => 'member',
        'referral_code' => 'MGNTEST01',
    ]);
    $buyer = User::factory()->create(['role' => 'member']);

    $cancelledOrder = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'pending',
        'referral_code' => 'MGNTEST01',
    ]);
    $cancelledReferral = Referral::create([
        'referrer_user_id' => $referrer->id,
        'referred_user_id' => $buyer->id,
        'referred_order_id' => $cancelledOrder->id,
        'referred_email' => $buyer->email,
        'referral_code' => 'MGNTEST01',
        'status' => 'pending',
    ]);

    $expiredOrder = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'pending',
        'referral_code' => 'MGNTEST01',
    ]);
    $expiredReferral = Referral::create([
        'referrer_user_id' => $referrer->id,
        'referred_user_id' => $buyer->id,
        'referred_order_id' => $expiredOrder->id,
        'referred_email' => $buyer->email,
        'referral_code' => 'MGNTEST01',
        'status' => 'pending',
    ]);

    $dokuService = app(DokuService::class);
    $dokuService->cancelPendingOrder($cancelledOrder);
    $dokuService->markOrderAsExpired($expiredOrder);

    expect($cancelledReferral->fresh()->status)->toBe('cancelled')
        ->and($cancelledReferral->fresh()->revoked_at)->not->toBeNull()
        ->and($expiredReferral->fresh()->status)->toBe('cancelled')
        ->and($expiredReferral->fresh()->revoked_at)->not->toBeNull();

    $this->actingAs($referrer)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('referralSummary.pending_count', 0)
        );
});

test('homepage and article JSON-LD reflect custom site_name and logo_url from site settings', function () {
    SiteSetting::set('site_name', 'Miguna Digital Studio');
    SiteSetting::set('logo_url', '/storage/settings/custom-logo.png');

    $author = User::factory()->create(['role' => 'admin', 'name' => 'Editor Resmi']);
    $category = Category::factory()->create(['is_active' => true]);
    $article = Article::create([
        'title' => 'Panduan Memilih Template Digital',
        'slug' => 'panduan-memilih-template-digital',
        'content' => '<p>Konten panduan lengkap untuk pembeli produk digital.</p>',
        'excerpt' => 'Ringkasan panduan memilih template.',
        'category_id' => $category->id,
        'user_id' => $author->id,
        'is_published' => true,
        'published_at' => now()->subDay(),
    ]);

    $homeHtml = $this->get(route('home'))->assertOk()->getContent();
    expect($homeHtml)
        ->toContain('Miguna Digital Studio')
        ->toContain('/storage/settings/custom-logo.png');

    $articleHtml = $this->get(route('articles.show', $article->slug))->assertOk()->getContent();
    expect($articleHtml)
        ->toContain('Miguna Digital Studio')
        ->toContain('/storage/settings/custom-logo.png');
});
