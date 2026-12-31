<?php

use App\Jobs\SendWhatsAppFulfillmentNotification;
use App\Mail\ServiceFulfillmentUpdatedMail;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CalendarInviteService;
use App\Services\WhatsAppService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

test('admin fulfillment update queues email with ics and fonnte whatsapp job on meaningful change', function () {
    Mail::fake();
    Queue::fake();

    SiteSetting::set('whatsapp_notification_active', '1');
    SiteSetting::set('whatsapp_provider', 'fonnte');
    SiteSetting::setSecret('whatsapp_api_token', 'fake-fonnte-token');

    $admin = User::factory()->create(['role' => 'admin']);
    $buyer = User::factory()->create(['email' => 'pembeli@example.com']);
    $product = Product::factory()->create(['title' => 'MotoCare Pro']);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Dibantu Deploy',
    ]);

    $order = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'paid',
        'customer_email' => 'pembeli@example.com',
        'customer_phone' => '081234567890',
    ]);

    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'fulfillment_status' => 'awaiting_schedule',
    ]);

    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'scheduled',
            'fulfillment_scheduled_at' => '2026-12-31T08:00:00Z',
            'fulfillment_meeting_url' => 'https://meet.google.com/abc-defg-hij',
            'fulfillment_notes' => 'Siapkan akun Google Anda.',
            'send_notification' => true,
        ]
    )->assertRedirect()->assertSessionHas('success');

    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, function (ServiceFulfillmentUpdatedMail $mail) use ($item): bool {
        $attachments = $mail->attachments();

        return $mail->hasTo('pembeli@example.com')
            && $mail->orderItem->id === $item->id
            && count($attachments) === 1;
    });

    Queue::assertPushed(SendWhatsAppFulfillmentNotification::class, function (SendWhatsAppFulfillmentNotification $job) use ($item): bool {
        return $job->orderItemId === $item->id && $job->notificationType === 'updated';
    });

    $item->refresh();
    expect($item->fulfillment_notified_at)->not->toBeNull();

    // Re-submitting identical values must not spam the buyer.
    Mail::fake();
    Queue::fake();

    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'scheduled',
            'fulfillment_scheduled_at' => '2026-12-31T08:00:00Z',
            'fulfillment_meeting_url' => 'https://meet.google.com/abc-defg-hij',
            'fulfillment_notes' => 'Siapkan akun Google Anda.',
            'send_notification' => true,
        ]
    )->assertRedirect();

    Mail::assertNothingQueued();
    Queue::assertNothingPushed();

    // Changing notes with send_notification = false must skip notifications.
    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'scheduled',
            'fulfillment_scheduled_at' => '2026-12-31T08:00:00Z',
            'fulfillment_meeting_url' => 'https://meet.google.com/abc-defg-hij',
            'fulfillment_notes' => 'Catatan internal revisi kecil.',
            'send_notification' => false,
        ]
    )->assertRedirect();

    Mail::assertNothingQueued();
    Queue::assertNothingPushed();
});

test('calendar invite service generates valid escaped RFC 5545 ics with stable uid and sequence', function () {
    $product = Product::factory()->create(['title' => 'MotoCare, Pro; v1']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Dibantu Deploy']);
    $order = Order::factory()->create(['order_number' => 'MGN-2026-999']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_scheduled_at' => now()->addDay()->utc(),
        'fulfillment_meeting_url' => 'https://meet.google.com/xyz-1234-abc',
        'fulfillment_notes' => "Baris 1\nBaris 2, penting; ok",
    ]);

    $service = app(CalendarInviteService::class);
    $ics = $service->generateForOrderItem($item, $item->fulfillment_scheduled_at, 45, 2, 'REQUEST');

    expect($ics)->toContain('BEGIN:VCALENDAR')
        ->toContain('METHOD:REQUEST')
        ->toContain("UID:miguna-session-{$item->id}@miguna.id")
        ->toContain('SEQUENCE:2')
        ->toContain('MotoCare\, Pro\; v1')
        ->toContain('Baris 1\nBaris 2\, penting\; ok')
        ->toContain('END:VCALENDAR');
});

