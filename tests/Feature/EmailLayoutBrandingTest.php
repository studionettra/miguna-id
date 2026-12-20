<?php

use App\Mail\AbandonedCartReminderMail;
use App\Mail\AdminAlertMail;
use App\Mail\CampaignBroadcastMail;
use App\Mail\OrderPendingMail;
use App\Mail\OrderRefundedMail;
use App\Mail\PaymentReminderMail;
use App\Mail\PaymentSuccessMail;
use App\Mail\ProductQuestionAnsweredMail;
use App\Mail\ProductUpdatedEmail;
use App\Mail\ReferralRewardMail;
use App\Mail\ReviewReminderMail;
use App\Mail\TicketRepliedMail;
use App\Mail\WishlistPriceDropMail;
use App\Models\AdminAlert;
use App\Models\Coupon;
use App\Models\License;
use App\Models\MarketingCampaign;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('payment success email renders Miguna branding, receipt breakdown, license, drive notice, and guest CTA', function () {
    $product = Product::factory()->create(['title' => 'Starter Kit SaaS']);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Lisensi Tim',
        'price' => 250000,
        'access_strategy' => 'gdrive_restricted',
    ]);

    $order = Order::factory()->create([
        'user_id' => null,
        'customer_name' => 'Rina Tamu',
        'customer_email' => 'rina@example.com',
        'google_email' => 'rina.drive@gmail.com',
        'order_number' => 'ORD-BRAND-001',
        'subtotal' => 250000,
        'discount_amount' => 50000,
        'coupon_code' => 'HEMAT50',
        'total_amount' => 200000,
        'status' => 'paid',
        'paid_at' => now(),
        'payment_method' => 'qris',
        'access_token' => 'guest-token-brand-1',
    ]);

    $orderItem = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 250000,
        'quantity' => 1,
    ]);

    License::create([
        'order_id' => $order->id,
        'order_item_id' => $orderItem->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'license_key' => 'MIGUNA-ABCD-1234-EFGH',
        'max_activations' => 3,
    ]);

    $order->load(['items.product', 'items.productVariation', 'items.license']);

    $guestUser = (object) [
        'name' => 'Rina Tamu',
        'email' => 'rina@example.com',
        'is_guest' => true,
    ];

    $html = (new PaymentSuccessMail($order, $guestUser, '%PDF-1.4'))->render();

    expect($html)
        ->toContain('src="data:image/png;base64,')
        ->toContain('alt="Miguna"')
        ->toContain('#313A2E')
        ->toContain('#ED2144')
        ->toContain('ORD-BRAND-001')
        ->toContain('Lunas')
        ->toContain('QRIS')
        ->toContain('Starter Kit SaaS')
        ->toContain('HEMAT50')
        ->toContain('200.000')
        ->toContain('MIGUNA-ABCD-1234-EFGH')
        ->toContain('rina.drive@gmail.com')
        ->toContain('Akses Produk Anda')
        ->toContain('Daftar Akun')
        ->toContain('support@miguna.id')
        ->toContain('Hak cipta dilindungi undang-undang.');

    $directViewHtml = view('emails.orders.success', [
        'order' => $order,
        'user' => $guestUser,
    ])->render();

    expect($directViewHtml)->toContain('miguna-logo-dark.png');
});

test('order pending email renders Miguna branding, bill summary, items, and payment CTA', function () {
    $user = User::factory()->create(['name' => 'Andi Pembeli']);
    $product = Product::factory()->create(['title' => 'Template Landing Page']);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Standar',
        'price' => 150000,
    ]);

    $order = Order::factory()->create([
        'user_id' => $user->id,
        'customer_name' => $user->name,
        'customer_email' => $user->email,
        'order_number' => 'ORD-PEND-002',
        'subtotal' => 150000,
        'discount_amount' => 0,
        'total_amount' => 150000,
        'status' => 'pending',
        'payment_url' => 'https://checkout-sandbox.doku.com/pay/test-token',
    ]);

    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 150000,
        'quantity' => 1,
    ]);

    $html = (new OrderPendingMail($order, $user))->render();

    expect($html)
        ->toContain('src="data:image/png;base64,')
        ->toContain('alt="Miguna"')
        ->toContain('#313A2E')
        ->toContain('#ED2144')
        ->toContain('ORD-PEND-002')
        ->toContain('Menunggu')
        ->toContain('Template Landing Page')
        ->toContain('150.000')
        ->toContain('Bayar Sekarang')
        ->toContain('https://checkout-sandbox.doku.com/pay/test-token')
        ->toContain('support@miguna.id')
        ->toContain('Hak cipta dilindungi undang-undang.');
});

