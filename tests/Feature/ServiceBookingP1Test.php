<?php

use App\Jobs\SendWhatsAppFulfillmentNotification;
use App\Mail\ServiceFulfillmentUpdatedMail;
use App\Models\BookingBlackout;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

test('admin bookings weekly view returns sessions and blackouts for requested week', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $order = Order::factory()->create(['status' => 'paid']);
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $sessionAt = CarbonImmutable::parse('2026-12-29 10:00:00', 'Asia/Jakarta')->utc();
    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_scheduled_at' => $sessionAt,
    ]);

    BookingBlackout::query()->create([
        'starts_at' => CarbonImmutable::parse('2026-12-30 09:00:00', 'Asia/Jakarta')->utc(),
        'ends_at' => CarbonImmutable::parse('2026-12-30 12:00:00', 'Asia/Jakarta')->utc(),
        'reason' => 'Cuti setengah hari',
    ]);

    $this->actingAs($admin)
        ->get('/admin/bookings?view=week&week=2026-12-28')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Bookings/Index')
            ->where('filters.view', 'week')
            ->has('weekDays', 7)
            ->has('weekDays.1.sessions', 1)
            ->has('weekDays.2.blackouts', 1)
        );
});

test('unscheduled reminder command notifies paid awaiting_schedule buyers older than 48h idempotently', function () {
    Mail::fake();
    Queue::fake();

    SiteSetting::set('whatsapp_notification_active', '1');
    SiteSetting::set('whatsapp_provider', 'fonnte');
    SiteSetting::setSecret('whatsapp_api_token', 'fake-token');

    $oldOrder = Order::factory()->create([
        'status' => 'paid',
        'paid_at' => now()->subHours(50),
        'customer_email' => 'lama@example.com',
        'customer_phone' => '081200001111',
    ]);
    $oldItem = OrderItem::factory()->create([
        'order_id' => $oldOrder->id,
        'fulfillment_status' => 'awaiting_schedule',
    ]);

    $freshOrder = Order::factory()->create([
        'status' => 'paid',
        'paid_at' => now()->subHours(12),
        'customer_email' => 'baru@example.com',
    ]);
    OrderItem::factory()->create([
        'order_id' => $freshOrder->id,
        'fulfillment_status' => 'awaiting_schedule',
    ]);

    $this->artisan('services:send-unscheduled-reminders')->assertSuccessful();

    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->hasTo('lama@example.com') && $m->notificationType === 'reminder_unscheduled');
    Mail::assertNotQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->hasTo('baru@example.com'));
    Queue::assertPushed(SendWhatsAppFulfillmentNotification::class, fn ($j): bool => $j->orderItemId === $oldItem->id && $j->notificationType === 'reminder_unscheduled');

    expect($oldItem->fresh()->fulfillment_unscheduled_reminded_at)->not->toBeNull();

    Mail::fake();
    Queue::fake();
    $this->artisan('services:send-unscheduled-reminders')->assertSuccessful();
    Mail::assertNothingQueued();
    Queue::assertNothingPushed();
});

test('completed email includes direct review link for member, hides when reviewed, and asks expired guest to login', function () {
    $member = User::factory()->create();
    $memberOrder = Order::factory()->create(['user_id' => $member->id, 'status' => 'paid']);
    $memberItem = OrderItem::factory()->create([
        'order_id' => $memberOrder->id,
        'fulfillment_status' => 'completed',
    ]);

    $memberMail = new ServiceFulfillmentUpdatedMail($memberItem, 'updated');
    $memberRendered = $memberMail->render();
    expect($memberRendered)->toContain('Tulis Ulasan Singkat')
        ->toContain('review='.$memberItem->id);

    Review::query()->create([
        'order_item_id' => $memberItem->id,
        'product_id' => $memberItem->product_id,
        'user_id' => $member->id,
        'customer_name' => $member->name,
        'rating' => 5,
        'comment' => 'Mantap sekali layanan deploynya!',
        'is_verified_buyer' => true,
        'is_approved' => true,
    ]);

    $reviewedMail = new ServiceFulfillmentUpdatedMail($memberItem->fresh(), 'updated');
    expect($reviewedMail->render())->not->toContain('Tulis Ulasan Singkat');

    $expiredGuestOrder = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subDays(2),
        'access_token' => 'expired-guest-tok',
    ]);
    $expiredGuestItem = OrderItem::factory()->create([
        'order_id' => $expiredGuestOrder->id,
        'fulfillment_status' => 'completed',
    ]);

    $guestMail = new ServiceFulfillmentUpdatedMail($expiredGuestItem, 'updated');
    expect($guestMail->render())->toContain('Daftar / Masuk untuk Menulis Ulasan');
});