test('whatsapp fulfillment job sends message via fonnte api', function () {
    Http::fake([
        'https://api.fonnte.com/send' => Http::response(['status' => true, 'id' => ['msg-1']], 200),
    ]);

    SiteSetting::set('whatsapp_notification_active', '1');
    SiteSetting::set('whatsapp_provider', 'fonnte');
    SiteSetting::setSecret('whatsapp_api_token', 'fake-fonnte-token');

    $order = Order::factory()->create([
        'status' => 'paid',
        'customer_name' => 'Budi',
        'customer_phone' => '081234567890',
        'order_number' => 'MGN-WA-001',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_scheduled_at' => now()->addDays(2)->utc(),
        'fulfillment_meeting_url' => 'https://meet.google.com/abc-defg-hij',
    ]);

    (new SendWhatsAppFulfillmentNotification($item->id, 'updated'))->handle(app(WhatsAppService::class));

    Http::assertSent(function ($request): bool {
        return $request->url() === 'https://api.fonnte.com/send'
            && $request['target'] === '6281234567890'
            && str_contains((string) $request['message'], 'MGN-WA-001')
            && str_contains((string) $request['message'], 'https://meet.google.com/abc-defg-hij');
    });
});

test('session reminders command sends 24h and 1h reminders idempotently', function () {
    Mail::fake();
    Queue::fake();

    SiteSetting::set('whatsapp_notification_active', '1');
    SiteSetting::set('whatsapp_provider', 'fonnte');
    SiteSetting::setSecret('whatsapp_api_token', 'fake-fonnte-token');

    $order24 = Order::factory()->create(['status' => 'paid', 'customer_email' => 'h1@example.com', 'customer_phone' => '081200000001']);
    $item24 = OrderItem::factory()->create([
        'order_id' => $order24->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_scheduled_at' => now()->utc()->addHours(24),
    ]);

    $order1 = Order::factory()->create(['status' => 'paid', 'customer_email' => 'j1@example.com', 'customer_phone' => '081200000002']);
    $item1 = OrderItem::factory()->create([
        'order_id' => $order1->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_scheduled_at' => now()->utc()->addMinutes(60),
    ]);

    $this->artisan('services:send-session-reminders')->assertSuccessful();

    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->hasTo('h1@example.com') && $m->notificationType === 'reminder_24h');
    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->hasTo('j1@example.com') && $m->notificationType === 'reminder_1h');
    Queue::assertPushed(SendWhatsAppFulfillmentNotification::class, 2);

    $item24->refresh();
    $item1->refresh();
    expect($item24->fulfillment_reminded_24h_at)->not->toBeNull()
        ->and($item1->fulfillment_reminded_1h_at)->not->toBeNull();

    // Second run must be idempotent.
    Mail::fake();
    Queue::fake();

    $this->artisan('services:send-session-reminders')->assertSuccessful();

    Mail::assertNothingQueued();
    Queue::assertNothingPushed();
});

test('changing scheduled time resets reminder timestamps', function () {
    Mail::fake();
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $order = Order::factory()->create(['status' => 'paid', 'customer_email' => 'resched@example.com']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_scheduled_at' => now()->utc()->addDay(),
        'fulfillment_reminded_24h_at' => now()->subHour(),
        'fulfillment_reminded_1h_at' => now()->subMinutes(10),
    ]);

    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'scheduled',
            'fulfillment_scheduled_at' => now()->utc()->addDays(3)->toIso8601String(),
            'send_notification' => true,
        ]
    )->assertRedirect();

    $item->refresh();
    expect($item->fulfillment_reminded_24h_at)->toBeNull()
        ->and($item->fulfillment_reminded_1h_at)->toBeNull();
});
