<?php

namespace App\Services;

use App\Jobs\SendWhatsAppAdminBookingAlert;
use App\Jobs\SyncBookingToGoogleCalendarJob;
use App\Mail\AdminServiceBookingAlertMail;
use App\Models\BookingAvailabilityRule;
use App\Models\BookingBlackout;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ServiceBooking;
use App\Models\SiteSetting;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class BookingSlotService
{
    public const TIMEZONE = 'Asia/Jakarta';

    /**
     * Day names indexed by Carbon dayOfWeek (0 = Sunday .. 6 = Saturday).
     *
     * @var array<int, string>
     */
    public const DAY_LABELS = [
        0 => 'Minggu',
        1 => 'Senin',
        2 => 'Selasa',
        3 => 'Rabu',
        4 => 'Kamis',
        5 => 'Jumat',
        6 => 'Sabtu',
    ];

    public function __construct(
        private readonly ServiceFulfillmentNotificationService $notificationService,
    ) {}

    /**
     * @return array{min_notice_hours: int, max_days_ahead: int, max_reschedules: int, reschedule_cutoff_hours: int, default_meeting_url: string}
     */
    public function getSettings(): array
    {
        return [
            'min_notice_hours' => max(0, (int) SiteSetting::get('booking_min_notice_hours', 12)),
            'max_days_ahead' => max(1, min(90, (int) SiteSetting::get('booking_max_days_ahead', 14))),
            'max_reschedules' => max(0, (int) SiteSetting::get('booking_max_reschedules', 2)),
            'reschedule_cutoff_hours' => max(0, (int) SiteSetting::get('booking_reschedule_cutoff_hours', 6)),
            'default_meeting_url' => trim((string) (SiteSetting::get('booking_default_meeting_url', '') ?: '')),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateSettings(array $data): void
    {
        if (array_key_exists('min_notice_hours', $data)) {
            SiteSetting::set('booking_min_notice_hours', (int) $data['min_notice_hours'], 'booking');
        }
        if (array_key_exists('max_days_ahead', $data)) {
            SiteSetting::set('booking_max_days_ahead', (int) $data['max_days_ahead'], 'booking');
        }
        if (array_key_exists('max_reschedules', $data)) {
            SiteSetting::set('booking_max_reschedules', (int) $data['max_reschedules'], 'booking');
        }
        if (array_key_exists('reschedule_cutoff_hours', $data)) {
            SiteSetting::set('booking_reschedule_cutoff_hours', (int) $data['reschedule_cutoff_hours'], 'booking');
        }
        if (array_key_exists('default_meeting_url', $data)) {
            SiteSetting::set('booking_default_meeting_url', trim((string) ($data['default_meeting_url'] ?? '')), 'booking');
        }
    }

    /**
     * Return weekly availability rules keyed by day_of_week (0..6).
     * Automatically falls back to Mon-Sat 09:00-17:00 WIB (45m duration, 15m buffer) when DB has no custom rows yet.
     *
     * @return Collection<int, array{day_of_week: int, day_label: string, start_time: string, end_time: string, slot_duration_minutes: int, buffer_minutes: int, max_concurrent_bookings: int, is_active: bool}>
     */
    public function getRules(): Collection
    {
        $existing = BookingAvailabilityRule::query()->get()->keyBy('day_of_week');

        return collect(range(0, 6))->map(function (int $day) use ($existing): array {
            $rule = $existing->get($day);

            if ($rule instanceof BookingAvailabilityRule) {
                return [
                    'day_of_week' => $day,
                    'day_label' => self::DAY_LABELS[$day],
                    'start_time' => substr($rule->start_time, 0, 5),
                    'end_time' => substr($rule->end_time, 0, 5),
                    'slot_duration_minutes' => $rule->slot_duration_minutes,
                    'buffer_minutes' => $rule->buffer_minutes,
                    'max_concurrent_bookings' => $rule->max_concurrent_bookings,
                    'is_active' => $rule->is_active,
                ];
            }

            return [
                'day_of_week' => $day,
                'day_label' => self::DAY_LABELS[$day],
                'start_time' => '09:00',
                'end_time' => '17:00',
                'slot_duration_minutes' => 45,
                'buffer_minutes' => 15,
                'max_concurrent_bookings' => 1,
                'is_active' => $day !== 0, // Mon-Sat active by default, Sunday off.
            ];
        })->values();
    }

    /**
     * Return available dates (YYYY-MM-DD in WIB) that have at least one open slot.
     *
     * @return array<int, string>
     */
    public function availableDates(): array
    {
        $settings = $this->getSettings();
        $todayWib = CarbonImmutable::now(self::TIMEZONE)->startOfDay();
        $dates = [];

        for ($offset = 0; $offset <= $settings['max_days_ahead']; $offset++) {
            $date = $todayWib->addDays($offset);
            if ($this->availableSlotsForDate($date->toDateString()) !== []) {
                $dates[] = $date->toDateString();
            }
        }

        return $dates;
    }

    /**
     * Generate available booking slots for a given WIB date (YYYY-MM-DD).
     * Never exposes customer info — only slot timestamps and labels.
     *
     * @return array<int, array{starts_at: string, ends_at: string, label: string, duration_minutes: int}>
     */
    public function availableSlotsForDate(string $dateWib, ?int $ignoreOrderItemId = null): array
    {
        $settings = $this->getSettings();
        $date = CarbonImmutable::createFromFormat('Y-m-d', $dateWib, self::TIMEZONE);
        if (! $date) {
            return [];
        }

        $date = $date->startOfDay();
        $maxDate = CarbonImmutable::now(self::TIMEZONE)->startOfDay()->addDays($settings['max_days_ahead']);
        if ($date->gt($maxDate)) {
            return [];
        }

        $rule = $this->getRules()->firstWhere('day_of_week', $date->dayOfWeek);
        if (! $rule || ! $rule['is_active']) {
            return [];
        }

        $windowStart = CarbonImmutable::parse($date->toDateString().' '.$rule['start_time'], self::TIMEZONE);
        $windowEnd = CarbonImmutable::parse($date->toDateString().' '.$rule['end_time'], self::TIMEZONE);
        if ($windowEnd->lte($windowStart)) {
            return [];
        }

        $duration = max(15, (int) $rule['slot_duration_minutes']);
        $step = $duration + max(0, (int) $rule['buffer_minutes']);
        $maxConcurrent = max(1, (int) $rule['max_concurrent_bookings']);
        $earliestUtc = CarbonImmutable::now('UTC')->addHours($settings['min_notice_hours']);

        $dayStartUtc = $windowStart->utc();
        $dayEndUtc = $windowEnd->utc();

        $blackouts = BookingBlackout::query()
            ->where('ends_at', '>', $dayStartUtc)
            ->where('starts_at', '<', $dayEndUtc)
            ->get(['starts_at', 'ends_at']);

        $existingBookings = ServiceBooking::query()
            ->active()
            ->where('ends_at', '>', $dayStartUtc)
            ->where('starts_at', '<', $dayEndUtc)
            ->when($ignoreOrderItemId !== null, fn ($q) => $q->where('order_item_id', '!=', $ignoreOrderItemId))
            ->get(['starts_at', 'ends_at']);

        $slots = [];
        $cursor = $windowStart;

        while ($cursor->addMinutes($duration)->lte($windowEnd)) {
            $slotEndWib = $cursor->addMinutes($duration);
            $slotStartUtc = $cursor->utc();
            $slotEndUtc = $slotEndWib->utc();

            if ($slotStartUtc->gte($earliestUtc)) {
                $isBlackout = $blackouts->contains(function (BookingBlackout $b) use ($slotStartUtc, $slotEndUtc): bool {
                    return $b->starts_at->lt($slotEndUtc) && $b->ends_at->gt($slotStartUtc);
                });

                if (! $isBlackout) {
                    $overlappingCount = $existingBookings->filter(function (ServiceBooking $b) use ($slotStartUtc, $slotEndUtc): bool {
                        return $b->starts_at->lt($slotEndUtc) && $b->ends_at->gt($slotStartUtc);
                    })->count();

                    if ($overlappingCount < $maxConcurrent) {
                        $slots[] = [
                            'starts_at' => $slotStartUtc->toIso8601String(),
                            'ends_at' => $slotEndUtc->toIso8601String(),
                            'label' => $cursor->format('H:i').' – '.$slotEndWib->format('H:i').' WIB',
                            'duration_minutes' => $duration,
                        ];
                    }
                }
            }

            $cursor = $cursor->addMinutes($step);
        }

        return $slots;
    }

    /**
     * Atomically reserve or reschedule a slot for an order item, preventing double-booking.
     */
    public function reserveSlot(
        OrderItem $orderItem,
        string $startsAtIso,
        ?string $customerNote = null,
        ?int $userId = null,
        bool $isAdminAction = false,
    ): ServiceBooking {
        $settings = $this->getSettings();
        $startsAtUtc = CarbonImmutable::parse($startsAtIso)->utc();
        $dateWib = $startsAtUtc->setTimezone(self::TIMEZONE)->toDateString();

        [$booking, $freshItem, $durationMinutes, $isReschedule, $previousStartsAtIso] = DB::transaction(function () use (
            $orderItem,
            $startsAtUtc,
            $dateWib,
            $customerNote,
            $userId,
            $isAdminAction,
            $settings
        ): array {
            /** @var OrderItem $lockedItem */
            $lockedItem = OrderItem::query()->whereKey($orderItem->id)->lockForUpdate()->firstOrFail();

            $activeBooking = ServiceBooking::query()
                ->active()
                ->where('order_item_id', $lockedItem->id)
                ->lockForUpdate()
                ->first();

            $nextRescheduleCount = 0;
            $nextSequence = 0;
            $isReschedule = false;
            $previousStartsAtIso = null;

            if ($activeBooking) {
                $isReschedule = true;
                $previousStartsAtIso = $activeBooking->starts_at->utc()->toIso8601String();
                $nextSequence = $activeBooking->reschedule_sequence + 1;

                if (! $isAdminAction) {
                    if ($activeBooking->reschedule_count >= $settings['max_reschedules']) {
                        throw ValidationException::withMessages([
                            'starts_at' => "Batas ubah jadwal mandiri ({$settings['max_reschedules']}x) telah tercapai. Hubungi tim dukungan untuk bantuan.",
                        ]);
                    }

                    $cutoff = CarbonImmutable::now('UTC')->addHours($settings['reschedule_cutoff_hours']);
                    if ($activeBooking->starts_at->lt($cutoff)) {
                        throw ValidationException::withMessages([
                            'starts_at' => "Perubahan jadwal mandiri hanya dapat dilakukan paling lambat {$settings['reschedule_cutoff_hours']} jam sebelum sesi dimulai.",
                        ]);
                    }
                }

                $nextRescheduleCount = $isAdminAction
                    ? $activeBooking->reschedule_count
                    : $activeBooking->reschedule_count + 1;
            }

            $slots = $this->availableSlotsForDate($dateWib, $lockedItem->id);
            $matchedSlot = collect($slots)->first(
                fn (array $s): bool => CarbonImmutable::parse($s['starts_at'])->utc()->equalTo($startsAtUtc)
            );

            if (! $matchedSlot) {
                throw ValidationException::withMessages([
                    'starts_at' => 'Jadwal yang dipilih sudah tidak tersedia. Silakan pilih jadwal lain.',
                ]);
            }

            $duration = (int) $matchedSlot['duration_minutes'];
            $endsAtUtc = $startsAtUtc->addMinutes($duration);

            if ($activeBooking) {
                $activeBooking->update(['status' => ServiceBooking::STATUS_RESCHEDULED]);
                $this->dispatchGcalSync($activeBooking->id, 'delete');
            }

            $booking = ServiceBooking::query()->create([
                'order_item_id' => $lockedItem->id,
                'user_id' => $userId ?? $lockedItem->order?->user_id,
                'starts_at' => $startsAtUtc,
                'ends_at' => $endsAtUtc,
                'timezone' => self::TIMEZONE,
                'status' => ServiceBooking::STATUS_CONFIRMED,
                'reschedule_sequence' => $nextSequence,
                'reschedule_count' => $nextRescheduleCount,
                'customer_note' => $customerNote !== null && trim($customerNote) !== '' ? trim($customerNote) : null,
            ]);

            $meetingUrl = $lockedItem->fulfillment_meeting_url ?: ($settings['default_meeting_url'] !== '' ? $settings['default_meeting_url'] : null);

            $lockedItem->update([
                'fulfillment_status' => 'scheduled',
                'fulfillment_scheduled_at' => $startsAtUtc,
                'fulfillment_meeting_url' => $meetingUrl,
                'fulfillment_reminded_24h_at' => null,
                'fulfillment_reminded_1h_at' => null,
            ]);

            return [$booking, $lockedItem->fresh() ?? $lockedItem, $duration, $isReschedule, $previousStartsAtIso];
        });

        $this->notificationService->notify(
            item: $freshItem,
            notificationType: 'updated',
            calendarSequence: $booking->reschedule_sequence,
            durationMinutes: $durationMinutes,
            calendarMethod: 'REQUEST',
        );

        if (! $isAdminAction) {
            $this->notifyAdminOfBooking($booking, $freshItem, $isReschedule, $previousStartsAtIso);
        }

        $this->dispatchGcalSync($booking->id, 'upsert');

        return $booking;
    }

    /**
     * Keep service_bookings synchronized whenever an admin updates fulfillment status/schedule directly from Order Detail.
     * Admin overrides are allowed outside normal business hours, while still locking the slot against double-booking.
     *
     * @return array{sequence: int, duration_minutes: int, calendar_method: string|null, cancelled_previous: bool, previous_scheduled_at: CarbonImmutable|null}
     */
    public function syncFromAdminUpdate(
        OrderItem $lockedItem,
        string $newStatus,
        ?CarbonImmutable $newScheduledAtUtc,
    ): array {
        $activeBooking = ServiceBooking::query()
            ->active()
            ->where('order_item_id', $lockedItem->id)
            ->lockForUpdate()
            ->first();

        $previousScheduledAt = $activeBooking
            ? CarbonImmutable::instance($activeBooking->starts_at)->utc()
            : ($lockedItem->fulfillment_scheduled_at ? CarbonImmutable::instance($lockedItem->fulfillment_scheduled_at)->utc() : null);

        if ($newStatus === 'completed') {
            if ($activeBooking) {
                $duration = max(15, (int) $activeBooking->starts_at->diffInMinutes($activeBooking->ends_at));
                $sequence = $activeBooking->reschedule_sequence;
                $activeBooking->update(['status' => ServiceBooking::STATUS_COMPLETED]);

                return [
                    'sequence' => $sequence,
                    'duration_minutes' => $duration,
                    'calendar_method' => null,
                    'cancelled_previous' => false,
                    'previous_scheduled_at' => $previousScheduledAt,
                ];
            }

            return [
                'sequence' => 0,
                'duration_minutes' => 45,
                'calendar_method' => null,
                'cancelled_previous' => false,
                'previous_scheduled_at' => $previousScheduledAt,
            ];
        }

        if ($newStatus === 'scheduled' && $newScheduledAtUtc !== null) {
            $dayOfWeek = $newScheduledAtUtc->setTimezone(self::TIMEZONE)->dayOfWeek;
            $rule = $this->getRules()->firstWhere('day_of_week', $dayOfWeek);
            $defaultDuration = max(15, (int) ($rule['slot_duration_minutes'] ?? 45));

            if ($activeBooking) {
                $duration = max(15, (int) $activeBooking->starts_at->diffInMinutes($activeBooking->ends_at));
                $sameTime = CarbonImmutable::instance($activeBooking->starts_at)->utc()->equalTo($newScheduledAtUtc);

                if ($sameTime) {
                    return [
                        'sequence' => $activeBooking->reschedule_sequence,
                        'duration_minutes' => $duration,
                        'calendar_method' => 'REQUEST',
                        'cancelled_previous' => false,
                        'previous_scheduled_at' => $previousScheduledAt,
                    ];
                }

                $nextSequence = $activeBooking->reschedule_sequence + 1;
                $keptRescheduleCount = $activeBooking->reschedule_count;
                $keptNote = $activeBooking->customer_note;
                $keptUserId = $activeBooking->user_id;

                $activeBooking->update(['status' => ServiceBooking::STATUS_RESCHEDULED]);
                $this->dispatchGcalSync($activeBooking->id, 'delete');

                $createdBooking = ServiceBooking::query()->create([
                    'order_item_id' => $lockedItem->id,
                    'user_id' => $keptUserId ?? $lockedItem->order?->user_id,
                    'starts_at' => $newScheduledAtUtc,
                    'ends_at' => $newScheduledAtUtc->addMinutes($duration),
                    'timezone' => self::TIMEZONE,
                    'status' => ServiceBooking::STATUS_CONFIRMED,
                    'reschedule_sequence' => $nextSequence,
                    'reschedule_count' => $keptRescheduleCount,
                    'customer_note' => $keptNote,
                ]);
                $this->dispatchGcalSync($createdBooking->id, 'upsert');

                return [
                    'sequence' => $nextSequence,
                    'duration_minutes' => $duration,
                    'calendar_method' => 'REQUEST',
                    'cancelled_previous' => false,
                    'previous_scheduled_at' => $previousScheduledAt,
                ];
            }

            $createdBooking = ServiceBooking::query()->create([
                'order_item_id' => $lockedItem->id,
                'user_id' => $lockedItem->order?->user_id,
                'starts_at' => $newScheduledAtUtc,
                'ends_at' => $newScheduledAtUtc->addMinutes($defaultDuration),
                'timezone' => self::TIMEZONE,
                'status' => ServiceBooking::STATUS_CONFIRMED,
                'reschedule_sequence' => 0,
                'reschedule_count' => 0,
            ]);
            $this->dispatchGcalSync($createdBooking->id, 'upsert');

            return [
                'sequence' => 0,
                'duration_minutes' => $defaultDuration,
                'calendar_method' => 'REQUEST',
                'cancelled_previous' => false,
                'previous_scheduled_at' => $previousScheduledAt,
            ];
        }

        // awaiting_schedule or cleared scheduled_at: free the slot by cancelling any active booking.
        if ($activeBooking) {
            $duration = max(15, (int) $activeBooking->starts_at->diffInMinutes($activeBooking->ends_at));
            $nextSequence = $activeBooking->reschedule_sequence + 1;

            $activeBooking->update([
                'status' => ServiceBooking::STATUS_CANCELLED,
                'cancelled_by' => 'admin',
            ]);
            $this->dispatchGcalSync($activeBooking->id, 'delete');

            return [
                'sequence' => $nextSequence,
                'duration_minutes' => $duration,
                'calendar_method' => 'CANCEL',
                'cancelled_previous' => true,
                'previous_scheduled_at' => $previousScheduledAt,
            ];
        }

        return [
            'sequence' => 0,
            'duration_minutes' => 45,
            'calendar_method' => null,
            'cancelled_previous' => false,
            'previous_scheduled_at' => $previousScheduledAt,
        ];
    }

    /**
     * Send email (and optional Fonnte WhatsApp) alert to admin/support when a buyer books or reschedules.
     */
    private function notifyAdminOfBooking(
        ServiceBooking $booking,
        OrderItem $item,
        bool $isReschedule,
        ?string $previousStartsAtIso,
    ): void {
        $supportEmail = trim((string) (SiteSetting::get('support_email', '') ?: ''));
        if ($supportEmail !== '' && filter_var($supportEmail, FILTER_VALIDATE_EMAIL)) {
            try {
                Mail::to($supportEmail)->queue(new AdminServiceBookingAlertMail(
                    orderItem: $item,
                    booking: $booking,
                    isReschedule: $isReschedule,
                    previousStartsAtIso: $previousStartsAtIso,
                ));
            } catch (\Throwable $e) {
                Log::warning('Gagal menjadwalkan email alert booking ke admin.', [
                    'booking_id' => $booking->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $adminPhone = trim((string) (SiteSetting::get('contact_phone', '') ?: ''));
        if ($adminPhone !== '' && app(WhatsAppService::class)->isEnabled()) {
            try {
                SendWhatsAppAdminBookingAlert::dispatch(
                    $item->id,
                    $booking->id,
                    $isReschedule,
                    $previousStartsAtIso,
                );
            } catch (\Throwable $e) {
                Log::warning('Gagal menjadwalkan WhatsApp alert booking ke admin.', [
                    'booking_id' => $booking->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    private function dispatchGcalSync(int $bookingId, string $action): void
    {
        if (! app(GoogleCalendarService::class)->isActive()) {
            return;
        }

        try {
            SyncBookingToGoogleCalendarJob::dispatch($bookingId, $action);
        } catch (\Throwable $e) {
            Log::warning('Gagal menjadwalkan sinkronisasi Google Calendar.', [
                'booking_id' => $bookingId,
                'action' => $action,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Cancel active bookings for a refunded order so reserved slots open back up.
     */
    public function cancelForRefundedOrder(Order $order): void
    {
        $itemIds = $order->items()->pluck('id')->all();
        if ($itemIds === []) {
            return;
        }

        $activeBookings = ServiceBooking::query()
            ->active()
            ->whereIn('order_item_id', $itemIds)
            ->get();

        foreach ($activeBookings as $booking) {
            $booking->update([
                'status' => ServiceBooking::STATUS_CANCELLED,
                'cancelled_by' => 'system',
            ]);
            $this->dispatchGcalSync($booking->id, 'delete');

            $item = $booking->orderItem;
            if ($item) {
                $this->notificationService->notify(
                    item: $item,
                    notificationType: 'cancelled',
                    calendarSequence: $booking->reschedule_sequence + 1,
                    durationMinutes: max(15, (int) $booking->starts_at->diffInMinutes($booking->ends_at)),
                    calendarMethod: 'CANCEL',
                );
            }
        }
    }

    /**
     * Format current booking info and reschedule eligibility for frontend portals.
     *
     * @return array<string, mixed>|null
     */
    public function formatForOrderItem(?OrderItem $item, ?string $icsUrl = null): ?array
    {
        if (! $item) {
            return null;
        }

        $settings = $this->getSettings();
        $activeBooking = ServiceBooking::query()
            ->active()
            ->where('order_item_id', $item->id)
            ->latest('id')
            ->first();

        $canReschedule = false;
        if ($activeBooking) {
            $cutoff = CarbonImmutable::now('UTC')->addHours($settings['reschedule_cutoff_hours']);
            $canReschedule = $activeBooking->reschedule_count < $settings['max_reschedules']
                && $activeBooking->starts_at->gte($cutoff);
        }

        return [
            'active_booking' => $activeBooking ? [
                'id' => $activeBooking->id,
                'starts_at' => $activeBooking->starts_at->toIso8601String(),
                'ends_at' => $activeBooking->ends_at->toIso8601String(),
                'duration_minutes' => max(15, (int) $activeBooking->starts_at->diffInMinutes($activeBooking->ends_at)),
                'status' => $activeBooking->status,
                'reschedule_count' => $activeBooking->reschedule_count,
                'max_reschedules' => $settings['max_reschedules'],
                'can_reschedule' => $canReschedule,
                'customer_note' => $activeBooking->customer_note,
            ] : null,
            'ics_url' => ($item->fulfillment_scheduled_at && $icsUrl) ? $icsUrl : null,
            'settings' => [
                'min_notice_hours' => $settings['min_notice_hours'],
                'max_days_ahead' => $settings['max_days_ahead'],
                'max_reschedules' => $settings['max_reschedules'],
                'reschedule_cutoff_hours' => $settings['reschedule_cutoff_hours'],
            ],
        ];
    }
}
