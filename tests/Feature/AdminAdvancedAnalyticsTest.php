<?php

use App\Models\AbandonedCartReminder;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Download;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\MarketingCampaign;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductOrderBump;
use App\Models\ProductQuestion;
use App\Models\ProductVariation;
use App\Models\Referral;
use App\Models\Review;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use App\Models\Wishlist;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

test('checkout persists order bump attribution and abandoned reminder timestamp to order items and orders', function () {
    Mail::fake();

    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);

    $sourceProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $sourceVariation = ProductVariation::factory()->create(['product_id' => $sourceProduct->id, 'price' => 0, 'is_active' => true]);

    $bumpProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $bumpVariation = ProductVariation::factory()->create(['product_id' => $bumpProduct->id, 'price' => 50000, 'is_active' => true]);

    ProductOrderBump::create([
        'source_product_id' => $sourceProduct->id,
        'bump_product_id' => $bumpProduct->id,
        'bump_product_variation_id' => $bumpVariation->id,
        'bump_price' => 0,
        'headline' => 'Bonus Gratis',
        'is_active' => true,
    ]);

    $reminderTime = now()->subHours(3);

    CartItem::create([
        'user_id' => $member->id,
        'product_id' => $sourceProduct->id,
        'product_variation_id' => $sourceVariation->id,
        'quantity' => 1,
        'abandoned_reminder_sent_at' => $reminderTime,
    ]);

    CartItem::create([
        'user_id' => $member->id,
        'product_id' => $bumpProduct->id,
        'product_variation_id' => $bumpVariation->id,
        'is_order_bump' => true,
        'bump_source_product_id' => $sourceProduct->id,
        'bump_price' => 0,
        'quantity' => 1,
        'abandoned_reminder_sent_at' => $reminderTime,
    ]);

    $this->actingAs($member)
        ->post(route('checkout.store'), [])
        ->assertRedirect();

    $order = Order::where('user_id', $member->id)->latest('id')->firstOrFail();
    $bumpOrderItem = OrderItem::where('order_id', $order->id)->where('product_id', $bumpProduct->id)->firstOrFail();
    $sourceOrderItem = OrderItem::where('order_id', $order->id)->where('product_id', $sourceProduct->id)->firstOrFail();

    expect($order->abandoned_reminder_sent_at)->not->toBeNull()
        ->and($bumpOrderItem->is_order_bump)->toBeTrue()
        ->and($bumpOrderItem->bump_source_product_id)->toBe($sourceProduct->id)
        ->and($sourceOrderItem->is_order_bump)->toBeFalse();
});

