<?php

use App\Jobs\SendWhatsAppAdminBookingAlert;
use App\Jobs\SendWhatsAppFulfillmentNotification;
use App\Mail\AdminServiceBookingAlertMail;
use App\Mail\ServiceFulfillmentUpdatedMail;
use App\Models\BookingBlackout;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\ServiceBooking;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\BookingSlotService;
use App\Services\OrderRefundService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

function createInternalCalendarPurchase(?User $user = null, array $orderOverrides = []): array
{
    $product = Product::factory()->create(['title' => 'MotoCare Pro']);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Dibantu Deploy',
    ]);
    ProductVariationDeliverable::factory()->booking('internal_calendar')->create([
        'product_variation_id' => $variation->id,
    ]);

    $order = Order::factory()->create(array_merge([
        'user_id' => $user?->id,
        'status' => 'paid',
        'paid_at' => now(),
        'customer_email' => $user?->email ?? 'guest-booking@example.com',
        'customer_phone' => '081234567890',
        'access_token' => $user ? null : 'guest-booking-token-xyz',
    ], $orderOverrides));

    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'fulfillment_status' => 'awaiting_schedule',
    ]);

    $entitlement = null;
    if ($user) {
        $entitlement = Entitlement::create([
            'user_id' => $user->id,
            'order_id' => $order->id,
            'product_id' => $product->id,
            'product_variation_id' => $variation->id,
            'granted_at' => now(),
        ]);
    }

    return [$order, $item, $entitlement, $product, $variation];
}

test('default booking rules open mon-sat 09:00-17:00 wib, close sunday, and filter blackouts without leaking pii', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta')); // Monday

    $service = app(BookingSlotService::class);
    $sundaySlots = $service->availableSlotsForDate('2027-01-03');
    expect($sundaySlots)->toBe([]);

    $tuesdaySlots = $service->availableSlotsForDate('2026-12-29');
    expect($tuesdaySlots)->not->toBeEmpty()
        ->and($tuesdaySlots[0]['label'])->toBe('09:00 – 09:45 WIB')
        ->and($tuesdaySlots[1]['label'])->toBe('10:00 – 10:45 WIB')
        ->and($tuesdaySlots[0])->not->toHaveKeys(['customer_email', 'customer_name', 'order_number']);

    BookingBlackout::query()->create([
        'starts_at' => CarbonImmutable::parse('2026-12-29 09:00:00', 'Asia/Jakarta')->utc(),
        'ends_at' => CarbonImmutable::parse('2026-12-29 11:00:00', 'Asia/Jakarta')->utc(),
        'reason' => 'Rapat internal',
    ]);

    $filteredSlots = $service->availableSlotsForDate('2026-12-29');
    expect($filteredSlots[0]['label'])->toBe('11:00 – 11:45 WIB');
});

