<?php

namespace App\Services;

use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\SendMetaPurchaseEventJob;
use App\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class DokuService
{
    public function __construct(
        private readonly EntitlementService $entitlementService,
        private readonly OrderNotificationService $orderNotificationService,
        private readonly CouponService $couponService,
        private readonly LicenseService $licenseService,
    ) {}

    /**
     * Create a DOKU Checkout session for an Order.
     *
     * @return array{payment_url: string, payment_id: string}|null
     */
    public function createTransaction(Order $order, string $customerName, string $customerEmail): ?array
    {
        $clientId = (string) config('services.doku.client_id');
        $secretKey = (string) config('services.doku.secret_key');

        if ($clientId === '' || $secretKey === '') {
            Log::error('DOKU credentials are not configured.', ['order_id' => $order->id]);

            return null;
        }

        $externalId = 'DIGIPROD-'.$order->id.'-'.time();
        $order->update(['external_id' => $externalId]);

        $order->load(['items.product', 'items.productVariation']);

        $statusUrl = route('checkout.status', ['order' => $order->id, 'token' => $order->access_token]);

        $orderPayload = [
            'amount' => (int) $order->total_amount,
            'invoice_number' => $externalId,
            'currency' => 'IDR',
            'callback_url' => $statusUrl,
            'callback_url_cancel' => $statusUrl,
            'auto_redirect' => true,
        ];

        $lineItems = $this->buildLineItems($order);
        if ($lineItems !== null) {
            $orderPayload['line_items'] = $lineItems;
        }

        $paymentPayload = [
            'payment_due_date' => max(1, (int) config('services.doku.payment_due_date', 60)),
        ];

        $paymentMethodTypes = config('services.doku.payment_method_types', []);
        if (is_array($paymentMethodTypes) && $paymentMethodTypes !== []) {
            $paymentPayload['payment_method_types'] = array_values($paymentMethodTypes);
        }

        $customerPayload = [
            'id' => $order->user_id ? 'USER-'.$order->user_id : 'GUEST-'.$order->id,
            'name' => mb_substr($customerName, 0, 255),
            'email' => $customerEmail,
        ];

        $cleanPhone = preg_replace('/[^0-9+]/', '', (string) $order->customer_phone);
        if ($cleanPhone !== '') {
            $customerPayload['phone'] = mb_substr($cleanPhone, 0, 20);
        }

        $requestBody = [
            'order' => $orderPayload,
            'payment' => $paymentPayload,
            'customer' => $customerPayload,
        ];

        $requestTarget = '/checkout/v1/payment';
        $jsonBody = json_encode($requestBody, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        if ($jsonBody === false) {
            Log::error('DOKU Create Transaction JSON Encode Failed', ['order_id' => $order->id]);

            return null;
        }

        $headers = $this->buildRequestHeaders($clientId, $secretKey, $requestTarget, $jsonBody);

        try {
            $response = Http::withHeaders($headers)
                ->withBody($jsonBody, 'application/json')
                ->timeout(30)
                ->post($this->getBaseUrl().$requestTarget);

            if (! $response->successful()) {
                Log::error('DOKU Create Transaction Failed', [
                    'order_id' => $order->id,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return null;
            }

            $data = $response->json();
            $paymentUrl = $data['response']['payment']['url'] ?? $data['payment']['url'] ?? null;
            $tokenId = $data['response']['payment']['token_id'] ?? $data['payment']['token_id'] ?? null;

            if (! is_string($paymentUrl) || $paymentUrl === '') {
                Log::error('DOKU Create Transaction Missing Payment URL', [
                    'order_id' => $order->id,
                    'response' => $data,
                ]);

                return null;
            }

            return [
                'payment_url' => $paymentUrl,
                'payment_id' => is_string($tokenId) && $tokenId !== '' ? $tokenId : $externalId,
            ];
        } catch (\Throwable $e) {
            Log::error('DOKU Create Transaction Exception', [
                'order_id' => $order->id,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }

    /**
     * Proactively sync the transaction status from DOKU Check Status API to our database.
     */
    public function syncStatus(Order $order): void
    {
        if (! $order->external_id || $order->status === 'paid') {
            return;
        }

        $clientId = (string) config('services.doku.client_id');
        $secretKey = (string) config('services.doku.secret_key');

        if ($clientId === '' || $secretKey === '') {
            return;
        }

        $requestTarget = '/orders/v1/status/'.$order->external_id;
        $headers = $this->buildRequestHeaders($clientId, $secretKey, $requestTarget);

        try {
            $response = Http::withHeaders($headers)
                ->timeout(15)
                ->get($this->getBaseUrl().$requestTarget);

            if (! $response->successful()) {
                Log::warning('DOKU Sync Status Non-2xx', [
                    'order_id' => $order->id,
                    'external_id' => $order->external_id,
                    'status' => $response->status(),
                ]);

                return;
            }

            $data = $response->json();
            $transactionStatus = strtoupper((string) ($data['transaction']['status'] ?? $data['response']['transaction']['status'] ?? ''));
            $orderStatus = strtoupper((string) ($data['order']['status'] ?? $data['response']['order']['status'] ?? ''));
            $channelId = $data['channel']['id'] ?? $data['response']['channel']['id'] ?? null;
            $dokuAmount = $data['order']['amount'] ?? $data['response']['order']['amount'] ?? null;

            if ($transactionStatus === 'SUCCESS') {
                if ($dokuAmount !== null && (! is_numeric($dokuAmount) || (int) round((float) $dokuAmount) !== (int) round((float) $order->total_amount))) {
                    Log::warning('DOKU Sync Status Amount Mismatch', [
                        'order_id' => $order->id,
                        'external_id' => $order->external_id,
                        'expected_amount' => (int) round((float) $order->total_amount),
                        'doku_amount' => $dokuAmount,
                    ]);

                    return;
                }

                $this->markOrderAsPaid($order, is_string($channelId) ? $channelId : null);
            } elseif ($orderStatus === 'ORDER_EXPIRED' || $transactionStatus === 'EXPIRED') {
                $this->markOrderAsExpired($order);
            } elseif ($transactionStatus === 'FAILED') {
                $this->markOrderAsFailed($order);
            }
        } catch (\Throwable $e) {
            Log::error('DOKU Sync Status Failed', [
                'order_id' => $order->id,
                'external_id' => $order->external_id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Verify incoming DOKU webhook HTTP Notification HMAC-SHA256 signature using raw request body.
     */
    public function verifyWebhookSignature(Request $request, string $requestTarget = '/webhook/doku'): bool
    {
        $expectedClientId = (string) config('services.doku.client_id');
        $secretKey = (string) config('services.doku.secret_key');

        if ($expectedClientId === '' || $secretKey === '') {
            return false;
        }

        $clientId = $request->header('Client-Id');
        $requestId = $request->header('Request-Id');
        $requestTimestamp = $request->header('Request-Timestamp');
        $incomingSignature = $request->header('Signature');

        if (! is_string($clientId) || ! is_string($requestId) || ! is_string($requestTimestamp) || ! is_string($incomingSignature)) {
            return false;
        }

        if (! hash_equals($expectedClientId, $clientId)) {
            return false;
        }

        $toleranceSeconds = (int) config('services.doku.webhook_tolerance_seconds', 300);
        if ($toleranceSeconds > 0 && ! $this->isTimestampWithinTolerance($requestTimestamp, $toleranceSeconds)) {
            return false;
        }

        $rawBody = $request->getContent();
        $expectedSignature = $this->generateSignature(
            $clientId,
            $requestId,
            $requestTimestamp,
            $requestTarget,
            $secretKey,
            $rawBody
        );

        return hash_equals($expectedSignature, $incomingSignature);
    }

    /**
     * Mark an order as paid atomically, grant entitlements, issue licenses, and dispatch notifications/Drive access.
     */
    public function markOrderAsPaid(Order $order, ?string $channelId = null): void
    {
        $becamePaid = DB::transaction(function () use ($order, $channelId): bool {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (! $lockedOrder || $lockedOrder->status === 'paid') {
                return false;
            }

            $updateData = [
                'status' => 'paid',
                'paid_at' => now(),
            ];

            if ($channelId !== null && $channelId !== '') {
                $updateData['payment_method'] = $channelId;
            }

            $lockedOrder->update($updateData);
            $this->entitlementService->grantForOrder($lockedOrder);
            $this->licenseService->issueForOrder($lockedOrder);

            return true;
        });

        if ($becamePaid) {
            $order->refresh();
            $this->orderNotificationService->sendPaidNotifications($order);

            if ($order->items()->whereHas('productVariation', fn ($q) => $q->where('access_strategy', 'gdrive_restricted'))->exists()) {
                GrantGoogleDriveAccessJob::dispatch($order->id);
            }

            if ($order->meta_consent_granted && app(MetaConversionsApiService::class)->isEnabled()) {
                SendMetaPurchaseEventJob::dispatch($order->id);
            }
        }
    }

    private function isTimestampWithinTolerance(string $timestamp, int $toleranceSeconds): bool
    {
        try {
            $parsed = CarbonImmutable::parse($timestamp, 'UTC');
        } catch (\Throwable) {
            return false;
        }

        return abs(now('UTC')->diffInSeconds($parsed, false)) <= $toleranceSeconds;
    }

    /**
     * Cancel a pending order atomically and release any coupon usage.
     */
    public function cancelPendingOrder(Order $order): bool
    {
        return DB::transaction(function () use ($order): bool {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (! $lockedOrder || $lockedOrder->status !== 'pending') {
                return false;
            }

            $lockedOrder->update(['status' => 'cancelled']);
            $this->couponService->releaseUsageForOrder($lockedOrder);

            return true;
        });
    }

    /**
     * Mark an unpaid order as failed and release any coupon usage.
     */
    public function markOrderAsFailed(Order $order): void
    {
        $this->closeUnpaidOrder($order, 'failed');
    }

    /**
     * Mark an unpaid order as expired (e.g., expired on DOKU or stale pending) and release any coupon usage.
     */
    public function markOrderAsExpired(Order $order): void
    {
        $this->closeUnpaidOrder($order, 'expired');
    }

    private function closeUnpaidOrder(Order $order, string $targetStatus): void
    {
        DB::transaction(function () use ($order, $targetStatus): void {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (! $lockedOrder || in_array($lockedOrder->status, ['paid', 'failed', 'expired', 'cancelled'], true)) {
                return;
            }

            $lockedOrder->update(['status' => $targetStatus]);
            $this->couponService->releaseUsageForOrder($lockedOrder);
        });
    }

    /**
     * Generate DOKU Non-SNAP HMAC-SHA256 signature header value.
     */
    public function generateSignature(
        string $clientId,
        string $requestId,
        string $requestTimestamp,
        string $requestTarget,
        string $secretKey,
        ?string $rawBody = null
    ): string {
        $componentLines = [
            'Client-Id:'.$clientId,
            'Request-Id:'.$requestId,
            'Request-Timestamp:'.$requestTimestamp,
            'Request-Target:'.$requestTarget,
        ];

        if ($rawBody !== null) {
            $digest = base64_encode(hash('sha256', $rawBody, true));
            $componentLines[] = 'Digest:'.$digest;
        }

        $componentString = implode("\n", $componentLines);
        $signatureHash = base64_encode(hash_hmac('sha256', $componentString, $secretKey, true));

        return 'HMACSHA256='.$signatureHash;
    }

    /**
     * Build DOKU Non-SNAP authentication headers for an outbound API request.
     *
     * @return array<string, string>
     */
    private function buildRequestHeaders(
        string $clientId,
        string $secretKey,
        string $requestTarget,
        ?string $rawBody = null
    ): array {
        $requestId = (string) Str::uuid();
        $requestTimestamp = now('UTC')->format('Y-m-d\TH:i:s\Z');

        $headers = [
            'Client-Id' => $clientId,
            'Request-Id' => $requestId,
            'Request-Timestamp' => $requestTimestamp,
            'Signature' => $this->generateSignature(
                $clientId,
                $requestId,
                $requestTimestamp,
                $requestTarget,
                $secretKey,
                $rawBody
            ),
        ];

        if ($rawBody !== null) {
            $headers['Content-Type'] = 'application/json';
        }

        return $headers;
    }

    /**
     * Build DOKU line_items only when item totals match order.total_amount exactly (no negative discount lines).
     *
     * @return array<int, array{id: string, name: string, price: int, quantity: int}>|null
     */
    private function buildLineItems(Order $order): ?array
    {
        if ((float) $order->discount_amount > 0) {
            return null;
        }

        $lineItems = [];
        $itemsTotal = 0;

        foreach ($order->items as $item) {
            $unitPrice = (int) round((float) $item->price);
            $quantity = max(1, (int) $item->quantity);
            $productTitle = $item->product !== null ? $item->product->title : 'Produk Digital';
            $variationName = $item->productVariation !== null ? $item->productVariation->name : null;
            $label = $variationName ? $productTitle.' - '.$variationName : $productTitle;

            $lineItems[] = [
                'id' => $item->product_id.'-'.$item->product_variation_id,
                'name' => mb_substr($label, 0, 255),
                'price' => $unitPrice,
                'quantity' => $quantity,
            ];

            $itemsTotal += ($unitPrice * $quantity);
        }

        if ($itemsTotal !== (int) $order->total_amount || $lineItems === []) {
            return null;
        }

        return $lineItems;
    }

    private function getBaseUrl(): string
    {
        return config('services.doku.is_production')
            ? 'https://api.doku.com'
            : 'https://api-sandbox.doku.com';
    }
}