test('abandoned cart reminder command logs sent reminders and analytics computes recovery rates and referrals', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $referrer = User::factory()->create(['role' => 'member', 'referral_code' => 'REF-TOP01']);
    $buyer = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 100000, 'is_active' => true]);

    $cartItem = CartItem::create([
        'user_id' => $buyer->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'quantity' => 1,
    ]);
    $cartItem->timestamps = false;
    $cartItem->forceFill(['updated_at' => now()->subHours(5)])->save();

    $this->artisan('carts:send-abandoned-reminders')->assertSuccessful();
    expect(AbandonedCartReminder::count())->toBe(1);

    $order = Order::factory()->create([
        'user_id' => $buyer->id,
        'customer_email' => $buyer->email,
        'referred_by_user_id' => $referrer->id,
        'referral_code' => 'REF-TOP01',
        'status' => 'paid',
        'total_amount' => 90000,
        'paid_at' => now(),
        'abandoned_reminder_sent_at' => now()->subHour(),
        'payment_reminder_sent_at' => now()->subMinutes(30),
        'review_reminder_sent_at' => now()->subMinutes(20),
    ]);

    $orderItem = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 90000,
        'quantity' => 1,
    ]);

    Review::create([
        'user_id' => $buyer->id,
        'order_item_id' => $orderItem->id,
        'product_id' => $product->id,
        'customer_name' => $buyer->name,
        'rating' => 5,
        'comment' => 'Mantap!',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    $rewardCoupon = Coupon::create([
        'code' => 'RWD-1234',
        'discount_type' => 'percentage',
        'discount_amount' => 15,
        'owner_user_id' => $referrer->id,
        'used_count' => 1,
        'is_active' => true,
    ]);

    Referral::create([
        'referrer_user_id' => $referrer->id,
        'referred_user_id' => $buyer->id,
        'referred_order_id' => $order->id,
        'referred_email' => $buyer->email,
        'referral_code' => 'REF-TOP01',
        'reward_coupon_id' => $rewardCoupon->id,
        'status' => 'rewarded',
        'rewarded_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.analytics.index', ['tab' => 'referral_recovery', 'range' => '30d']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Analytics/Index')
            ->where('referralRecoveryAnalytics.abandoned_cart.reminders_sent', 1)
            ->where('referralRecoveryAnalytics.abandoned_cart.recovered_orders', 1)
            ->where('referralRecoveryAnalytics.abandoned_cart.recovery_rate', 100)
            ->where('referralRecoveryAnalytics.payment_reminder.recovered_paid', 1)
            ->where('referralRecoveryAnalytics.payment_reminder.recovery_rate', 100)
            ->where('referralRecoveryAnalytics.review_reminder.converted_orders', 1)
            ->where('referralRecoveryAnalytics.review_reminder.conversion_rate', 100)
            ->where('referralRecoveryAnalytics.referrals.status_counts.rewarded', 1)
            ->where('referralRecoveryAnalytics.referrals.top_referrers.0.referral_code', 'REF-TOP01')
        );
});

test('admin analytics sales, downloads/wishlist, and tracking/gateway tabs compute metrics accurately', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);

    $mainProduct = Product::factory()->create(['category_id' => $category->id, 'title' => 'Produk Utama', 'is_active' => true]);
    $mainVar = ProductVariation::factory()->create(['product_id' => $mainProduct->id, 'name' => 'Pro', 'price' => 100000, 'is_active' => true]);

    $bumpProduct = Product::factory()->create(['category_id' => $category->id, 'title' => 'Addon Bump', 'is_active' => true]);
    $bumpVar = ProductVariation::factory()->create(['product_id' => $bumpProduct->id, 'name' => 'Addon', 'price' => 30000, 'is_active' => true]);

    ProductOrderBump::create([
        'source_product_id' => $mainProduct->id,
        'bump_product_id' => $bumpProduct->id,
        'bump_product_variation_id' => $bumpVar->id,
        'bump_price' => 25000,
        'headline' => 'Tambah Addon',
        'is_active' => true,
    ]);

    $bundle = ProductBundle::create([
        'name' => 'Bundle Bisnis',
        'slug' => 'bundle-bisnis',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $bundle->products()->attach([$mainProduct->id, $bumpProduct->id]);

    $paidOrder = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'paid',
        'payment_method' => 'QRIS',
        'total_amount' => 125000,
        'paid_at' => now(),
        'meta_consent_granted' => true,
        'meta_capi_sent_at' => now(),
    ]);

    OrderItem::factory()->create([
        'order_id' => $paidOrder->id,
        'product_id' => $mainProduct->id,
        'product_variation_id' => $mainVar->id,
        'price' => 100000,
        'quantity' => 1,
    ]);

    OrderItem::factory()->create([
        'order_id' => $paidOrder->id,
        'product_id' => $bumpProduct->id,
        'product_variation_id' => $bumpVar->id,
        'is_order_bump' => true,
        'bump_source_product_id' => $mainProduct->id,
        'price' => 25000,
        'quantity' => 1,
    ]);

    $pendingCapiOrder = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'paid',
        'payment_method' => 'VA_BCA',
        'total_amount' => 80000,
        'paid_at' => now(),
        'meta_consent_granted' => true,
        'meta_capi_sent_at' => null,
    ]);

    OrderItem::factory()->create([
        'order_id' => $pendingCapiOrder->id,
        'product_id' => $mainProduct->id,
        'product_variation_id' => $mainVar->id,
        'bundle_id' => $bundle->id,
        'price' => 80000,
        'quantity' => 1,
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $mainProduct->id,
        'product_variation_id' => $mainVar->id,
        'order_id' => $paidOrder->id,
        'granted_at' => now(),
    ]);

    Download::create([
        'entitlement_id' => $entitlement->id,
        'user_id' => $member->id,
        'ip_address' => '203.0.113.5',
        'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36',
        'downloaded_at' => now(),
    ]);

    Wishlist::create([
        'user_id' => $member->id,
        'product_id' => $mainProduct->id,
        'price_drop_notified_at' => now(),
    ]);

    License::create([
        'order_id' => $paidOrder->id,
        'user_id' => $member->id,
        'product_id' => $mainProduct->id,
        'product_variation_id' => $mainVar->id,
        'license_key' => 'MGN-STAT-TEST-0001',
        'max_activations' => 1,
        'bound_instances' => ['inst-1'],
        'last_verified_at' => now(),
    ]);

    PaymentWebhookEvent::create([
        'provider' => 'doku',
        'event_type' => 'payment.paid',
        'external_id' => 'EXT-1',
        'payload' => ['status' => 'SUCCESS'],
        'status' => 'processed',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.analytics.index', ['tab' => 'sales', 'range' => '30d']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('salesAnalytics.order_bumps.orders_count', 1)
            ->where('salesAnalytics.order_bumps.take_rate', 50)
            ->where('salesAnalytics.bundle_vs_standalone.bundle.orders_count', 1)
            ->has('salesAnalytics.payment_methods', 2)
        );

    $this->actingAs($admin)
        ->get(route('admin.analytics.index', ['tab' => 'products_downloads', 'range' => '30d']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('productDownloadAnalytics.top_downloaded_products.0.id', $mainProduct->id)
            ->where('productDownloadAnalytics.top_wishlists.0.id', $mainProduct->id)
            ->where('productDownloadAnalytics.license_summary.full_quota', 1)
        );

    $this->actingAs($admin)
        ->get(route('admin.analytics.index', ['tab' => 'tracking_gateway', 'range' => '30d']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('trackingWebhookAnalytics.meta_tracking.opt_in_rate', 100)
            ->where('trackingWebhookAnalytics.meta_tracking.capi_success_rate', 50)
            ->where('trackingWebhookAnalytics.meta_tracking.capi_pending_count', 1)
            ->where('trackingWebhookAnalytics.ga4_tracking.paid_consented_orders', 2)
            ->where('trackingWebhookAnalytics.ga4_tracking.pending_count', 2)
            ->where('trackingWebhookAnalytics.ga4_tracking.success_rate', 0)
            ->has('trackingWebhookAnalytics.webhook_health.summary', 1)
        );
});

test('contextual analytics on reviews, tickets, questions, campaigns, and bundles modules are populated', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000, 'is_active' => true]);
    $reviewOrder = Order::factory()->create(['user_id' => $member->id, 'status' => 'paid', 'paid_at' => now()]);
    $reviewOrderItem = OrderItem::factory()->create([
        'order_id' => $reviewOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
    ]);

    Review::create([
        'user_id' => $member->id,
        'order_item_id' => $reviewOrderItem->id,
        'product_id' => $product->id,
        'customer_name' => $member->name,
        'rating' => 5,
        'comment' => 'Bagus',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    $ticket = SupportTicket::create([
        'ticket_number' => 'TKT-SLA-1',
        'user_id' => $member->id,
        'subject' => 'Butuh bantuan',
        'status' => 'answered',
        'priority' => 'high',
        'last_replied_at' => now(),
    ]);
    $ticket->timestamps = false;
    $ticket->forceFill(['created_at' => now()->subMinutes(30)])->save();

    SupportTicketReply::create([
        'support_ticket_id' => $ticket->id,
        'user_id' => $admin->id,
        'message' => 'Siap dibantu.',
        'is_staff' => true,
    ]);

    $question = ProductQuestion::create([
        'product_id' => $product->id,
        'user_id' => $member->id,
        'asker_name' => $member->name,
        'question' => 'Bisa dipakai di Excel?',
        'answer' => 'Bisa.',
        'answered_by' => $admin->id,
        'answered_at' => now(),
        'is_published' => true,
    ]);
    $question->timestamps = false;
    $question->forceFill(['created_at' => now()->subHours(2)])->save();

    MarketingCampaign::create([
        'title' => 'Promo Akhir Bulan',
        'subject' => 'Diskon 30%',
        'body' => 'Jangan lewatkan.',
        'channel' => 'email',
        'segment_type' => 'all_members',
        'recipients_count' => 10,
        'sent_count' => 10,
        'status' => 'sent',
        'created_by' => $admin->id,
    ]);

    $this->actingAs($admin)->get(route('admin.reviews.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('reviewStats.total', 1)
            ->where('reviewStats.average_rating', 5)
        );

    $this->actingAs($admin)->get(route('admin.tickets.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('slaStats.answered', 1)
            ->where('slaStats.avg_first_response_minutes', 30)
        );

    $this->actingAs($admin)->get(route('admin.questions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('questionStats.answered', 1)
            ->where('questionStats.avg_answer_hours', 2)
        );

    $this->actingAs($admin)->get(route('admin.campaigns.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('campaignStats.total_campaigns', 1)
            ->where('campaignStats.delivery_rate', 100)
        );

    $this->actingAs($admin)->get(route('admin.bundles.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('bundleStats')
        );
});

test('analytics page enforces rbac tab visibility and financial masking', function () {
    $editor = User::factory()->create(['role' => 'content_editor']);
    $support = User::factory()->create(['role' => 'order_support']);
    $finance = User::factory()->create(['role' => 'finance']);

    $this->actingAs($editor)
        ->get(route('admin.analytics.index', ['tab' => 'sales']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tab', 'marketing_seo')
            ->where('allowedTabs', ['marketing_seo', 'products_downloads'])
            ->where('salesAnalytics', null)
            ->where('marketingSeoAnalytics.summary.attributed_revenue', null)
        );

    $this->actingAs($editor)
        ->get(route('admin.analytics.index', ['tab' => 'products_downloads']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tab', 'products_downloads')
            ->where('productDownloadAnalytics.license_summary', null)
        );

    $order = Order::factory()->create([
        'status' => 'paid',
        'payment_method' => 'QRIS',
        'total_amount' => 100000,
        'paid_at' => now(),
    ]);

    $this->actingAs($support)
        ->get(route('admin.analytics.index', ['tab' => 'sales']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tab', 'sales')
            ->where('salesAnalytics.payment_methods.0.revenue', null)
        );

    $this->actingAs($finance)
        ->get(route('admin.analytics.index', ['tab' => 'sales']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tab', 'sales')
            ->where('salesAnalytics.payment_methods.0.revenue', 100000)
        );
});
