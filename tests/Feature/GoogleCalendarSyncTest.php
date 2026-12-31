<?php

use App\Models\BookingBlackout;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ServiceBooking;
use App\Services\GoogleCalendarService;
use Carbon\CarbonImmutable;
use Google\Service\Calendar;
use Google\Service\Calendar\Event;
use Google\Service\Calendar\EventDateTime;
use Google\Service\Calendar\Events;
use Google\Service\Calendar\Resource\Events as EventsResource;

test('google calendar pushBooking inserts event and saves auto-generated meet link', function () {
    $order = Order::factory()->create(['status' => 'paid', 'order_number' => 'MGN-GCAL-1', 'customer_name' => 'Ani']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'fulfillment_status' => 'scheduled',
        'fulfillment_meeting_url' => null,
    ]);
    $booking = ServiceBooking::query()->create([
        'order_item_id' => $item->id,
        'starts_at' => CarbonImmutable::parse('2026-12-29 09:00:00', 'Asia/Jakarta')->utc(),
        'ends_at' => CarbonImmutable::parse('2026-12-29 09:45:00', 'Asia/Jakarta')->utc(),
        'status' => ServiceBooking::STATUS_CONFIRMED,
    ]);

    $createdEvent = new Event(['id' => 'gcal-evt-123']);
    $createdEvent->setHangoutLink('https://meet.google.com/auto-generated-link');

    $eventsResource = Mockery::mock(EventsResource::class);
    $eventsResource->shouldReceive('insert')->once()->andReturn($createdEvent);

    $calendar = Mockery::mock(Calendar::class);
    $calendar->events = $eventsResource;

    $service = new GoogleCalendarService($calendar);
    $eventId = $service->pushBooking($booking);

    expect($eventId)->toBe('gcal-evt-123')
        ->and($booking->fresh()->google_event_id)->toBe('gcal-evt-123')
        ->and($item->fresh()->fulfillment_meeting_url)->toBe('https://meet.google.com/auto-generated-link');
});

test('google calendar pullBusySlots creates privacy-safe blackouts, skips own events, and prunes removed events', function () {
    $ownOrder = Order::factory()->create(['status' => 'paid']);
    $ownItem = OrderItem::factory()->create(['order_id' => $ownOrder->id]);
    ServiceBooking::query()->create([
        'order_item_id' => $ownItem->id,
        'starts_at' => now()->addDay()->utc(),
        'ends_at' => now()->addDay()->addMinutes(45)->utc(),
        'status' => ServiceBooking::STATUS_CONFIRMED,
        'google_event_id' => 'own-miguna-event',
    ]);

    BookingBlackout::query()->create([
        'starts_at' => now()->addDays(2)->utc(),
        'ends_at' => now()->addDays(2)->addHour()->utc(),
        'reason' => 'Sibuk (Google Calendar)',
        'source' => 'google_calendar',
        'external_event_id' => 'deleted-event-id',
    ]);

    $ownEvent = new Event(['id' => 'own-miguna-event', 'summary' => 'Sesi Miguna', 'status' => 'confirmed']);
    $ownEvent->setStart(new EventDateTime(['dateTime' => now()->addDay()->utc()->toRfc3339String()]));
    $ownEvent->setEnd(new EventDateTime(['dateTime' => now()->addDay()->addMinutes(45)->utc()->toRfc3339String()]));

    $busyEvent = new Event(['id' => 'private-meeting-99', 'summary' => 'RAHASIA DOKTER GIGI', 'status' => 'confirmed']);
    $busyEvent->setStart(new EventDateTime(['dateTime' => now()->addDays(3)->utc()->toRfc3339String()]));
    $busyEvent->setEnd(new EventDateTime(['dateTime' => now()->addDays(3)->addHour()->utc()->toRfc3339String()]));

    $transparentEvent = new Event(['id' => 'free-allday', 'summary' => 'Catatan Gratis', 'status' => 'confirmed', 'transparency' => 'transparent']);
    $transparentEvent->setStart(new EventDateTime(['dateTime' => now()->addDays(4)->utc()->toRfc3339String()]));
    $transparentEvent->setEnd(new EventDateTime(['dateTime' => now()->addDays(4)->addHour()->utc()->toRfc3339String()]));

    $eventsList = new Events;
    $eventsList->setItems([$ownEvent, $busyEvent, $transparentEvent]);

    $eventsResource = Mockery::mock(EventsResource::class);
    $eventsResource->shouldReceive('listEvents')->once()->andReturn($eventsList);

    $calendar = Mockery::mock(Calendar::class);
    $calendar->events = $eventsResource;

    $service = new GoogleCalendarService($calendar);
    $result = $service->pullBusySlots();

    expect($result['synced'])->toBe(1)
        ->and($result['deleted'])->toBe(1);

    $blackout = BookingBlackout::query()->where('external_event_id', 'private-meeting-99')->firstOrFail();
    expect($blackout->reason)->toBe('Sibuk (Google Calendar)')
        ->and($blackout->reason)->not->toContain('DOKTER');

    expect(BookingBlackout::query()->where('external_event_id', 'own-miguna-event')->exists())->toBeFalse()
        ->and(BookingBlackout::query()->where('external_event_id', 'deleted-event-id')->exists())->toBeFalse()
        ->and(BookingBlackout::query()->where('external_event_id', 'free-allday')->exists())->toBeFalse();
});