test('all unified HTML notification emails render Miguna logo, palette, and official footer', function () {
    $user = User::factory()->create(['name' => 'Budi Member']);
    $product = Product::factory()->create(['title' => 'UI Kit Dashboard']);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Pro',
        'price' => 180000,
    ]);

    $order = Order::factory()->create([
        'user_id' => $user->id,
        'customer_name' => $user->name,
        'customer_email' => $user->email,
        'order_number' => 'ORD-NOTIF-003',
        'total_amount' => 180000,
        'refund_amount' => 180000,
        'refund_reason' => 'Permintaan pembeli sesuai kebijakan.',
        'status' => 'refunded',
    ]);

    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 180000,
        'quantity' => 1,
    ]);

    $coupon = Coupon::factory()->create([
        'code' => 'REF-TEST-10',
        'discount_type' => 'percentage',
        'discount_amount' => 10,
        'min_purchase' => 50000,
    ]);

    $campaign = MarketingCampaign::create([
        'title' => 'Rilis Produk Baru',
        'subject' => 'Rilis Produk Baru Miguna',
        'body' => 'Kami baru merilis starter kit baru di katalog.',
        'channel' => 'email',
        'segment_type' => 'all_members',
        'status' => 'draft',
    ]);

    $question = ProductQuestion::create([
        'product_id' => $product->id,
        'user_id' => $user->id,
        'asker_name' => $user->name,
        'question' => 'Apakah mendukung Laravel 13?',
        'answer' => 'Ya, sudah diuji pada Laravel 13.',
        'is_published' => true,
    ]);

    $ticket = SupportTicket::create([
        'ticket_number' => 'TKT-1001',
        'user_id' => $user->id,
        'subject' => 'Kendala unduh berkas',
        'status' => 'answered',
        'priority' => 'normal',
    ]);

    $reply = SupportTicketReply::create([
        'support_ticket_id' => $ticket->id,
        'user_id' => $user->id,
        'message' => 'Tautan unduhan sudah kami perbarui.',
        'is_admin' => true,
    ]);

    $mailables = [
        new OrderRefundedMail($order),
        new AbandonedCartReminderMail($user, [
            ['title' => $product->title, 'variation' => $variation->name, 'price' => 180000.0],
        ]),
        new ReviewReminderMail($order),
        new ReferralRewardMail($user, $coupon, $order),
        new CampaignBroadcastMail($campaign, $user),
        new ProductQuestionAnsweredMail($question),
        new TicketRepliedMail($ticket, $reply),
        new WishlistPriceDropMail($user, $product, 120000, 180000),
    ];

    foreach ($mailables as $mailable) {
        $html = $mailable->render();

        expect($html)
            ->toContain('src="data:image/png;base64,')
            ->toContain('alt="Miguna"')
            ->toContain('#313A2E')
            ->toContain('#ED2144')
            ->toContain('support@miguna.id')
            ->toContain('Hak cipta dilindungi undang-undang.');
    }
});

test('markdown emails and Fortify email verification use custom Miguna theme', function () {
    $user = User::factory()->create(['name' => 'Dewi Member']);
    $product = Product::factory()->create(['title' => 'Boilerplate Inertia']);
    $update = ProductUpdate::factory()->create([
        'product_id' => $product->id,
        'version' => '2.0.0',
        'email_message' => 'Pembaruan versi 2.0 telah tersedia.',
        'changelog' => 'Perbaikan bug dan pembaruan dependensi.',
    ]);

    $order = Order::factory()->create([
        'user_id' => $user->id,
        'customer_name' => $user->name,
        'customer_email' => $user->email,
        'order_number' => 'ORD-MD-004',
        'total_amount' => 125000,
        'status' => 'pending',
        'payment_url' => 'https://checkout-sandbox.doku.com/pay/md-test',
    ]);

    $alert = AdminAlert::create([
        'type' => 'late_payment_closed_order',
        'severity' => 'critical',
        'title' => 'Pembayaran Terlambat',
        'message' => 'Perlu peninjauan admin.',
        'context' => ['order_number' => 'ORD-MD-004'],
    ]);

    $markdownRenders = [
        (new PaymentReminderMail($order))->render(),
        (new ProductUpdatedEmail($update, $user))->render(),
        (new AdminAlertMail($alert))->render(),
        (string) (new VerifyEmail)->toMail($user)->render(),
    ];

    foreach ($markdownRenders as $html) {
        expect($html)
            ->toContain('miguna-logo-dark.png')
            ->toContain('alt="Miguna"')
            ->toContain('#313A2E')
            ->toContain('#ED2144')
            ->toContain('support@miguna.id')
            ->toContain('Hak cipta dilindungi undang-undang.');
    }
});
