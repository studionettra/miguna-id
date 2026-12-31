<?php

namespace App\Http\Controllers;

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariationDeliverable;
use App\Models\ServiceBooking;
use App\Services\BookingSlotService;
use App\Services\CalendarInviteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ServiceBookingController extends Controller
{
    public function __construct(
        private readonly BookingSlotService $bookingService,
        private readonly CalendarInviteService $calendarService,
    ) {}

    public function slotsForMember(Request $request, int|string $id): JsonResponse
    {
        $item = $this->resolveMemberOrderItem($request, $id);
        $this->ensureInternalCalendarEnabled($item);

        $date = trim((string) $request->query('date', ''));
        if ($date !== '') {
            return response()->json([
                'date' => $date,
                'slots' => $this->bookingService->availableSlotsForDate($date, $item->id),
            ]);
        }

        $dates = $this->bookingService->availableDates();
        $firstDate = $dates[0] ?? null;

        return response()->json([
            'dates' => $dates,
            'selected_date' => $firstDate,
            'slots' => $firstDate !== null ? $this->bookingService->availableSlotsForDate($firstDate, $item->id) : [],
            'settings' => $this->bookingService->getSettings(),
        ]);
    }

    public function storeForMember(Request $request, int|string $id): RedirectResponse
    {
        $item = $this->resolveMemberOrderItem($request, $id);
        $this->ensureInternalCalendarEnabled($item);

        $validated = $request->validate([
            'starts_at' => ['required', 'date'],
            'customer_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->bookingService->reserveSlot(
            orderItem: $item,
            startsAtIso: (string) $validated['starts_at'],
            customerNote: $validated['customer_note'] ?? null,
            userId: (int) $request->user()->id,
        );

        return back()->with('success', 'Jadwal sesi pendampingan Anda berhasil dikonfirmasi. Detail dan lampiran kalender (.ics) telah dikirim ke email Anda.');
    }

    public function icsForMember(Request $request, int|string $id): Response
    {
        $item = $this->resolveMemberOrderItem($request, $id);

        return $this->buildIcsResponse($item);
    }

    public function slotsForGuest(Request $request, Order $order, OrderItem $item): JsonResponse
    {
        $this->authorizeGuestOrderItem($request, $order, $item);
        $this->ensureInternalCalendarEnabled($item);

        $date = trim((string) $request->query('date', ''));
        if ($date !== '') {
            return response()->json([
                'date' => $date,
                'slots' => $this->bookingService->availableSlotsForDate($date, $item->id),
            ]);
        }

        $dates = $this->bookingService->availableDates();
        $firstDate = $dates[0] ?? null;

        return response()->json([
            'dates' => $dates,
            'selected_date' => $firstDate,
            'slots' => $firstDate !== null ? $this->bookingService->availableSlotsForDate($firstDate, $item->id) : [],
            'settings' => $this->bookingService->getSettings(),
        ]);
    }

    public function storeForGuest(Request $request, Order $order, OrderItem $item): RedirectResponse
    {
        $this->authorizeGuestOrderItem($request, $order, $item);
        $this->ensureInternalCalendarEnabled($item);

        $validated = $request->validate([
            'starts_at' => ['required', 'date'],
            'customer_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->bookingService->reserveSlot(
            orderItem: $item,
            startsAtIso: (string) $validated['starts_at'],
            customerNote: $validated['customer_note'] ?? null,
            userId: $request->user()?->id ? (int) $request->user()->id : null,
        );

        return back()->with('success', 'Jadwal sesi pendampingan Anda berhasil dikonfirmasi. Detail dan lampiran kalender (.ics) telah dikirim ke email Anda.');
    }

    public function icsForGuest(Request $request, Order $order, OrderItem $item): Response
    {
        $this->authorizeGuestOrderItem($request, $order, $item);

        return $this->buildIcsResponse($item);
    }

    private function resolveMemberOrderItem(Request $request, int|string $entitlementId): OrderItem
    {
        $entitlement = Entitlement::query()
            ->with(['productVariation.deliverables'])
            ->where('user_id', $request->user()->id)
            ->where('id', $entitlementId)
            ->active()
            ->firstOrFail();

        abort_unless($entitlement->order_id !== null, 404, 'Pesanan layanan tidak ditemukan.');

        $item = OrderItem::query()
            ->with(['order', 'product', 'productVariation.deliverables'])
            ->where('order_id', $entitlement->order_id)
            ->where('product_variation_id', $entitlement->product_variation_id)
            ->firstOrFail();

        abort_unless($item->order?->status === 'paid', 403, 'Pesanan belum lunas.');

        return $item;
    }

    private function authorizeGuestOrderItem(Request $request, Order $order, OrderItem $item): void
    {
        abort_unless($item->order_id === $order->id, 404, 'Item tidak ditemukan dalam pesanan ini.');

        if ($order->user_id !== null) {
            $isOwner = $request->user() !== null && (int) $request->user()->id === (int) $order->user_id;
            abort_unless($isOwner, 403, 'Akses ditolak. Silakan masuk dengan akun pemilik pesanan.');
        } else {
            $providedToken = $request->query('token') ?? $request->input('token');
            $sessionToken = $request->session()->get("guest_order_access.{$order->id}");

            $hasValidQueryToken = ! empty($order->access_token)
                && is_string($providedToken)
                && $providedToken !== ''
                && hash_equals($order->access_token, $providedToken);
            $hasValidSessionToken = ! empty($order->access_token)
                && is_string($sessionToken)
                && $sessionToken !== ''
                && hash_equals($order->access_token, $sessionToken);
            $hasMatchingGuestSession = ! empty($order->session_id)
                && $request->session()->getId() === $order->session_id;

            abort_unless($hasValidQueryToken || $hasValidSessionToken || $hasMatchingGuestSession, 403, 'Akses ditolak. Token tidak valid.');
        }

        abort_unless($order->status === 'paid', 403, 'Pesanan belum lunas.');

        if ($order->user_id === null && $order->paid_at && $order->paid_at->diffInHours(now()) >= 24) {
            abort(403, 'Tautan akses tamu telah kedaluwarsa (lebih dari 24 jam). Silakan masuk atau daftar menggunakan email pesanan.');
        }

        $item->loadMissing(['order', 'product', 'productVariation.deliverables']);
    }

    private function ensureInternalCalendarEnabled(OrderItem $item): void
    {
        $hasInternalCalendar = $item->productVariation?->deliverables
            ->contains(fn (ProductVariationDeliverable $d): bool => $d->is_active
                && $d->type === ProductVariationDeliverable::TYPE_BOOKING
                && $d->booking_channel === 'internal_calendar') ?? false;

        abort_unless($hasInternalCalendar, 403, 'Fitur kalender booking internal tidak aktif untuk varian ini.');
    }

    private function buildIcsResponse(OrderItem $item): Response
    {
        abort_unless($item->fulfillment_scheduled_at !== null, 404, 'Jadwal sesi belum tersedia.');

        $activeBooking = ServiceBooking::query()
            ->active()
            ->where('order_item_id', $item->id)
            ->latest('id')
            ->first();

        $duration = $activeBooking
            ? max(15, (int) $activeBooking->starts_at->diffInMinutes($activeBooking->ends_at))
            : 45;
        $sequence = $activeBooking ? $activeBooking->reschedule_sequence : 0;

        $ics = $this->calendarService->generateForOrderItem(
            item: $item,
            startsAt: $item->fulfillment_scheduled_at,
            durationMinutes: $duration,
            sequence: $sequence,
            method: 'REQUEST',
        );

        return response($ics, 200, [
            'Content-Type' => 'text/calendar; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$this->calendarService->filename($item).'"',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