test('member can reserve slot, prevents double booking, enforces reschedule limit, and downloads ics', function () {
    Mail::fake();
    Queue::fake();

    SiteSetting::set('whatsapp_notification_active', '1');
    SiteSetting::set('whatsapp_provider', 'fonnte');
    SiteSetting::setSecret('whatsapp_api_token', 'fake-fonnte-token');

    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta'));

    $buyer1 = User::factory()->create(['email' => 'satu@example.com']);
    $buyer2 = User::factory()->create(['email' => 'dua@example.com']);
    [$order1, $item1, $ent1] = createInternalCalendarPurchase($buyer1);
    [$order2, $item2, $ent2] = createInternalCalendarPurchase($buyer2);

    $slotIso = CarbonImmutable::parse('2026-12-29 09:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $slotIso2 = CarbonImmutable::parse('2026-12-29 10:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $slotIso3 = CarbonImmutable::parse('2026-12-29 11:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $slotIso4 = CarbonImmutable::parse('2026-12-29 12:00:00', 'Asia/Jakarta')->utc()->toIso8601String();

    $this->actingAs($buyer1)
        ->post(route('member.products.booking.store', $ent1->id), [
            'starts_at' => $slotIso,
            'customer_note' => 'Mohon bantu setting PIN juga.',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $item1->refresh();
    expect($item1->fulfillment_status)->toBe('scheduled');
    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->hasTo('satu@example.com'));
    Queue::assertPushed(SendWhatsAppFulfillmentNotification::class);

    // Second buyer cannot take the same full slot.
    $this->actingAs($buyer2)
        ->post(route('member.products.booking.store', $ent2->id), [
            'starts_at' => $slotIso,
        ])
        ->assertSessionHasErrors(['starts_at']);

    // Download .ics works.
    $icsResp = $this->actingAs($buyer1)->get(route('member.products.booking.ics', $ent1->id));
    $icsResp->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');
    expect($icsResp->getContent())->toContain('BEGIN:VCALENDAR')
        ->toContain('SEQUENCE:0');

    // Reschedule #1 & #2 succeed (max = 2), #3 fails.
    $this->actingAs($buyer1)->post(route('member.products.booking.store', $ent1->id), ['starts_at' => $slotIso2])->assertRedirect()->assertSessionHas('success');
    $this->actingAs($buyer1)->post(route('member.products.booking.store', $ent1->id), ['starts_at' => $slotIso3])->assertRedirect()->assertSessionHas('success');
    $this->actingAs($buyer1)->post(route('member.products.booking.store', $ent1->id), ['starts_at' => $slotIso4])->assertSessionHasErrors(['starts_at']);

    $active = ServiceBooking::query()->active()->where('order_item_id', $item1->id)->firstOrFail();
    expect($active->reschedule_count)->toBe(2)
        ->and($active->reschedule_sequence)->toBe(2);
});

test('refund cancels active booking, frees slot, and sends cancel ics email', function () {
    Mail::fake();
    Queue::fake();

    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta'));

    $buyer = User::factory()->create(['email' => 'refund-buyer@example.com']);
    [$order, $item, $ent] = createInternalCalendarPurchase($buyer);
    $slotIso = CarbonImmutable::parse('2026-12-29 14:00:00', 'Asia/Jakarta')->utc()->toIso8601String();

    app(BookingSlotService::class)->reserveSlot($item, $slotIso, null, $buyer->id);

    Mail::fake();

    app(OrderRefundService::class)->refund($order->fresh(), null, 'Permintaan batal');

    $booking = ServiceBooking::query()->where('order_item_id', $item->id)->firstOrFail();
    expect($booking->status)->toBe(ServiceBooking::STATUS_CANCELLED)
        ->and($booking->cancelled_by)->toBe('system');

    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->notificationType === 'cancelled' && $m->calendarMethod === 'CANCEL');

    // Slot is free again.
    $slots = app(BookingSlotService::class)->availableSlotsForDate('2026-12-29');
    expect(collect($slots)->contains(fn ($s): bool => $s['label'] === '14:00 – 14:45 WIB'))->toBeTrue();
});

test('guest booking enforces valid token and 24 hour window', function () {
    Mail::fake();
    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta'));

    [$order, $item] = createInternalCalendarPurchase(null, ['paid_at' => now()->subHours(2)]);
    $slotIso = CarbonImmutable::parse('2026-12-29 15:00:00', 'Asia/Jakarta')->utc()->toIso8601String();

    $this->getJson(route('guest.booking.slots', ['order' => $order->id, 'item' => $item->id, 'token' => 'wrong']))
        ->assertForbidden();

    $this->getJson(route('guest.booking.slots', ['order' => $order->id, 'item' => $item->id, 'token' => $order->access_token]))
        ->assertOk()
        ->assertJsonStructure(['dates', 'selected_date', 'slots']);

    $this->post(route('guest.booking.store', ['order' => $order->id, 'item' => $item->id, 'token' => $order->access_token]), [
        'starts_at' => $slotIso,
    ])->assertRedirect()->assertSessionHas('success');

    $order->update(['paid_at' => now()->subHours(25)]);

    $this->getJson(route('guest.booking.slots', ['order' => $order->id, 'item' => $item->id, 'token' => $order->access_token]))
        ->assertForbidden();
});

test('admin can manage booking rules, settings, and blackouts while members are forbidden', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $finance = User::factory()->create(['role' => 'finance']);
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($member)->get('/admin/bookings')->assertRedirect();
    $this->actingAs($finance)->get('/admin/bookings')->assertForbidden();

    $this->actingAs($admin)->put('/admin/bookings/rules', [
        'rules' => collect(range(0, 6))->map(fn (int $day): array => [
            'day_of_week' => $day,
            'start_time' => '10:00',
            'end_time' => '16:00',
            'slot_duration_minutes' => 30,
            'buffer_minutes' => 15,
            'max_concurrent_bookings' => 2,
            'is_active' => $day >= 1 && $day <= 5,
        ])->all(),
    ])->assertRedirect()->assertSessionHas('success');

    $this->actingAs($admin)->patch('/admin/bookings/settings', [
        'min_notice_hours' => 6,
        'max_days_ahead' => 21,
        'max_reschedules' => 3,
        'reschedule_cutoff_hours' => 4,
        'default_meeting_url' => 'https://meet.google.com/default-room',
    ])->assertRedirect()->assertSessionHas('success');

    $this->actingAs($admin)->post('/admin/bookings/blackouts', [
        'starts_at' => '2027-01-01T00:00:00Z',
        'ends_at' => '2027-01-01T16:59:00Z',
        'reason' => 'Tahun Baru',
    ])->assertRedirect()->assertSessionHas('success');

    $blackout = BookingBlackout::query()->firstOrFail();
    $this->actingAs($admin)->delete("/admin/bookings/blackouts/{$blackout->id}")
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(BookingBlackout::query()->count())->toBe(0);
    expect(app(BookingSlotService::class)->getSettings()['max_reschedules'])->toBe(3);
});

test('admin schedule update from order detail syncs service_bookings, keeps buyer reschedule quota, and sends accurate ics', function () {
    Mail::fake();
    Queue::fake();

    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta'));

    $admin = User::factory()->create(['role' => 'admin']);
    $buyer = User::factory()->create(['email' => 'sync-buyer@example.com']);
    [$order, $item, $ent] = createInternalCalendarPurchase($buyer);

    $oldSlotIso = CarbonImmutable::parse('2026-12-29 09:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $newSlotIso = CarbonImmutable::parse('2026-12-29 11:00:00', 'Asia/Jakarta')->utc()->toIso8601String();

    $originalBooking = app(BookingSlotService::class)->reserveSlot($item, $oldSlotIso, 'Catatan awal', $buyer->id);

    Mail::fake();
    Queue::fake();

    // Admin moves the schedule directly from /admin/orders/{id}.
    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'scheduled',
            'fulfillment_scheduled_at' => $newSlotIso,
            'fulfillment_meeting_url' => 'https://meet.google.com/admin-move',
            'send_notification' => true,
        ]
    )->assertRedirect()->assertSessionHas('success');

    $originalBooking->refresh();
    expect($originalBooking->status)->toBe(ServiceBooking::STATUS_RESCHEDULED);

    $newBooking = ServiceBooking::query()->active()->where('order_item_id', $item->id)->firstOrFail();
    expect($newBooking->reschedule_sequence)->toBe(1)
        ->and($newBooking->reschedule_count)->toBe(0);

    // Old 09:00 slot is open again; new 11:00 slot is now locked.
    $slots = collect(app(BookingSlotService::class)->availableSlotsForDate('2026-12-29'))->pluck('label');
    expect($slots)->toContain('09:00 – 09:45 WIB')
        ->not->toContain('11:00 – 11:45 WIB');

    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, fn ($m): bool => $m->calendarSequence === 1 && $m->calendarMethod === 'REQUEST');

    // Admin marks completed -> active booking becomes completed.
    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'completed',
            'fulfillment_scheduled_at' => $newSlotIso,
            'send_notification' => true,
        ]
    )->assertRedirect();

    expect($newBooking->fresh()->status)->toBe(ServiceBooking::STATUS_COMPLETED);
});

