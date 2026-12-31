<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BookingAvailabilityRule;
use App\Models\BookingBlackout;
use App\Models\OrderItem;
use App\Models\ServiceBooking;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\AdminAuditService;
use App\Services\BookingSlotService;
use App\Services\GoogleCalendarService;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingSlotService $bookingService,
    ) {}

    public function index(Request $request): Response
    {
        $statusFilter = trim((string) $request->query('status', ''));
        $assignedFilter = trim((string) $request->query('assigned_to', ''));
        $view = $request->query('view') === 'week' ? 'week' : 'list';
        $weekParam = trim((string) $request->query('week', ''));

        $anchorWib = $weekParam !== ''
            ? (CarbonImmutable::createFromFormat('Y-m-d', $weekParam, BookingSlotService::TIMEZONE) ?: CarbonImmutable::now(BookingSlotService::TIMEZONE))
            : CarbonImmutable::now(BookingSlotService::TIMEZONE);
        $weekStartWib = $anchorWib->startOfWeek();
        $weekEndWib = $weekStartWib->endOfWeek();
        $weekStartUtc = $weekStartWib->utc();
        $weekEndUtc = $weekEndWib->utc();

        $applyAssignedFilter = function ($query) use ($assignedFilter, $request): void {
            if ($assignedFilter === 'me' && $request->user()) {
                $query->where('fulfillment_assigned_to', $request->user()->id);
            } elseif ($assignedFilter === 'unassigned') {
                $query->whereNull('fulfillment_assigned_to');
            } elseif (ctype_digit($assignedFilter)) {
                $query->where('fulfillment_assigned_to', (int) $assignedFilter);
            }
        };

        $itemsQuery = OrderItem::query()
            ->with([
                'order:id,order_number,customer_name,customer_email,customer_phone,status,paid_at',
                'product:id,title',
                'productVariation:id,name',
                'assignedStaff:id,name',
                'activeBooking',
            ])
            ->whereNotNull('fulfillment_status')
            ->whereHas('order', fn ($q) => $q->whereIn('status', ['paid', 'refunded']));

        if (in_array($statusFilter, ['awaiting_schedule', 'scheduled', 'completed'], true)) {
            $itemsQuery->where('fulfillment_status', $statusFilter);
        }

        $applyAssignedFilter($itemsQuery);

        $items = $itemsQuery
            ->orderByRaw("CASE WHEN fulfillment_status = 'scheduled' THEN 0 WHEN fulfillment_status = 'awaiting_schedule' THEN 1 ELSE 2 END")
            ->orderBy('fulfillment_scheduled_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $weekItemsQuery = OrderItem::query()
            ->with([
                'order:id,order_number,customer_name,customer_email,customer_phone,status',
                'product:id,title',
                'productVariation:id,name',
                'assignedStaff:id,name',
                'activeBooking',
            ])
            ->whereIn('fulfillment_status', ['scheduled', 'completed'])
            ->whereBetween('fulfillment_scheduled_at', [$weekStartUtc, $weekEndUtc])
            ->whereHas('order', fn ($q) => $q->where('status', 'paid'));

        $applyAssignedFilter($weekItemsQuery);
        $weekItems = $weekItemsQuery->orderBy('fulfillment_scheduled_at')->get();

        $weekBlackouts = BookingBlackout::query()
            ->where('ends_at', '>', $weekStartUtc)
            ->where('starts_at', '<', $weekEndUtc)
            ->orderBy('starts_at')
            ->get();

        $weekDays = [];
        for ($i = 0; $i < 7; $i++) {
            $dayWib = $weekStartWib->addDays($i);
            $dayStartUtc = $dayWib->startOfDay()->utc();
            $dayEndUtc = $dayWib->endOfDay()->utc();

            $daySessions = $weekItems->filter(function (OrderItem $item) use ($dayStartUtc, $dayEndUtc): bool {
                return $item->fulfillment_scheduled_at !== null
                    && $item->fulfillment_scheduled_at->gte($dayStartUtc)
                    && $item->fulfillment_scheduled_at->lte($dayEndUtc);
            })->values();

            $dayBlackouts = $weekBlackouts->filter(function (BookingBlackout $b) use ($dayStartUtc, $dayEndUtc): bool {
                return $b->starts_at->lte($dayEndUtc) && $b->ends_at->gte($dayStartUtc);
            })->values();

            $weekDays[] = [
                'date' => $dayWib->toDateString(),
                'day_label' => BookingSlotService::DAY_LABELS[$dayWib->dayOfWeek],
                'display_date' => $dayWib->translatedFormat('d M'),
                'is_today' => $dayWib->isSameDay(CarbonImmutable::now(BookingSlotService::TIMEZONE)),
                'sessions' => $daySessions,
                'blackouts' => $dayBlackouts,
            ];
        }

        $nowWeekStart = CarbonImmutable::now(BookingSlotService::TIMEZONE)->startOfWeek()->utc();
        $nowWeekEnd = CarbonImmutable::now(BookingSlotService::TIMEZONE)->endOfWeek()->utc();

        $stats = [
            'awaiting_schedule' => OrderItem::query()
                ->where('fulfillment_status', 'awaiting_schedule')
                ->whereHas('order', fn ($q) => $q->where('status', 'paid'))
                ->count(),
            'scheduled_this_week' => OrderItem::query()
                ->where('fulfillment_status', 'scheduled')
                ->whereBetween('fulfillment_scheduled_at', [$nowWeekStart, $nowWeekEnd])
                ->whereHas('order', fn ($q) => $q->where('status', 'paid'))
                ->count(),
            'completed' => OrderItem::query()
                ->where('fulfillment_status', 'completed')
                ->whereHas('order', fn ($q) => $q->where('status', 'paid'))
                ->count(),
        ];

        $blackouts = BookingBlackout::query()
            ->orderByDesc('starts_at')
            ->limit(50)
            ->get();

        $recentCancelled = ServiceBooking::query()
            ->with(['orderItem.order:id,order_number,customer_name', 'orderItem.product:id,title'])
            ->where('status', ServiceBooking::STATUS_CANCELLED)
            ->latest('updated_at')
            ->limit(15)
            ->get();

        $assignableStaff = User::query()
            ->whereIn('role', ['admin', 'order_support'])
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Admin/Bookings/Index', [
            'items' => $items,
            'weekDays' => $weekDays,
            'weekMeta' => [
                'current' => $weekStartWib->toDateString(),
                'prev' => $weekStartWib->subWeek()->toDateString(),
                'next' => $weekStartWib->addWeek()->toDateString(),
                'label' => $weekStartWib->translatedFormat('d M').' – '.$weekEndWib->translatedFormat('d M Y'),
            ],
            'stats' => $stats,
            'rules' => $this->bookingService->getRules(),
            'settings' => $this->bookingService->getSettings(),
            'blackouts' => $blackouts,
            'recentCancelled' => $recentCancelled,
            'assignableStaff' => $assignableStaff,
            'googleCalendar' => app(GoogleCalendarService::class)->getConfig(),
            'filters' => [
                'status' => $statusFilter,
                'assigned_to' => $assignedFilter,
                'view' => $view,
                'week' => $weekStartWib->toDateString(),
            ],
        ]);
    }

    public function saveRules(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'rules' => ['required', 'array', 'size:7'],
            'rules.*.day_of_week' => ['required', 'integer', 'between:0,6'],
            'rules.*.start_time' => ['required', 'date_format:H:i'],
            'rules.*.end_time' => ['required', 'date_format:H:i'],
            'rules.*.slot_duration_minutes' => ['required', 'integer', 'between:15,240'],
            'rules.*.buffer_minutes' => ['required', 'integer', 'between:0,120'],
            'rules.*.max_concurrent_bookings' => ['required', 'integer', 'between:1,10'],
            'rules.*.is_active' => ['required', 'boolean'],
        ]);

        foreach ($validated['rules'] as $rule) {
            if ($rule['is_active'] && $rule['end_time'] <= $rule['start_time']) {
                return back()->withErrors([
                    'rules' => 'Jam selesai harus lebih besar dari jam mulai untuk setiap hari yang aktif.',
                ]);
            }

            BookingAvailabilityRule::query()->updateOrCreate(
                ['day_of_week' => (int) $rule['day_of_week']],
                [
                    'start_time' => $rule['start_time'].':00',
                    'end_time' => $rule['end_time'].':00',
                    'slot_duration_minutes' => (int) $rule['slot_duration_minutes'],
                    'buffer_minutes' => (int) $rule['buffer_minutes'],
                    'max_concurrent_bookings' => (int) $rule['max_concurrent_bookings'],
                    'is_active' => (bool) $rule['is_active'],
                ]
            );
        }

        $auditService->recordAudit(
            'booking.rules_update',
            null,
            'Memperbarui aturan jam kerja & slot kalender booking layanan.',
            []
        );

        return back()->with('success', 'Aturan jam kerja & slot booking berhasil disimpan.');
    }

    public function updateSettings(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'min_notice_hours' => ['required', 'integer', 'between:0,168'],
            'max_days_ahead' => ['required', 'integer', 'between:1,90'],
            'max_reschedules' => ['required', 'integer', 'between:0,10'],
            'reschedule_cutoff_hours' => ['required', 'integer', 'between:0,72'],
            'default_meeting_url' => ['nullable', 'url:http,https', 'max:2048'],
        ]);

        $this->bookingService->updateSettings($validated);

        $auditService->recordAudit(
            'booking.settings_update',
            null,
            'Memperbarui pengaturan lead time dan reschedule booking layanan.',
            $validated
        );

        return back()->with('success', 'Pengaturan booking berhasil disimpan.');
    }

    public function storeBlackout(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $blackout = BookingBlackout::query()->create([
            'starts_at' => CarbonImmutable::parse((string) $validated['starts_at'])->utc(),
            'ends_at' => CarbonImmutable::parse((string) $validated['ends_at'])->utc(),
            'reason' => isset($validated['reason']) && trim((string) $validated['reason']) !== ''
                ? trim((string) $validated['reason'])
                : null,
            'created_by' => $request->user()?->id,
        ]);

        $auditService->recordAudit(
            'booking.blackout_create',
            $blackout,
            'Menambahkan blokir tanggal/jam booking layanan.',
            ['reason' => $blackout->reason]
        );

        return back()->with('success', 'Blokir jadwal berhasil ditambahkan.');
    }

    public function destroyBlackout(BookingBlackout $blackout, AdminAuditService $auditService): RedirectResponse
    {
        $reason = $blackout->reason;
        $blackout->delete();

        $auditService->recordAudit(
            'booking.blackout_delete',
            null,
            'Menghapus blokir tanggal/jam booking layanan.',
            ['reason' => $reason]
        );

        return back()->with('success', 'Blokir jadwal berhasil dihapus.');
    }

    public function gcalConnect(Request $request, GoogleCalendarService $calendarService): RedirectResponse|SymfonyResponse
    {
        if (! $calendarService->getConfig()['oauth_configured']) {
            return back()->with('error', 'GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET belum dikonfigurasi di file .env.');
        }

        $state = Str::random(40);
        $request->session()->put('gcal_oauth_state', $state);
        $url = $calendarService->buildAuthorizationUrl(route('admin.bookings.gcal.callback'), $state);

        return Inertia::location($url);
    }

    public function gcalCallback(Request $request, GoogleCalendarService $calendarService): RedirectResponse
    {
        $expectedState = (string) $request->session()->pull('gcal_oauth_state', '');
        $providedState = (string) $request->query('state', '');
        $code = (string) $request->query('code', '');

        if ($expectedState === '' || $providedState === '' || ! hash_equals($expectedState, $providedState) || $code === '') {
            return redirect()->route('admin.bookings.index')
                ->with('error', 'Otorisasi Google Calendar gagal atau sesi kedaluwarsa.');
        }

        $connected = $calendarService->exchangeCode($code, route('admin.bookings.gcal.callback'));

        return redirect()->route('admin.bookings.index')
            ->with($connected ? 'success' : 'error', $connected
                ? 'Google Calendar berhasil dihubungkan.'
                : 'Gagal menukar kode otorisasi Google Calendar.');
    }

    public function gcalUpdateSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'calendar_id' => ['required', 'string', 'max:255'],
            'auto_create_meet' => ['required', 'boolean'],
        ]);

        SiteSetting::set('gcal_sync_enabled', $validated['enabled'] ? '1' : '0', 'booking');
        SiteSetting::set('gcal_calendar_id', trim((string) $validated['calendar_id']) ?: 'primary', 'booking');
        SiteSetting::set('gcal_auto_create_meet', $validated['auto_create_meet'] ? '1' : '0', 'booking');

        return back()->with('success', 'Pengaturan Google Calendar berhasil disimpan.');
    }

    public function gcalSyncNow(GoogleCalendarService $calendarService): RedirectResponse
    {
        if (! $calendarService->isActive()) {
            return back()->with('error', 'Google Calendar belum terhubung atau sedang nonaktif.');
        }

        $result = $calendarService->pullBusySlots();

        return back()->with('success', "Sinkronisasi selesai: {$result['synced']} slot sibuk disinkronkan, {$result['deleted']} dihapus.");
    }

    public function gcalDisconnect(GoogleCalendarService $calendarService): RedirectResponse
    {
        $calendarService->disconnect();

        return back()->with('success', 'Koneksi Google Calendar berhasil diputuskan.');
    }
}
