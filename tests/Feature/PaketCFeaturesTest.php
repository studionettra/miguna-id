<?php

use App\Models\AdminAlert;
use App\Models\AdminAuditLog;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\Wishlist;
use App\Services\OrderNotificationService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

test('member badges are shared on member routes and null on public routes', function () {
    $member = User::factory()->create(['role' => 'member']);

    Order::create([
        'order_number' => 'ORD-BADGE-01',
        'user_id' => $member->id,
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'pending',
    ]);

    SupportTicket::create([
        'ticket_number' => 'TKT-BADGE-01',
        'user_id' => $member->id,
        'subject' => 'Pertanyaan akses produk',
        'status' => 'answered',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);

    $this->actingAs($member)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('member_badges.pending_orders', 1)
            ->where('member_badges.answered_tickets', 1)
        );

    $this->actingAs($member)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('member_badges', null)
        );
});

test('member ticket creation and reply raise info admin alerts without sending critical email', function () {
    Mail::fake();

    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($member)
        ->post(route('member.tickets.store'), [
            'subject' => 'Kendala tautan unduhan',
            'message' => 'Tautan unduhan pada pesanan saya menampilkan galat saat dibuka.',
            'priority' => 'high',
        ])
        ->assertRedirect();

    $ticket = SupportTicket::where('user_id', $member->id)->firstOrFail();

    expect(AdminAlert::where('type', 'support_ticket')->count())->toBe(1);
    $firstAlert = AdminAlert::where('type', 'support_ticket')->firstOrFail();
    expect($firstAlert->severity)->toBe('info')
        ->and($firstAlert->context['ticket_id'] ?? null)->toBe($ticket->id);

    $this->actingAs($member)
        ->post(route('member.tickets.reply', $ticket), [
            'message' => 'Saya sudah mencoba browser lain namun kendalanya sama.',
        ])
        ->assertRedirect();

    expect(AdminAlert::where('type', 'support_ticket')->count())->toBe(2);
    Mail::assertNothingQueued();
});