test('admin reverting scheduled item to awaiting_schedule cancels active booking and sends cancel ics', function () {
    Mail::fake();
    Queue::fake();

    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta'));

    $admin = User::factory()->create(['role' => 'admin']);
    $buyer = User::factory()->create(['email' => 'cancel-buyer@example.com']);
    [$order, $item] = createInternalCalendarPurchase($buyer);

    $slotIso = CarbonImmutable::parse('2026-12-29 13:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $booking = app(BookingSlotService::class)->reserveSlot($item, $slotIso, null, $buyer->id);

    Mail::fake();
    Queue::fake();

    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'awaiting_schedule',
            'fulfillment_scheduled_at' => null,
            'send_notification' => true,
        ]
    )->assertRedirect();

    $booking->refresh();
    expect($booking->status)->toBe(ServiceBooking::STATUS_CANCELLED)
        ->and($booking->cancelled_by)->toBe('admin');

    $slots = collect(app(BookingSlotService::class)->availableSlotsForDate('2026-12-29'))->pluck('label');
    expect($slots)->toContain('13:00 – 13:45 WIB');

    Mail::assertQueued(ServiceFulfillmentUpdatedMail::class, function (ServiceFulfillmentUpdatedMail $mail): bool {
        return $mail->notificationType === 'cancelled'
            && $mail->calendarMethod === 'CANCEL'
            && count($mail->attachments()) === 1;
    });
});

