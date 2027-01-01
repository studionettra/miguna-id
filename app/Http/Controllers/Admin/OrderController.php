<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Services\AdminAuditService;
use App\Services\BookingSlotService;
use App\Services\CouponService;
use App\Services\DeliverablePresenter;
use App\Services\Ga4MeasurementProtocolService;
use App\Services\MetaConversionsApiService;
use App\Services\OrderFulfillmentService;
use App\Services\OrderNotificationService;
use App\Services\OrderRefundService;
use App\Services\PaymentGatewayManager;
use App\Services\ServiceFulfillmentNotificationService;
use App\Support\AdminOperationsPresenter;
use App\Support\SessionSecurity;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $orders = $this->buildFilteredQuery($request)
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Orders/Index', [
            'orders' => $orders,
            'filters' => $request->only(['search', 'status', 'start_date', 'end_date', 'date_basis']),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $filename = 'transaksi-miguna-'.now()->format('Y-m-d').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ];

        $query = $this->buildFilteredQuery($request)
            ->with(['user:id,name,email', 'items.product:id,title', 'items.productVariation:id,name']);

        return response()->streamDownload(function () use ($query): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM for proper rendering in Excel
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'No. Pesanan',
                'Tanggal Dibuat',
                'Tanggal Lunas',
                'Tanggal Refund',
                'Nominal Refund',
                'Status',
                'Nama Pelanggan',
                'Email Pelanggan',
                'No. WhatsApp',
                'Metode Pembayaran',
                'Kode Kupon',
                'Subtotal',
                'Diskon',
                'Total',
                'Daftar Produk',
            ]);

            $query->chunk(200, function ($orders) use ($handle): void {
                foreach ($orders as $order) {
                    $productSummary = $order->items->map(function (OrderItem $item): string {
                        $title = $item->product->title ?? 'Produk Digital';
                        $varName = $item->productVariation?->name ? ' ('.$item->productVariation->name.')' : '';
                        $qty = $item->quantity > 1 ? ' x'.$item->quantity : '';

                        return $title.$varName.$qty;
                    })->implode('; ');

                    fputcsv($handle, array_map($this->sanitizeCsvCell(...), [
                        $order->order_number,
                        $order->created_at?->format('Y-m-d H:i:s'),
                        $order->paid_at?->format('Y-m-d H:i:s') ?? '-',
                        $order->refunded_at?->format('Y-m-d H:i:s') ?? '-',
                        $order->refund_amount ?? '-',
                        $order->status,
                        $order->customer_name ?: ($order->user->name ?? 'Tamu'),
                        $order->customer_email ?: ($order->user->email ?? '-'),
                        $order->customer_phone ?: '-',
                        $order->payment_method ?: '-',
                        $order->coupon_code ?: '-',
                        $order->subtotal,
                        $order->discount_amount,
                        $order->total_amount,
                        $productSummary,
                    ]));
                }
            });

            fclose($handle);
        }, $filename, $headers);
    }

    /**
     * Build filtered admin orders query shared by index and CSV export.
     *
     * @return Builder<Order>
     */
    private function buildFilteredQuery(Request $request): Builder
    {
        $query = Order::query()->with('user');

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_email', 'like', "%{$search}%");
            });
        }

        $status = $this->queryString($request, 'status');
        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $dateBasis = $this->queryString($request, 'date_basis') === 'paid_at' ? 'paid_at' : 'created_at';

        $startDateInput = $this->queryString($request, 'start_date');
        if ($startDateInput !== '') {
            try {
                $startDate = CarbonImmutable::parse($startDateInput)->startOfDay();
                if ($dateBasis === 'paid_at') {
                    $query->where('status', 'paid')->where('paid_at', '>=', $startDate);
                } else {
                    $query->whereDate('created_at', '>=', $startDate->toDateString());
                }
            } catch (\Throwable) {
                // Ignore invalid start_date input.
            }
        }

        $endDateInput = $this->queryString($request, 'end_date');
        if ($endDateInput !== '') {
            try {
                $endDate = CarbonImmutable::parse($endDateInput)->endOfDay();
                if ($dateBasis === 'paid_at') {
                    $query->where('status', 'paid')->where('paid_at', '<=', $endDate);
                } else {
                    $query->whereDate('created_at', '<=', $endDate->toDateString());
                }
            } catch (\Throwable) {
                // Ignore invalid end_date input.
            }
        }

        return $query->latest();
    }

    private function sanitizeCsvCell(mixed $value): string
    {
        $stringValue = (string) ($value ?? '');
        if ($stringValue !== '' && preg_match('/^[=+\-@\t\r]/', $stringValue) === 1) {
            return "'".$stringValue;
        }

        return $stringValue;
    }

    public function show(Order $order): Response
    {
        $order->load([
            'user',
            'items.product',
            'items.productVariation.deliverables',
            'items.upgradeFromVariation:id,name',
            'items.assignedStaff:id,name,email',
            'items.license',
            'items.downloads' => function ($query): void {
                $query->latest('downloaded_at')->limit(10);
            },
            'webhookEvents' => function ($query): void {
                $query->latest();
            },
        ]);

        $deliverablePresenter = app(DeliverablePresenter::class);
        foreach ($order->items as $item) {
            $item->setAttribute('has_booking_deliverable', $deliverablePresenter->hasBookingDeliverable($item->productVariation));
        }

        $order->webhookEvents->each(function ($event): void {
            if (is_array($event->payload)) {
                $sanitized = [];
                foreach ($this->sanitizeWebhookPayload($event->payload) as $key => $value) {
                    $sanitized[(string) $key] = $value;
                }
                $event->payload = $sanitized;
            }
        });

        $assignableStaff = User::query()
            ->whereIn('role', ['admin', 'order_support'])
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Admin/Orders/Show', [
            'order' => $order,
            'assignableStaff' => $assignableStaff,
        ]);
    }

    /**
     * Redact sensitive keys recursively from webhook payload before exposing to admin UI.
     *
     * @param  array<string|int, mixed>  $payload
     * @return array<string|int, mixed>
     */
    private function sanitizeWebhookPayload(array $payload): array
    {
        $sanitized = [];
        foreach ($payload as $key => $value) {
            $normalizedKey = mb_strtolower((string) $key);
            if (
                str_contains($normalizedKey, 'signature')
                || str_contains($normalizedKey, 'secret')
                || str_contains($normalizedKey, 'authorization')
                || str_contains($normalizedKey, 'token')
                || str_contains($normalizedKey, 'api_key')
                || str_contains($normalizedKey, 'password')
            ) {
                $sanitized[$key] = '[redacted]';

                continue;
            }

            $sanitized[$key] = is_array($value) ? $this->sanitizeWebhookPayload($value) : $value;
        }

        return $sanitized;
    }

    public function updateItemFulfillment(
        Request $request,
        Order $order,
        OrderItem $item,
        AdminAuditService $auditService,
        ServiceFulfillmentNotificationService $notificationService,
        BookingSlotService $bookingSlotService,
    ): RedirectResponse {
        abort_unless($item->order_id === $order->id, 404);

        $validated = $request->validate([
            'fulfillment_status' => ['required', 'in:awaiting_schedule,scheduled,completed'],
            'fulfillment_scheduled_at' => ['nullable', 'date'],
            'fulfillment_meeting_url' => ['nullable', 'url:http,https', 'max:2048'],
            'fulfillment_notes' => ['nullable', 'string', 'max:2000'],
            'fulfillment_assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'send_notification' => ['nullable', 'boolean'],
        ]);

        $assignedTo = ! empty($validated['fulfillment_assigned_to']) ? (int) $validated['fulfillment_assigned_to'] : null;
        if ($assignedTo !== null) {
            $assignee = User::query()->find($assignedTo);
            if (! $assignee || ! $assignee->hasPermission('manage-order-fulfillment')) {
                return back()->withErrors([
                    'fulfillment_assigned_to' => 'Staf yang dipilih tidak memiliki akses penanganan layanan pesanan.',
                ]);
            }
        }

        $newStatus = (string) $validated['fulfillment_status'];
        $scheduledAt = ! empty($validated['fulfillment_scheduled_at'])
            ? CarbonImmutable::parse((string) $validated['fulfillment_scheduled_at'])->utc()
            : null;
        $meetingUrl = isset($validated['fulfillment_meeting_url']) && trim((string) $validated['fulfillment_meeting_url']) !== ''
            ? trim((string) $validated['fulfillment_meeting_url'])
            : null;
        $notes = isset($validated['fulfillment_notes']) && trim((string) $validated['fulfillment_notes']) !== ''
            ? trim((string) $validated['fulfillment_notes'])
            : null;

        [$freshItem, $syncResult, $hasMeaningfulChange] = DB::transaction(function () use (
            $item,
            $newStatus,
            $scheduledAt,
            $meetingUrl,
            $notes,
            $assignedTo,
            $bookingSlotService,
        ): array {
            /** @var OrderItem $lockedItem */
            $lockedItem = OrderItem::query()->whereKey($item->id)->lockForUpdate()->firstOrFail();

            $previousStatus = (string) $lockedItem->fulfillment_status;
            $previousScheduledIso = $lockedItem->fulfillment_scheduled_at?->utc()->toIso8601String();
            $newScheduledIso = $scheduledAt?->toIso8601String();
            $scheduledChanged = $previousScheduledIso !== $newScheduledIso;

            $hasMeaningfulChange = $previousStatus !== $newStatus
                || $scheduledChanged
                || $lockedItem->fulfillment_meeting_url !== $meetingUrl
                || $lockedItem->fulfillment_notes !== $notes;

            $syncResult = $bookingSlotService->syncFromAdminUpdate($lockedItem, $newStatus, $scheduledAt);

            $updatePayload = [
                'fulfillment_status' => $newStatus,
                'fulfillment_scheduled_at' => $scheduledAt,
                'fulfillment_meeting_url' => $meetingUrl,
                'fulfillment_notes' => $notes,
                'fulfillment_assigned_to' => $assignedTo,
            ];

            if ($scheduledChanged) {
                $updatePayload['fulfillment_reminded_24h_at'] = null;
                $updatePayload['fulfillment_reminded_1h_at'] = null;
            }

            $lockedItem->update($updatePayload);

            return [$lockedItem->fresh() ?? $lockedItem, $syncResult, $hasMeaningfulChange];
        });

        $shouldNotify = $request->boolean('send_notification', true) && $hasMeaningfulChange;
        $notifyResult = ['email_queued' => false, 'whatsapp_dispatched' => false];

        if ($shouldNotify) {
            $notifyType = $syncResult['cancelled_previous'] ? 'cancelled' : 'updated';
            $notifyResult = $notificationService->notify(
                item: $freshItem,
                notificationType: $notifyType,
                calendarSequence: $syncResult['sequence'],
                durationMinutes: $syncResult['duration_minutes'],
                calendarMethod: $syncResult['calendar_method'],
                calendarStartsAtIso: $syncResult['cancelled_previous']
                    ? $syncResult['previous_scheduled_at']?->toIso8601String()
                    : null,
            );
        }

        $statusLabel = DeliverablePresenter::statusLabel((string) $validated['fulfillment_status']);
        $auditService->recordAudit(
            'order.item_fulfillment_update',
            $order,
            "Memperbarui status layanan pesanan #{$order->order_number} (item #{$item->id}) menjadi {$statusLabel}.",
            [
                'order_item_id' => $item->id,
                'fulfillment_status' => $validated['fulfillment_status'],
                'email_queued' => $notifyResult['email_queued'],
                'whatsapp_dispatched' => $notifyResult['whatsapp_dispatched'],
            ]
        );

        $feedback = "Status pengerjaan layanan diperbarui menjadi {$statusLabel}.";
        if ($notifyResult['email_queued'] && $notifyResult['whatsapp_dispatched']) {
            $feedback .= ' Notifikasi email & WhatsApp sedang dikirim.';
        } elseif ($notifyResult['email_queued']) {
            $feedback .= ' Notifikasi email sedang dikirim.';
        } elseif ($notifyResult['whatsapp_dispatched']) {
            $feedback .= ' Notifikasi WhatsApp sedang dikirim.';
        }

        return back()->with('success', $feedback);
    }

    public function downloadInvoice(Order $order): HttpResponse
    {
        abort_unless(in_array($order->status, ['paid', 'refunded'], true), 404);

        $order->load(['items.product', 'items.productVariation', 'user']);

        $pdf = Pdf::loadView('emails.orders.invoice', [
            'order' => $order,
            'user' => $order->user,
        ]);

        return $pdf->download("Invoice-{$order->order_number}.pdf");
    }

    public function syncStatus(Order $order, PaymentGatewayManager $gatewayManager): RedirectResponse
    {
        if ($order->status === 'paid') {
            return back()->with('success', 'Pesanan ini sudah berstatus lunas.');
        }

        if ($order->status === 'refunded') {
            return back()->with('message', 'Pesanan ini sudah berstatus refund.');
        }

        if (! $order->external_id) {
            return back()->with('error', 'Pesanan ini belum memiliki ID transaksi DOKU.');
        }

        $previousStatus = $order->status;
        $gatewayManager->forOrder($order)->syncStatus($order);
        $order->refresh();

        $previousLabel = AdminOperationsPresenter::orderStatusLabel($previousStatus);
        $currentLabel = AdminOperationsPresenter::orderStatusLabel($order->status);

        app(AdminAuditService::class)->recordAudit(
            'order.sync_status',
            $order,
            "Menyinkronkan status pesanan #{$order->order_number} dari {$previousLabel} menjadi {$currentLabel}.",
            [
                'order_number' => $order->order_number,
                'previous_status' => $previousStatus,
                'current_status' => $order->status,
            ]
        );

        if ($order->status === 'paid') {
            return back()->with('success', 'Status pembayaran berhasil diperbarui: Pesanan Lunas.');
        }

        if ($order->status === 'expired') {
            return back()->with('error', 'Status DOKU menunjukkan transaksi kedaluwarsa. Kupon terkait telah dilepas.');
        }

        if ($order->status === 'failed') {
            return back()->with('error', 'Status DOKU menunjukkan transaksi gagal. Kupon terkait telah dilepas.');
        }

        return back()->with('message', 'Status transaksi di DOKU masih menunggu pembayaran.');
    }

    public function markAsPaid(Order $order, OrderFulfillmentService $fulfillmentService): RedirectResponse
    {
        if ($order->status === 'paid') {
            return back()->with('error', 'Pesanan sudah berstatus lunas.');
        }

        if (! in_array($order->status, ['pending', 'failed', 'expired'], true)) {
            return back()->with('error', 'Hanya pesanan tertunda, gagal, atau kedaluwarsa yang dapat ditandai lunas secara manual.');
        }

        $fulfillmentService->markAsPaid($order, 'manual_admin', allowClosedOrders: true, source: 'manual_admin');

        app(AdminAuditService::class)->recordAudit(
            'order.mark_paid',
            $order,
            "Menandai pesanan #{$order->order_number} lunas secara manual.",
            ['order_number' => $order->order_number, 'total_amount' => $order->total_amount]
        );

        Log::info('Admin manually marked order as paid', [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Pesanan berhasil ditandai lunas dan hak akses produk telah diberikan.');
    }

    public function cancel(Order $order, CouponService $couponService): RedirectResponse
    {
        $cancelled = DB::transaction(function () use ($order, $couponService): bool {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (! $lockedOrder || $lockedOrder->status !== 'pending') {
                return false;
            }

            $lockedOrder->update(['status' => 'cancelled']);
            $couponService->releaseUsageForOrder($lockedOrder);

            return true;
        });

        if (! $cancelled) {
            return back()->with('error', 'Hanya pesanan berstatus Menunggu pembayaran yang dapat dibatalkan.');
        }

        app(AdminAuditService::class)->recordAudit(
            'order.cancel',
            $order,
            "Membatalkan pesanan berstatus Menunggu #{$order->order_number}.",
            ['order_number' => $order->order_number]
        );

        Log::info('Admin cancelled pending order', [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Pesanan berhasil dibatalkan dan kuota kupon dikembalikan jika digunakan.');
    }

    public function refund(Request $request, Order $order, OrderRefundService $refundService): RedirectResponse
    {
        $validated = $request->validate([
            'refund_amount' => ['nullable', 'numeric', 'min:0', 'max:'.((float) $order->total_amount)],
            'refund_reason' => ['required', 'string', 'max:1000'],
        ], [
            'refund_reason.required' => 'Alasan refund wajib diisi.',
        ]);

        $amount = array_key_exists('refund_amount', $validated) && $validated['refund_amount'] !== null && $validated['refund_amount'] !== ''
            ? (float) $validated['refund_amount']
            : null;

        $result = $refundService->refund(
            $order,
            $amount,
            $validated['refund_reason'],
            auth()->id() ? (int) auth()->id() : null
        );

        return back()->with($result['success'] ? 'success' : 'error', $result['message']);
    }

    public function resendNotification(Order $order, OrderNotificationService $notificationService): RedirectResponse
    {
        if ($order->status !== 'paid') {
            return back()->with('error', 'Notifikasi akses produk hanya dapat dikirim ulang untuk pesanan yang telah lunas.');
        }

        $notificationService->sendPaidNotifications($order);

        app(AdminAuditService::class)->recordAudit(
            'order.resend_notification',
            $order,
            "Mengirim ulang notifikasi email & WhatsApp untuk pesanan #{$order->order_number}.",
            ['order_number' => $order->order_number]
        );

        Log::info('Admin resent paid order notifications', [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Notifikasi email invoice dan WhatsApp (jika aktif) telah dikirim ulang.');
    }

    public function resendMetaCapi(Order $order, MetaConversionsApiService $metaService): RedirectResponse
    {
        if ($order->status !== 'paid') {
            return back()->with('error', 'Data konversi Meta hanya dapat dikirim untuk pesanan berstatus lunas.');
        }

        if (! $order->meta_consent_granted) {
            return back()->with('error', 'Pesanan ini tidak memiliki persetujuan cookie dari pembeli.');
        }

        if ($order->meta_capi_sent_at !== null) {
            return back()->with('message', 'Data konversi Meta untuk pesanan ini sudah pernah terkirim.');
        }

        if (! $metaService->isEnabled()) {
            return back()->with('error', 'Integrasi konversi Meta belum aktif atau pengaturan belum lengkap.');
        }

        try {
            $sent = $metaService->sendConversionForOrder($order);
        } catch (\Throwable $e) {
            Log::warning('Admin resend Meta CAPI failed', [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'error' => SessionSecurity::sanitizeErrorMessage($e->getMessage()),
            ]);

            return back()->with('error', 'Gagal mengirim data konversi Meta. Periksa pengaturan konversi Meta.');
        }

        if (! $sent) {
            return back()->with('error', 'Data konversi Meta tidak dapat dikirim untuk pesanan ini.');
        }

        app(AdminAuditService::class)->recordAudit(
            'order.resend_meta_capi',
            $order,
            "Mengirim ulang data konversi Meta untuk pesanan #{$order->order_number}.",
            ['order_number' => $order->order_number]
        );

        Log::info('Admin sent Meta CAPI conversion event for order', [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Data konversi Meta berhasil dikirim.');
    }

    public function resendGa4Purchase(Order $order, Ga4MeasurementProtocolService $ga4Service): RedirectResponse
    {
        if ($order->status !== 'paid') {
            return back()->with('error', 'Laporan transaksi Google Analytics hanya dapat dikirim untuk pesanan berstatus lunas.');
        }

        if (! $order->meta_consent_granted) {
            return back()->with('error', 'Pesanan ini tidak memiliki persetujuan cookie dari pembeli.');
        }

        if ($order->ga4_purchase_sent_at !== null) {
            return back()->with('message', 'Laporan transaksi Google Analytics untuk pesanan ini sudah pernah terkirim.');
        }

        if (! $ga4Service->isEnabled()) {
            return back()->with('error', 'Integrasi laporan transaksi Google Analytics belum aktif atau pengaturan belum lengkap.');
        }

        try {
            $sent = $ga4Service->sendPurchaseForOrder($order);
        } catch (\Throwable $e) {
            Log::warning('Admin resend GA4 purchase failed', [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'error' => SessionSecurity::sanitizeErrorMessage($e->getMessage()),
            ]);

            return back()->with('error', 'Gagal mengirim laporan transaksi Google Analytics. Periksa pengaturan Google Analytics.');
        }

        if (! $sent) {
            return back()->with('error', 'Laporan transaksi Google Analytics tidak dapat dikirim untuk pesanan ini.');
        }

        app(AdminAuditService::class)->recordAudit(
            'order.resend_ga4_purchase',
            $order,
            "Mengirim ulang laporan transaksi Google Analytics untuk pesanan #{$order->order_number}.",
            ['order_number' => $order->order_number]
        );

        Log::info('Admin sent GA4 purchase event for order', [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Laporan transaksi Google Analytics berhasil dikirim.');
    }

    public function syncDriveAccess(Order $order): RedirectResponse
    {
        if ($order->status !== 'paid') {
            return back()->with('error', 'Izin Google Drive hanya dapat diberikan untuk pesanan yang sudah lunas.');
        }

        $hasRestricted = $order->items()
            ->whereHas('productVariation', fn ($q) => $q->where('access_strategy', 'gdrive_restricted'))
            ->exists();

        if (! $hasRestricted) {
            return back()->with('message', 'Pesanan ini tidak memiliki produk dengan akses Google Drive Terbatas.');
        }

        GrantGoogleDriveAccessJob::dispatch($order->id);

        app(AdminAuditService::class)->recordAudit(
            'order.sync_drive',
            $order,
            "Memperbarui akses Google Drive untuk pesanan #{$order->order_number}.",
            ['order_number' => $order->order_number, 'google_email' => $order->google_email ?: $order->customer_email]
        );

        Log::info('Admin dispatched Google Drive access sync for order', [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Pembaruan akses Google Drive sedang diproses.');
    }

    public function updateGoogleEmail(Request $request, Order $order): RedirectResponse
    {
        $order->load(['items.productVariation']);

        $restrictedItems = $order->items->filter(
            fn (OrderItem $item): bool => $item->productVariation?->access_strategy === 'gdrive_restricted'
        );

        if ($restrictedItems->isEmpty()) {
            return back()->with('message', 'Pesanan ini tidak memiliki item Google Drive Terbatas.');
        }

        $validated = $request->validate([
            'google_email' => ['required', 'email', 'max:255'],
        ]);

        $oldEmail = $order->google_email;
        $newEmail = mb_strtolower(trim($validated['google_email']));

        $order->update(['google_email' => $newEmail]);

        if ($order->status === 'paid') {
            foreach ($restrictedItems as $item) {
                $variation = $item->productVariation;
                $entitlement = $order->user_id
                    ? Entitlement::query()
                        ->where('user_id', $order->user_id)
                        ->where('product_id', $item->product_id)
                        ->where('product_variation_id', $item->product_variation_id)
                        ->first()
                    : null;

                if ($entitlement && $entitlement->revoked_at !== null) {
                    continue;
                }

                if ($item->drive_permission_id && $item->drive_access_email !== $newEmail && $variation?->file_url) {
                    RevokeGoogleDriveAccessJob::dispatch(
                        $variation->file_url,
                        $item->drive_permission_id,
                        $entitlement?->id
                    );
                }

                $item->update([
                    'drive_access_email' => $newEmail,
                    'drive_permission_id' => $item->drive_access_email === $newEmail ? $item->drive_permission_id : null,
                    'drive_granted_at' => $item->drive_access_email === $newEmail ? $item->drive_granted_at : null,
                ]);

                if ($entitlement && $entitlement->drive_access_email !== $newEmail) {
                    $entitlement->update([
                        'drive_access_email' => $newEmail,
                        'drive_permission_id' => null,
                        'drive_granted_at' => null,
                    ]);
                }
            }

            GrantGoogleDriveAccessJob::dispatch($order->id);
        }

        app(AdminAuditService::class)->recordAudit(
            'order.update_google_email',
            $order,
            "Memperbarui email Google Drive pesanan #{$order->order_number} menjadi {$newEmail}.",
            ['order_number' => $order->order_number, 'old_google_email' => $oldEmail, 'new_google_email' => $newEmail]
        );

        return back()->with(
            'success',
            $order->status === 'paid'
                ? 'Email Google Drive diperbarui dan akses sedang diperbarui.'
                : 'Email Google Drive pada pesanan berhasil diperbarui.'
        );
    }

    public function resetItemDownloads(Order $order, OrderItem $item): RedirectResponse
    {
        abort_if($item->order_id !== $order->id, 404);

        $item->update([
            'download_count' => 0,
            'suspicious_flagged_at' => null,
            'downloads_reset_at' => now(),
        ]);

        app(AdminAuditService::class)->recordAudit(
            'order.reset_downloads',
            $item,
            "Mereset statistik unduhan dan tanda aktivitas unduhan tidak wajar pada item #{$item->id} pesanan #{$order->order_number}.",
            ['order_id' => $order->id, 'order_number' => $order->order_number]
        );

        Log::info('Admin reset guest order item access stats', [
            'order_id' => $order->id,
            'order_item_id' => $item->id,
            'admin_id' => auth()->id(),
        ]);

        return back()->with('success', 'Statistik akses item pesanan berhasil direset menjadi 0.');
    }
}
