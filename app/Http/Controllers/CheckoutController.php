<?php

namespace App\Http\Controllers;

use App\Mail\OrderPendingMail;
use App\Models\CartItem;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariationDeliverable;
use App\Rules\TurnstileRule;
use App\Services\BookingSlotService;
use App\Services\CartPricingService;
use App\Services\CouponService;
use App\Services\DeliverablePresenter;
use App\Services\DokuService;
use App\Services\FunnelAnalyticsService;
use App\Services\LicenseService;
use App\Services\OrderFulfillmentService;
use App\Services\ReferralService;
use App\Services\TrafficAttributionService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function store(Request $request, CouponService $couponService, DokuService $dokuService, CartPricingService $cartPricingService): RedirectResponse|\Symfony\Component\HttpFoundation\Response
    {
        if (! auth()->check()) {
            $requiresTurnstile = TurnstileRule::isRequired();

            $request->validate([
                'customer_name' => 'required|string|max:255',
                'customer_email' => 'required|email|max:255',
                'google_email' => 'nullable|email|max:255',
                'customer_phone' => [
                    'required',
                    'string',
                    'max:20',
                    function (string $attribute, mixed $value, \Closure $fail): void {
                        $digits = preg_replace('/\D+/', '', (string) $value) ?? '';
                        if (strlen($digits) < 8) {
                            $fail('Nomor WhatsApp tidak valid (minimal 8 digit angka).');
                        }
                    },
                ],
                'cf-turnstile-response' => $requiresTurnstile ? ['required', new TurnstileRule] : ['nullable'],
            ], [
                'cf-turnstile-response.required' => 'Verifikasi keamanan diperlukan sebelum melanjutkan pembayaran.',
            ]);
        } else {
            $request->validate([
                'customer_phone' => 'nullable|string|max:20',
                'google_email' => 'nullable|email|max:255',
            ]);
        }

        $cartItemsQuery = CartItem::with(['product', 'productVariation', 'bundle.products']);
        if (auth()->check()) {
            $cartItemsQuery->where('user_id', auth()->id());
        } else {
            $cartItemsQuery->whereNull('user_id')->where('session_id', session()->getId());
        }
        $cartItems = $cartItemsQuery->get();

        if ($cartItems->isEmpty()) {
            return redirect()->route('cart.index');
        }

        $hasRestrictedDriveItem = $cartItems->contains(
            fn (CartItem $item): bool => $item->productVariation?->access_strategy === 'gdrive_restricted'
        );

        if ($hasRestrictedDriveItem) {
            $request->validate([
                'google_email' => 'required|email|max:255',
            ], [
                'google_email.required' => 'Alamat email Google wajib diisi untuk produk Google Drive Terbatas.',
            ]);
        }

        foreach ($cartItems as $item) {
            if (! $item->product || ! $item->product->is_active || ! $item->productVariation || ! $item->productVariation->is_active) {
                return redirect()->route('cart.index')->with('error', 'Salah satu produk di keranjang Anda sedang tidak tersedia atau tidak aktif.');
            }
        }

        DB::beginTransaction();
        try {
            $evaluation = $cartPricingService->evaluateCart($cartItems);
            $itemPrices = $evaluation['item_prices'];
            $subtotal = $evaluation['subtotal'];

            $discount = 0;
            $couponCode = $request->input('coupon_code');
            $couponModel = null;
            $referrerUser = null;
            $appliedReferralCode = null;
            $rawCustomerEmail = auth()->check() ? auth()->user()->email : (string) $request->customer_email;
            $customerEmail = mb_strtolower(trim($rawCustomerEmail));
            $customerPhone = auth()->check() ? ($request->customer_phone ?: auth()->user()->phone) : $request->customer_phone;
            $googleEmail = $request->filled('google_email')
                ? mb_strtolower(trim((string) $request->input('google_email')))
                : null;

            if ($couponCode) {
                $isEmailVerified = auth()->check() && auth()->user()->hasVerifiedEmail();
                $validation = $couponService->validateForContext(
                    $couponCode,
                    $subtotal,
                    auth()->check() ? (int) auth()->id() : null,
                    $customerEmail,
                    $cartItems,
                    is_string($customerPhone) ? $customerPhone : null,
                    $isEmailVerified
                );

                if ($validation['valid']) {
                    $couponModel = $validation['coupon'];
                    $discount = $validation['discount'];
                } else {
                    if (in_array($validation['error_code'] ?? null, ['requires_login', 'requires_email_verification'], true)) {
                        DB::rollBack();

                        return back()->with('error', $validation['message']);
                    }

                    $referralService = app(ReferralService::class);
                    $referralValidation = $referralService->validateFriendReferral(
                        (string) $couponCode,
                        $subtotal,
                        auth()->check() ? (int) auth()->id() : null,
                        $customerEmail,
                        is_string($customerPhone) ? $customerPhone : null
                    );

                    if ($referralValidation['valid'] && $referralValidation['referrer']) {
                        $referrerUser = $referralValidation['referrer'];
                        $appliedReferralCode = $referralValidation['code'];
                        $discount = $referralValidation['discount'];
                    } else {
                        DB::rollBack();

                        $referrerExists = $referralService->findReferrerByCode((string) $couponCode) !== null;

                        return back()->with('error', $referrerExists ? $referralValidation['message'] : $validation['message']);
                    }
                }
            }

            $total = max(0, $subtotal - $discount);
            $isFreeOrder = ($total <= 0);

            if ($isFreeOrder && auth()->check()) {
                $hasDuplicateFreeEntitlement = $cartItems->contains(function (CartItem $item): bool {
                    return Entitlement::query()
                        ->where('user_id', auth()->id())
                        ->where('product_id', $item->product_id)
                        ->where('product_variation_id', $item->product_variation_id)
                        ->whereNull('revoked_at')
                        ->exists();
                });

                if ($hasDuplicateFreeEntitlement) {
                    DB::rollBack();

                    return redirect()->route('member.products.index')
                        ->with('message', 'Anda sudah memiliki akses aktif ke salah satu produk gratis di keranjang.');
                }
            }

            $isGuestOrder = ! auth()->check();
            $cartProductIds = $cartItems->pluck('product_id')->unique()->all();
            $abandonedReminderSentAt = $cartItems->pluck('abandoned_reminder_sent_at')->filter()->max();

            $order = Order::create([
                'user_id' => auth()->id(),
                'session_id' => $isGuestOrder ? session()->getId() : null,
                'access_token' => $isGuestOrder ? Str::uuid()->toString() : null,
                'customer_name' => auth()->check() ? auth()->user()->name : $request->customer_name,
                'customer_email' => $customerEmail,
                'google_email' => $googleEmail,
                'customer_phone' => $customerPhone,
                'order_number' => $this->generateUniqueOrderNumber(),
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'coupon_code' => $couponModel ? $couponModel->code : null,
                'referred_by_user_id' => $referrerUser?->id,
                'referral_code' => $appliedReferralCode,
                'total_amount' => $total,
                'status' => 'pending',
                'paid_at' => null,
                'payment_method' => $isFreeOrder ? 'free' : 'doku',
                'abandoned_reminder_sent_at' => $abandonedReminderSentAt,
                ...app(TrafficAttributionService::class)->readFromRequest($request),
                ...$this->extractMetaTrackingContext($request),
            ]);

            foreach ($cartItems as $item) {
                $calculated = $itemPrices[$item->id] ?? [
                    'price' => $item->productVariation ? (float) $item->productVariation->price : 0,
                    'bundle_id' => null,
                ];
                $isOrderBump = $item->is_order_bump
                    && $item->bump_source_product_id !== null
                    && in_array($item->bump_source_product_id, $cartProductIds, true)
                    && $calculated['bundle_id'] === null;

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item->product_id,
                    'product_variation_id' => $item->product_variation_id,
                    'bundle_id' => $calculated['bundle_id'],
                    'is_order_bump' => $isOrderBump,
                    'bump_source_product_id' => $isOrderBump ? $item->bump_source_product_id : null,
                    'price' => $calculated['price'],
                    'quantity' => $item->quantity,
                ]);
            }

            if ($couponModel) {
                $authUserId = auth()->check() ? (int) auth()->id() : null;
                if (! $couponService->recordUsage(
                    $couponModel,
                    $authUserId,
                    $order->id,
                    $customerEmail,
                    is_string($customerPhone) ? $customerPhone : null
                )) {
                    DB::rollBack();

                    return back()->with('error', 'Kuota kupon telah habis atau batas penggunaan tercapai.');
                }
            } elseif ($referrerUser && $appliedReferralCode) {
                app(ReferralService::class)->recordPendingReferral($order, $referrerUser, $appliedReferralCode);
            }

            if (auth()->check()) {
                CartItem::where('user_id', auth()->id())->delete();
            } else {
                CartItem::whereNull('user_id')->where('session_id', session()->getId())->delete();
            }

            app(FunnelAnalyticsService::class)->record(
                'checkout_started',
                orderId: $order->id,
                userId: auth()->id() ? (int) auth()->id() : null
            );

            if ($isFreeOrder) {
                DB::commit();

                app(OrderFulfillmentService::class)->markAsPaid($order, 'free', source: 'free_checkout');

                if ($order->user_id === null && $order->access_token) {
                    $request->session()->put("guest_order_access.{$order->id}", $order->access_token);
                }

                return redirect()->route('checkout.status', ['order' => $order->id]);
            }

            // Create DOKU Checkout Transaction
            $transactionData = $dokuService->createTransaction($order, $order->customer_name, $order->customer_email);

            if ($transactionData) {
                $order->update([
                    'payment_id' => $transactionData['payment_id'],
                    'payment_url' => $transactionData['payment_url'],
                ]);

                DB::commit();

                // Kirim Email Pending
                try {
                    $userForEmail = auth()->check() ? auth()->user() : (object) [
                        'name' => $order->customer_name,
                        'email' => $order->customer_email,
                    ];
                    Mail::to($order->customer_email)->send(new OrderPendingMail($order, $userForEmail));
                } catch (\Throwable $e) {
                    Log::error('Failed to send pending email: '.$e->getMessage());
                }

                return Inertia::location($transactionData['payment_url']);
            } else {
                throw new \Exception('Gagal membuat transaksi di DOKU.');
            }

        } catch (\Throwable $th) {
            DB::rollBack();
            Log::error('Checkout Error: '.$th->getMessage());

            return back()->with('error', 'Terjadi kesalahan saat checkout. Silakan coba lagi.');
        }
    }

    public function status(Request $request, Order $order, DokuService $dokuService, ?string $token = null): Response|RedirectResponse
    {
        if (! $this->canAccessOrder($request, $order, $token)) {
            abort(403, 'Anda tidak memiliki akses ke pesanan ini.');
        }

        $providedToken = $token ?? $request->query('token');
        if (
            $order->user_id === null
            && is_string($providedToken)
            && $providedToken !== ''
            && ! empty($order->access_token)
            && hash_equals($order->access_token, $providedToken)
        ) {
            $request->session()->put("guest_order_access.{$order->id}", $order->access_token);

            return redirect()->route('checkout.status', ['order' => $order->id]);
        }

        // Proactively sync status with a per-order cooldown to prevent outbound DOKU amplification.
        if ($order->status === 'pending' && Cache::add("doku_sync_cooldown:{$order->id}", 1, 20)) {
            $dokuService->syncStatus($order);
            $order->refresh();
        }

        $purchaseEvent = false;
        if ($order->status === 'paid' && ! session()->has('purchase_fired_'.$order->id)) {
            $purchaseEvent = true;
            session()->put('purchase_fired_'.$order->id, true);
        }

        $guestAccessExpired = $this->isGuestAccessExpired($order);

        $guestAccessExpiresAt = ($order->user_id === null && $order->paid_at !== null)
            ? $order->paid_at->copy()->addHours(24)->toIso8601String()
            : null;

        $referralInvite = null;
        if ($order->status === 'paid' && auth()->check()) {
            $referralService = app(ReferralService::class);
            $refConfig = $referralService->getConfig();
            if ($refConfig['enabled']) {
                $refCode = $referralService->ensureReferralCode(auth()->user());
                $referralInvite = [
                    'code' => $refCode,
                    'share_url' => route('products.index', ['ref' => $refCode]),
                    'friend_discount_percentage' => $refConfig['friend_discount_percentage'],
                    'referrer_discount_percentage' => $refConfig['referrer_discount_percentage'],
                    'min_purchase' => $refConfig['min_purchase'],
                ];
            }
        }

        $order->load(['items.product', 'items.productVariation.deliverables.guide:id,title,slug,subtitle,estimated_minutes,version_label,is_published', 'items.review', 'items.license']);

        if ($guestAccessExpired) {
            $order->makeHidden(['customer_email', 'customer_phone', 'google_email']);
            foreach ($order->items as $item) {
                $item->license?->makeHidden(['license_key', 'bound_instances']);
            }
        } elseif ($order->status === 'paid') {
            $deliverablePresenter = app(DeliverablePresenter::class);
            $bookingService = app(BookingSlotService::class);
            $tokenQuery = $order->access_token ? ['token' => $order->access_token] : [];
            foreach ($order->items as $item) {
                $item->setAttribute('resolved_deliverables', $deliverablePresenter->forOrderItem($order, $item));

                if ($item->fulfillment_status !== null || $deliverablePresenter->hasBookingDeliverable($item->productVariation)) {
                    $statusKey = $item->fulfillment_status ?: 'awaiting_schedule';
                    $hasInternalCalendar = $item->productVariation?->deliverables
                        ->contains(fn (ProductVariationDeliverable $d): bool => $d->is_active
                            && $d->type === ProductVariationDeliverable::TYPE_BOOKING
                            && $d->booking_channel === 'internal_calendar') ?? false;
                    $bookingInfo = $bookingService->formatForOrderItem(
                        $item,
                        route('guest.booking.ics', ['order' => $order->id, 'item' => $item->id, ...$tokenQuery]),
                    );
                    $item->setAttribute('service_fulfillment', [
                        'status' => $statusKey,
                        'status_label' => DeliverablePresenter::statusLabel($statusKey),
                        'scheduled_at' => $item->fulfillment_scheduled_at?->toIso8601String(),
                        'meeting_url' => $item->fulfillment_meeting_url,
                        'notes' => $item->fulfillment_notes,
                        'has_internal_calendar' => $hasInternalCalendar,
                        'slots_url' => $hasInternalCalendar ? route('guest.booking.slots', ['order' => $order->id, 'item' => $item->id, ...$tokenQuery]) : null,
                        'reserve_url' => $hasInternalCalendar ? route('guest.booking.store', ['order' => $order->id, 'item' => $item->id, ...$tokenQuery]) : null,
                        'ics_url' => $bookingInfo['ics_url'] ?? null,
                        'active_booking' => $bookingInfo['active_booking'] ?? null,
                        'booking_settings' => $bookingInfo['settings'] ?? null,
                    ]);
                }
            }
        }

        return inertia('Checkout/Status', [
            'order' => $order,
            'referralInvite' => $referralInvite,
            'purchaseEvent' => $purchaseEvent,
            'guestAccessExpired' => $guestAccessExpired,
            'guestAccessExpiresAt' => $guestAccessExpiresAt,
        ]);
    }

    public function downloadInvoice(Request $request, Order $order, ?string $token = null): HttpResponse
    {
        if (! $this->canAccessOrder($request, $order, $token, requireUnexpiredGuest: true)) {
            abort(403, 'Anda tidak memiliki akses ke invoice pesanan ini.');
        }

        if ($order->status !== 'paid') {
            abort(400, 'Invoice hanya dapat diunduh untuk pesanan yang telah lunas.');
        }

        $cacheKey = 'invoice_pdf:'.$order->id.':'.md5((string) $order->getRawOriginal('updated_at'));

        $pdfBinary = Cache::remember($cacheKey, now()->addMinutes(30), function () use ($order): string {
            $order->load(['items.product', 'items.productVariation', 'user']);

            $user = $order->user ?: (object) [
                'name' => $order->customer_name,
                'email' => $order->customer_email,
                'is_guest' => true,
            ];

            return Pdf::loadView('emails.orders.invoice', [
                'order' => $order,
                'user' => $user,
            ])->output();
        });

        return response($pdfBinary, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"Invoice-{$order->order_number}.pdf\"",
        ]);
    }

    public function cancel(Request $request, Order $order, DokuService $dokuService, ?string $token = null): RedirectResponse
    {
        if (! $this->canAccessOrder($request, $order, $token, requireUnexpiredGuest: true)) {
            abort(403, 'Anda tidak memiliki akses ke pesanan ini.');
        }

        if (! $dokuService->cancelPendingOrder($order)) {
            return back()->with('error', 'Hanya pesanan berstatus menunggu pembayaran yang dapat dibatalkan.');
        }

        return back()->with('success', 'Pesanan berhasil dibatalkan.');
    }

    public function claimFree(Request $request, Product $product, DokuService $dokuService): RedirectResponse
    {
        if (! $product->is_active) {
            return back()->with('error', 'Produk sedang tidak aktif.');
        }

        $validated = $request->validate([
            'product_variation_id' => ['required', 'integer', 'exists:product_variations,id'],
            'google_email' => ['nullable', 'email', 'max:255'],
        ]);

        $variation = $product->variations()
            ->where('id', (int) $validated['product_variation_id'])
            ->where('is_active', true)
            ->first();

        if (! $variation || (float) $variation->price > 0) {
            return back()->with('error', 'Varian produk ini tidak tersedia untuk klaim gratis.');
        }

        $user = $request->user();

        $existingEntitlement = Entitlement::query()
            ->where('user_id', $user->id)
            ->where('product_id', $product->id)
            ->where('product_variation_id', $variation->id)
            ->whereNull('revoked_at')
            ->first();

        if ($existingEntitlement) {
            return redirect()->route('member.products.show', $existingEntitlement->id)
                ->with('message', 'Anda sudah memiliki akses ke produk ini.');
        }

        $metaTrackingContext = $this->extractMetaTrackingContext($request);
        $attributionContext = app(TrafficAttributionService::class)->readFromRequest($request);
        $resolvedGoogleEmail = null;
        if ($variation->access_strategy === 'gdrive_restricted') {
            $inputGoogleEmail = trim((string) ($validated['google_email'] ?? ''));
            $resolvedGoogleEmail = mb_strtolower($inputGoogleEmail !== '' ? $inputGoogleEmail : (string) $user->email);
        }

        $order = DB::transaction(function () use ($user, $product, $variation, $metaTrackingContext, $attributionContext, $resolvedGoogleEmail): Order {
            $order = Order::create([
                'user_id' => $user->id,
                'session_id' => null,
                'access_token' => null,
                'customer_name' => $user->name,
                'customer_email' => $user->email,
                'google_email' => $resolvedGoogleEmail,
                'customer_phone' => $user->phone ?: '',
                'order_number' => $this->generateUniqueOrderNumber(),
                'subtotal' => 0,
                'discount_amount' => 0,
                'total_amount' => 0,
                'status' => 'pending',
                'payment_method' => 'free',
                'external_id' => 'FREE-'.Str::upper(Str::random(10)),
                ...$attributionContext,
                ...$metaTrackingContext,
            ]);

            OrderItem::create([
                'order_id' => $order->id,
                'product_id' => $product->id,
                'product_variation_id' => $variation->id,
                'price' => 0,
                'quantity' => 1,
            ]);

            return $order;
        });

        app(OrderFulfillmentService::class)->markAsPaid($order, 'free', source: 'free_claim');

        $entitlementId = Entitlement::query()
            ->where('user_id', $user->id)
            ->where('product_id', $product->id)
            ->where('product_variation_id', $variation->id)
            ->latest('id')
            ->value('id');

        if ($entitlementId) {
            return redirect()->route('member.products.show', $entitlementId)
                ->with('success', 'Produk gratis berhasil diklaim dan siap diakses.')
                ->with('meta_event', [
                    'event_name' => 'Lead',
                    'event_id' => 'order_'.$order->order_number,
                    'content_ids' => [$product->slug],
                    'content_name' => $product->title,
                ]);
        }

        return redirect()->route('member.products.index')
            ->with('success', 'Produk gratis berhasil diklaim.')
            ->with('meta_event', [
                'event_name' => 'Lead',
                'event_id' => 'order_'.$order->order_number,
                'content_ids' => [$product->slug],
                'content_name' => $product->title,
            ]);
    }

    public function unbindLicenseInstance(Request $request, Order $order, License $license, LicenseService $licenseService, ?string $token = null): RedirectResponse
    {
        if (! $this->canAccessOrder($request, $order, $token, requireUnexpiredGuest: true)) {
            abort(403, 'Anda tidak memiliki akses ke pesanan ini.');
        }

        if ($license->order_id !== $order->id) {
            abort(404, 'Lisensi tidak ditemukan dalam pesanan ini.');
        }

        $license->loadMissing('entitlement');

        if ($order->status !== 'paid' || ! $license->is_active || ($license->entitlement && $license->entitlement->revoked_at !== null)) {
            return back()->with('error', 'Lisensi nonaktif tidak dapat diubah.');
        }

        $validated = $request->validate([
            'instance_id' => ['required', 'string', 'max:255'],
        ]);

        $removed = $licenseService->unbindInstance($license, $validated['instance_id']);

        if (! $removed) {
            return back()->with('error', 'Perangkat tersebut tidak ditemukan pada daftar perangkat aktif lisensi.');
        }

        return back()->with('success', 'Aktivasi perangkat berhasil dilepas.');
    }

    private function canAccessOrder(Request $request, Order $order, ?string $token = null, bool $requireUnexpiredGuest = false): bool
    {
        $isOwner = auth()->check() && $order->user_id !== null && (int) auth()->id() === (int) $order->user_id;
        if ($isOwner) {
            return true;
        }

        if ($order->user_id !== null) {
            return false;
        }

        if ($requireUnexpiredGuest && $this->isGuestAccessExpired($order)) {
            return false;
        }

        $providedToken = $token ?? $request->query('token');
        $isGuestWithToken = ! empty($order->access_token)
            && is_string($providedToken)
            && $providedToken !== ''
            && hash_equals($order->access_token, $providedToken);

        $sessionToken = $request->session()->get("guest_order_access.{$order->id}");
        $isGuestWithAuthorizedSession = ! empty($order->access_token)
            && is_string($sessionToken)
            && $sessionToken !== ''
            && hash_equals($order->access_token, $sessionToken);

        $isGuestWithSession = ! empty($order->session_id)
            && session()->getId() === $order->session_id;

        return $isGuestWithToken || $isGuestWithAuthorizedSession || $isGuestWithSession;
    }

    private function isGuestAccessExpired(Order $order): bool
    {
        if ($order->user_id !== null) {
            return false;
        }

        if ($order->status === 'paid' && $order->paid_at !== null) {
            return $order->paid_at->diffInHours(now()) >= 24;
        }

        if ($order->status === 'pending' && $order->created_at !== null) {
            return $order->created_at->diffInHours(now()) >= 24;
        }

        return false;
    }

    private function generateUniqueOrderNumber(): string
    {
        do {
            $orderNumber = 'ORD-'.now()->format('ymd').'-'.Str::upper(Str::random(6));
        } while (Order::where('order_number', $orderNumber)->exists());

        return $orderNumber;
    }

    /**
     * Extract Meta Pixel / CAPI attribution fields only when the visitor explicitly accepted cookies.
     *
     * @return array{
     *     meta_consent_granted: bool,
     *     meta_fbp: ?string,
     *     meta_fbc: ?string,
     *     ga_client_id: ?string,
     *     meta_client_ip: ?string,
     *     meta_user_agent: ?string
     * }
     */
    private function extractMetaTrackingContext(Request $request): array
    {
        if (! $request->boolean('meta_consent_granted')) {
            return [
                'meta_consent_granted' => false,
                'meta_fbp' => null,
                'meta_fbc' => null,
                'ga_client_id' => null,
                'meta_client_ip' => null,
                'meta_user_agent' => null,
            ];
        }

        $rawFbp = $request->cookie('_fbp');
        $rawFbc = $request->cookie('_fbc');
        $fbp = is_string($rawFbp) ? trim($rawFbp) : '';
        $fbc = is_string($rawFbc) ? trim($rawFbc) : '';
        $userAgent = trim((string) ($request->userAgent() ?? ''));

        return [
            'meta_consent_granted' => true,
            'meta_fbp' => $fbp !== '' ? Str::limit($fbp, 255, '') : null,
            'meta_fbc' => $fbc !== '' ? Str::limit($fbc, 255, '') : null,
            'ga_client_id' => app(TrafficAttributionService::class)->extractGaClientId($request),
            'meta_client_ip' => $request->ip(),
            'meta_user_agent' => $userAgent !== '' ? Str::limit($userAgent, 1000, '') : null,
        ];
    }
}