test('buyer booking and reschedule notify admin via support_email and fonnte whatsapp while admin actions do not', function () {
    Mail::fake();
    Queue::fake();

    SiteSetting::set('support_email', 'ops@miguna.id');
    SiteSetting::set('contact_phone', '081299998888');
    SiteSetting::set('whatsapp_notification_active', '1');
    SiteSetting::set('whatsapp_provider', 'fonnte');
    SiteSetting::setSecret('whatsapp_api_token', 'fake-fonnte-token');

    $this->travelTo(CarbonImmutable::parse('2026-12-28 08:00:00', 'Asia/Jakarta'));

    $buyer = User::factory()->create(['email' => 'alert-buyer@example.com']);
    [$order, $item, $ent] = createInternalCalendarPurchase($buyer);

    $slot1 = CarbonImmutable::parse('2026-12-29 09:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $slot2 = CarbonImmutable::parse('2026-12-29 10:00:00', 'Asia/Jakarta')->utc()->toIso8601String();
    $slot3 = CarbonImmutable::parse('2026-12-29 11:00:00', 'Asia/Jakarta')->utc()->toIso8601String();

    // Buyer initial booking.
    $this->actingAs($buyer)->post(route('member.products.booking.store', $ent->id), [
        'starts_at' => $slot1,
        'customer_note' => 'Tolong dibantu setup awal.',
    ])->assertRedirect();

    Mail::assertQueued(AdminServiceBookingAlertMail::class, fn ($m): bool => $m->hasTo('ops@miguna.id') && $m->isReschedule === false);
    Queue::assertPushed(SendWhatsAppAdminBookingAlert::class, fn ($job): bool => $job->isReschedule === false);

    // Buyer reschedule.
    Mail::fake();
    Queue::fake();

    $this->actingAs($buyer)->post(route('member.products.booking.store', $ent->id), [
        'starts_at' => $slot2,
    ])->assertRedirect();

    Mail::assertQueued(AdminServiceBookingAlertMail::class, fn ($m): bool => $m->hasTo('ops@miguna.id') && $m->isReschedule === true && $m->previousStartsAtIso !== null);
    Queue::assertPushed(SendWhatsAppAdminBookingAlert::class, fn ($job): bool => $job->isReschedule === true && $job->previousStartsAtIso !== null);

    // Admin action does NOT send self-alert to admin.
    Mail::fake();
    Queue::fake();

    app(BookingSlotService::class)->reserveSlot($item, $slot3, null, null, isAdminAction: true);

    Mail::assertNotQueued(AdminServiceBookingAlertMail::class);
    Queue::assertNotPushed(SendWhatsAppAdminBookingAlert::class);
});