test('member can filter refunded orders, product updates, and support tickets with prefill', function () {
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $productA = Product::factory()->create(['category_id' => $category->id, 'title' => 'Starter Kit Alpha', 'is_active' => true]);
    $productB = Product::factory()->create(['category_id' => $category->id, 'title' => 'Template Beta', 'is_active' => true]);
    $varA = ProductVariation::factory()->create(['product_id' => $productA->id]);
    $varB = ProductVariation::factory()->create(['product_id' => $productB->id]);

    $refundedOrder = Order::create([
        'order_number' => 'ORD-REF-001',
        'user_id' => $member->id,
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 150000,
        'discount_amount' => 0,
        'total_amount' => 150000,
        'status' => 'refunded',
        'refunded_at' => now(),
        'refund_amount' => 150000,
        'refund_reason' => 'Salah pilih variasi',
    ]);

    Order::create([
        'order_number' => 'ORD-PAID-002',
        'user_id' => $member->id,
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $productA->id,
        'product_variation_id' => $varA->id,
        'is_active' => true,
    ]);
    Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $productB->id,
        'product_variation_id' => $varB->id,
        'is_active' => true,
    ]);

    ProductUpdate::create([
        'product_id' => $productA->id,
        'version' => 'v2.1.0',
        'changelog' => 'Perbaikan modul ekspor laporan.',
        'published_at' => now()->subDay(),
    ]);
    ProductUpdate::create([
        'product_id' => $productB->id,
        'version' => 'v1.0.5',
        'changelog' => 'Penambahan halaman panduan.',
        'published_at' => now(),
    ]);

    SupportTicket::create([
        'ticket_number' => 'TKT-MATCH-1',
        'user_id' => $member->id,
        'order_id' => $refundedOrder->id,
        'subject' => 'Konfirmasi pengembalian dana',
        'status' => 'open',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);
    SupportTicket::create([
        'ticket_number' => 'TKT-OTHER-2',
        'user_id' => $member->id,
        'subject' => 'Pertanyaan lisensi',
        'status' => 'closed',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);

    $this->actingAs($member)
        ->get(route('member.orders.index', ['status' => 'refunded']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('orders.data', 1)
            ->where('orders.data.0.order_number', 'ORD-REF-001')
        );

    $this->actingAs($member)
        ->get(route('member.updates.index', ['product_id' => $productA->id, 'search' => 'ekspor']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('updates.data', 1)
            ->where('updates.data.0.version', 'v2.1.0')
            ->has('ownedProducts', 2)
        );

    $this->actingAs($member)
        ->get(route('member.tickets.index', ['status' => 'open', 'search' => 'pengembalian', 'order_id' => $refundedOrder->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('tickets.data', 1)
            ->where('tickets.data.0.ticket_number', 'TKT-MATCH-1')
            ->where('prefill.order_id', (string) $refundedOrder->id)
        );
});

test('admin reviews status filter works and moderation actions record audit logs', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $order = Order::create([
        'order_number' => 'ORD-REV-01',
        'user_id' => $member->id,
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 100000,
        'discount_amount' => 0,
        'total_amount' => 100000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $item1 = OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $item2 = OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $pendingReview = Review::create([
        'product_id' => $product->id,
        'user_id' => $member->id,
        'order_item_id' => $item1->id,
        'customer_name' => 'Pembeli Pending',
        'rating' => 5,
        'comment' => 'Sangat membantu pekerjaan harian.',
        'is_approved' => false,
        'is_verified_buyer' => true,
    ]);

    Review::create([
        'product_id' => $product->id,
        'user_id' => $member->id,
        'order_item_id' => $item2->id,
        'customer_name' => 'Pembeli Disetujui',
        'rating' => 4,
        'comment' => 'Struktur kode rapi.',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.reviews.index', ['status' => 'pending']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('reviews.data', 1)
            ->where('reviews.data.0.id', $pendingReview->id)
        );

    $this->actingAs($admin)
        ->patch(route('admin.reviews.toggle', $pendingReview))
        ->assertRedirect();

    expect($pendingReview->fresh()->is_approved)->toBeTrue()
        ->and(AdminAuditLog::where('action', 'review.toggle_approval')->exists())->toBeTrue();

    $this->actingAs($admin)
        ->delete(route('admin.reviews.destroy', $pendingReview))
        ->assertRedirect();

    expect(AdminAuditLog::where('action', 'review.delete')->exists())->toBeTrue();
});

test('admin operations page exposes suspicious order items and entitlements', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $order = Order::create([
        'order_number' => 'ORD-ANOM-01',
        'user_id' => null,
        'customer_name' => 'Tamu Anomali',
        'customer_email' => 'tamu@example.com',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
        'download_count' => 12,
        'suspicious_flagged_at' => now(),
    ]);

    Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'is_active' => true,
        'download_count' => 9,
        'suspicious_flagged_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.operations.index', ['tab' => 'anomalies']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('summary.suspicious_items', 2)
            ->has('suspiciousOrderItems', 1)
            ->has('suspiciousEntitlements', 1)
        );
});

test('admin can download PDF invoice for paid member, paid guest, and refunded orders but not pending', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $guestOrder = Order::create([
        'order_number' => 'ORD-GUEST-PDF',
        'user_id' => null,
        'customer_name' => 'Pembeli Tamu',
        'customer_email' => 'tamu-pdf@example.com',
        'subtotal' => 75000,
        'discount_amount' => 0,
        'total_amount' => 75000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    OrderItem::create([
        'order_id' => $guestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 75000,
        'quantity' => 1,
    ]);

    $refundedOrder = Order::create([
        'order_number' => 'ORD-REF-PDF',
        'user_id' => null,
        'customer_name' => 'Pembeli Refund',
        'customer_email' => 'refund-pdf@example.com',
        'subtotal' => 75000,
        'discount_amount' => 0,
        'total_amount' => 75000,
        'status' => 'refunded',
        'refunded_at' => now(),
    ]);

    $pendingOrder = Order::create([
        'order_number' => 'ORD-PEND-PDF',
        'user_id' => null,
        'customer_name' => 'Pembeli Pending',
        'customer_email' => 'pending-pdf@example.com',
        'subtotal' => 75000,
        'discount_amount' => 0,
        'total_amount' => 75000,
        'status' => 'pending',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.orders.invoice', $guestOrder))
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');

    $this->actingAs($admin)
        ->get(route('admin.orders.invoice', $refundedOrder))
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');

    $this->actingAs($admin)
        ->get(route('admin.orders.invoice', $pendingOrder))
        ->assertNotFound();
});

test('admin tickets search filter and audit logs work cleanly', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member', 'name' => 'Budi Santoso']);

    $ticket = SupportTicket::create([
        'ticket_number' => 'TKT-SRCH-99',
        'user_id' => $member->id,
        'subject' => 'Bantuan instalasi starter kit',
        'status' => 'open',
        'priority' => 'high',
        'last_replied_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.tickets.index', ['search' => 'Budi']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('tickets.data', 1)
            ->where('tickets.data.0.ticket_number', 'TKT-SRCH-99')
        );

    $this->actingAs($admin)
        ->post(route('admin.tickets.reply', $ticket), [
            'message' => 'Silakan ikuti langkah pada berkas README.',
        ])
        ->assertRedirect();

    $this->actingAs($admin)
        ->patch(route('admin.tickets.status', $ticket), [
            'status' => 'closed',
        ])
        ->assertRedirect();

    expect(AdminAuditLog::where('action', 'ticket.reply')->exists())->toBeTrue()
        ->and(AdminAuditLog::where('action', 'ticket.status_update')->exists())->toBeTrue();
});

test('admin coupons filter by status and type and load owner and usages', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);

    $referralCoupon = Coupon::create([
        'code' => 'REF-OWN-01',
        'discount_type' => 'percentage',
        'discount_amount' => 15,
        'is_active' => true,
        'owner_user_id' => $member->id,
        'valid_until' => now()->addDays(10),
    ]);

    $expiredCoupon = Coupon::create([
        'code' => 'EXPIRED-01',
        'discount_type' => 'fixed',
        'discount_amount' => 20000,
        'is_active' => true,
        'valid_until' => now()->subDays(2),
    ]);

    $order = Order::create([
        'order_number' => 'ORD-CPN-01',
        'user_id' => $member->id,
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 100000,
        'discount_amount' => 15000,
        'total_amount' => 85000,
        'coupon_code' => $referralCoupon->code,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    CouponUsage::create([
        'coupon_id' => $referralCoupon->id,
        'user_id' => $member->id,
        'customer_email' => $member->email,
        'order_id' => $order->id,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.coupons.index', ['type' => 'referral']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('coupons.data', 1)
            ->where('coupons.data.0.code', 'REF-OWN-01')
            ->where('coupons.data.0.owner.id', $member->id)
            ->has('coupons.data.0.usages', 1)
        );

    $this->actingAs($admin)
        ->get(route('admin.coupons.index', ['status' => 'expired']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('coupons.data', 1)
            ->where('coupons.data.0.code', $expiredCoupon->code)
        );
});

test('admin campaign preview count returns accurate recipient totals per segment', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member1 = User::factory()->create(['role' => 'member']);
    $member2 = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);

    Wishlist::create([
        'user_id' => $member1->id,
        'product_id' => $product->id,
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.campaigns.preview-count', ['segment_type' => 'all_members']))
        ->assertOk()
        ->assertJson(['count' => 2]);

    $this->actingAs($admin)
        ->getJson(route('admin.campaigns.preview-count', [
            'segment_type' => 'wishlist_product',
            'segment_target_id' => $product->id,
        ]))
        ->assertOk()
        ->assertJson(['count' => 1]);

    $this->actingAs($admin)
        ->getJson(route('admin.campaigns.preview-count', ['segment_type' => 'product_buyers']))
        ->assertOk()
        ->assertJson(['count' => 0]);
});

test('admin can update staff profile and password with audit log and rejects non-staff targets', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $staff = User::factory()->create(['role' => 'order_support', 'phone' => null, 'has_password' => false]);
    $regularMember = User::factory()->create(['role' => 'member']);

    $this->actingAs($admin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->patch(route('admin.staff.update', $staff), [
            'name' => 'Staf Support Baru',
            'email' => 'support-baru@miguna.id',
            'phone' => '081234567890',
            'password' => 'SecretPass#1234',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $staff->refresh();
    expect($staff->name)->toBe('Staf Support Baru')
        ->and($staff->email)->toBe('support-baru@miguna.id')
        ->and($staff->phone)->toBe('081234567890')
        ->and($staff->has_password)->toBeTrue()
        ->and(Hash::check('SecretPass#1234', $staff->password))->toBeTrue();

    $audit = AdminAuditLog::where('action', 'staff.update')->latest('id')->firstOrFail();
    expect($audit->metadata['password_changed'] ?? null)->toBeTrue()
        ->and(json_encode($audit->metadata))->not->toContain('SecretPass#1234');

    $this->actingAs($admin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->patch(route('admin.staff.update', $regularMember), [
            'name' => 'Should Fail',
            'email' => $regularMember->email,
        ])
        ->assertNotFound();
});

test('admin settings update, order resend notification, and question moderation record audit logs without leaking secrets', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);

    $this->actingAs($admin)
        ->post(route('admin.settings.update'), [
            'site_name' => 'Miguna Digital',
            'support_email' => 'support@miguna.id',
            'whatsapp_api_token' => 'SUPER-SECRET-WA-TOKEN-999',
            'meta_capi_access_token' => 'SUPER-SECRET-META-TOKEN-888',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $settingAudit = AdminAuditLog::where('action', 'setting.update')->latest('id')->firstOrFail();
    $serializedMeta = json_encode($settingAudit->metadata);
    expect($serializedMeta)->not->toContain('SUPER-SECRET-WA-TOKEN-999')
        ->and($serializedMeta)->not->toContain('SUPER-SECRET-META-TOKEN-888')
        ->and($settingAudit->metadata['secrets']['whatsapp_api_token'] ?? null)->toBe('updated')
        ->and($settingAudit->metadata['secrets']['meta_capi_access_token'] ?? null)->toBe('updated');

    $question = ProductQuestion::create([
        'product_id' => $product->id,
        'asker_name' => 'Calon Pembeli',
        'question' => 'Apakah kompatibel dengan Laravel 12?',
        'is_published' => true,
    ]);

    $this->actingAs($admin)
        ->patch(route('admin.questions.toggle', $question))
        ->assertRedirect();

    $this->actingAs($admin)
        ->delete(route('admin.questions.destroy', $question))
        ->assertRedirect();

    expect(AdminAuditLog::where('action', 'question.toggle_publish')->exists())->toBeTrue()
        ->and(AdminAuditLog::where('action', 'question.delete')->exists())->toBeTrue();

    $paidOrder = Order::create([
        'order_number' => 'ORD-RESEND-01',
        'user_id' => null,
        'customer_name' => 'Tamu Resend',
        'customer_email' => 'resend@example.com',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $mockNotification = Mockery::mock(OrderNotificationService::class);
    $mockNotification->shouldReceive('sendPaidNotifications')->once();
    $this->app->instance(OrderNotificationService::class, $mockNotification);

    $this->actingAs($admin)
        ->post(route('admin.orders.resend-notification', $paidOrder))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(AdminAuditLog::where('action', 'order.resend_notification')->exists())->toBeTrue();
});
