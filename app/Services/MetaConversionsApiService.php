<?php

namespace App\Services;

use App\Models\Order;
use App\Models\SiteSetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class MetaConversionsApiService
{
    public function getPixelId(): string
    {
        $fromDb = Schema::hasTable('site_settings')
            ? trim((string) (SiteSetting::get('meta_pixel_id', '') ?: ''))
            : '';

        if ($fromDb !== '') {
            return $fromDb;
        }

        return trim((string) (config('services.meta.pixel_id') ?? ''));
    }

    public function getAccessToken(): string
    {
        $fromDb = Schema::hasTable('site_settings')
            ? SiteSetting::getSecret('meta_capi_access_token', '')
            : '';

        if ($fromDb !== '') {
            return $fromDb;
        }

        return trim((string) (config('services.meta.capi_access_token') ?? ''));
    }

    public function getTestEventCode(): string
    {
        $fromDb = Schema::hasTable('site_settings')
            ? trim((string) (SiteSetting::get('meta_test_event_code', '') ?: ''))
            : '';

        if ($fromDb !== '') {
            return $fromDb;
        }

        return trim((string) (config('services.meta.test_event_code') ?? ''));
    }

    public function isEnabled(): bool
    {
        if ($this->getPixelId() === '' || $this->getAccessToken() === '') {
            return false;
        }

        if (Schema::hasTable('site_settings')) {
            $settingValue = SiteSetting::get('meta_capi_enabled');
            if ($settingValue !== null && $settingValue !== '') {
                return filter_var($settingValue, FILTER_VALIDATE_BOOLEAN);
            }
        }

        return filled(config('services.meta.pixel_id')) && filled(config('services.meta.capi_access_token'));
    }

    /**
     * Send a Purchase or Lead conversion event for a paid order when user consent was granted.
     */
    public function sendConversionForOrder(Order $order): bool
    {
        if (! $this->isEnabled()) {
            return false;
        }

        if ($order->status !== 'paid' || ! $order->meta_consent_granted || $order->meta_capi_sent_at !== null) {
            return false;
        }

        $order->loadMissing(['items.product', 'items.productVariation']);

        $isFreeOrder = (float) $order->total_amount <= 0;
        $eventName = $isFreeOrder ? 'Lead' : 'Purchase';
        $pixelId = $this->getPixelId();
        $accessToken = $this->getAccessToken();
        $graphVersion = trim((string) config('services.meta.graph_version', 'v21.0')) ?: 'v21.0';
        $endpoint = "https://graph.facebook.com/{$graphVersion}/{$pixelId}/events";

        $eventData = [
            'event_name' => $eventName,
            'event_time' => $order->paid_at ? $order->paid_at->timestamp : now()->timestamp,
            'event_id' => 'order_'.$order->order_number,
            'action_source' => 'website',
            'event_source_url' => $order->access_token
                ? route('checkout.status', ['order' => $order->id, 'token' => $order->access_token])
                : route('checkout.status', ['order' => $order->id]),
            'user_data' => $this->buildUserData($order),
            'custom_data' => $this->buildCustomData($order, $isFreeOrder),
        ];

        $payload = [
            'data' => [$eventData],
        ];

        $testEventCode = $this->getTestEventCode();
        if ($testEventCode !== '') {
            $payload['test_event_code'] = $testEventCode;
        }

        $response = Http::timeout(10)
            ->acceptJson()
            ->withQueryParameters(['access_token' => $accessToken])
            ->post($endpoint, $payload);

        if (! $response->successful()) {
            Log::warning('Meta Conversions API request failed', [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'event_name' => $eventName,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            $response->throw();
        }

        $order->forceFill([
            'meta_capi_sent_at' => now(),
        ])->save();

        return true;
    }

    /**
     * Send a lightweight test event to verify Pixel ID, Access Token, and Test Event Code configuration.
     *
     * @return array{success: bool, message: string}
     */
    public function sendTestEvent(
        ?string $pixelIdOverride = null,
        ?string $accessTokenOverride = null,
        ?string $testEventCodeOverride = null,
        ?string $sourceUrl = null,
        ?string $clientIp = null,
        ?string $userAgent = null,
    ): array {
        $pixelId = trim((string) ($pixelIdOverride ?: $this->getPixelId()));
        $accessToken = trim((string) ($accessTokenOverride ?: $this->getAccessToken()));
        $testEventCode = trim((string) ($testEventCodeOverride ?: $this->getTestEventCode()));

        if ($pixelId === '') {
            return [
                'success' => false,
                'message' => 'Meta Pixel ID belum diisi.',
            ];
        }

        if ($accessToken === '') {
            return [
                'success' => false,
                'message' => 'Meta CAPI Access Token belum diatur.',
            ];
        }

        if ($testEventCode === '') {
            return [
                'success' => false,
                'message' => 'Isi Meta Test Event Code terlebih dahulu agar event uji coba tidak masuk ke data produksi.',
            ];
        }

        $graphVersion = trim((string) config('services.meta.graph_version', 'v21.0')) ?: 'v21.0';
        $endpoint = "https://graph.facebook.com/{$graphVersion}/{$pixelId}/events";

        $userData = [
            'external_id' => [hash('sha256', 'admin_test_event')],
        ];
        if (is_string($clientIp) && $clientIp !== '') {
            $userData['client_ip_address'] = $clientIp;
        }
        if (is_string($userAgent) && $userAgent !== '') {
            $userData['client_user_agent'] = Str::limit($userAgent, 1000, '');
        }

        $payload = [
            'data' => [[
                'event_name' => 'PageView',
                'event_time' => now()->timestamp,
                'event_id' => 'admin_test_'.Str::uuid()->toString(),
                'action_source' => 'website',
                'event_source_url' => $sourceUrl ?: url('/'),
                'user_data' => $userData,
            ]],
            'test_event_code' => $testEventCode,
        ];

        try {
            $response = Http::timeout(10)
                ->acceptJson()
                ->withQueryParameters(['access_token' => $accessToken])
                ->post($endpoint, $payload);

            $data = $response->json();

            if (! $response->successful()) {
                $errorMessage = $data['error']['message'] ?? ('HTTP '.$response->status());
                Log::warning('Meta CAPI test event failed', [
                    'pixel_id' => $pixelId,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return [
                    'success' => false,
                    'message' => "Pengujian Meta CAPI gagal: {$errorMessage}",
                ];
            }

            $received = (int) ($data['events_received'] ?? 0);

            return [
                'success' => true,
                'message' => "Event uji coba Meta CAPI berhasil diterima ({$received} event). Periksa tab Test Events di Meta Events Manager dengan kode {$testEventCode}.",
            ];
        } catch (\Throwable $e) {
            Log::error('Meta CAPI test event exception', [
                'pixel_id' => $pixelId,
                'error' => $e->getMessage(),
            ]);

            return [
                'success' => false,
                'message' => 'Koneksi ke Meta Graph API gagal: '.$e->getMessage(),
            ];
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function buildUserData(Order $order): array
    {
        $userData = [];

        $email = mb_strtolower(trim((string) $order->customer_email));
        if ($email !== '') {
            $userData['em'] = [hash('sha256', $email)];
        }

        $phone = $this->normalizePhone((string) $order->customer_phone);
        if ($phone !== '') {
            $userData['ph'] = [hash('sha256', $phone)];
        }

        $fullName = trim((string) $order->customer_name);
        if ($fullName !== '') {
            $parts = preg_split('/\s+/', $fullName) ?: [];
            if (! empty($parts[0])) {
                $userData['fn'] = [hash('sha256', mb_strtolower($parts[0]))];
            }
            if (count($parts) > 1) {
                $lastName = implode(' ', array_slice($parts, 1));
                $userData['ln'] = [hash('sha256', mb_strtolower($lastName))];
            }
        }

        $externalIdentifier = $order->user_id ? (string) $order->user_id : $email;
        if ($externalIdentifier !== '') {
            $userData['external_id'] = [hash('sha256', $externalIdentifier)];
        }

        if (is_string($order->meta_fbp) && $order->meta_fbp !== '') {
            $userData['fbp'] = $order->meta_fbp;
        }

        if (is_string($order->meta_fbc) && $order->meta_fbc !== '') {
            $userData['fbc'] = $order->meta_fbc;
        }

        if (is_string($order->meta_client_ip) && $order->meta_client_ip !== '') {
            $userData['client_ip_address'] = $order->meta_client_ip;
        }

        if (is_string($order->meta_user_agent) && $order->meta_user_agent !== '') {
            $userData['client_user_agent'] = $order->meta_user_agent;
        }

        return $userData;
    }

    /**
     * @return array<string, mixed>
     */
    private function buildCustomData(Order $order, bool $isFreeOrder): array
    {
        $contentIds = [];
        $contents = [];
        $numItems = 0;

        foreach ($order->items as $item) {
            $contentId = (string) ($item->product?->slug ?: $item->product_id);
            $quantity = max(1, (int) ($item->quantity ?: 1));
            $contentIds[] = $contentId;
            $contents[] = [
                'id' => $contentId,
                'quantity' => $quantity,
                'item_price' => (float) $item->price,
            ];
            $numItems += $quantity;
        }

        $customData = [
            'currency' => 'IDR',
            'value' => $isFreeOrder ? 0.0 : (float) $order->total_amount,
            'content_type' => 'product',
            'content_ids' => array_values(array_unique($contentIds)),
            'contents' => $contents,
            'num_items' => $numItems,
            'order_id' => $order->order_number,
        ];

        if ($isFreeOrder && $order->items->isNotEmpty()) {
            $customData['content_name'] = (string) ($order->items->first()?->product?->title ?? 'Produk Gratis');
        }

        return $customData;
    }

    private function normalizePhone(string $rawPhone): string
    {
        $digits = preg_replace('/\D+/', '', $rawPhone) ?? '';
        if ($digits === '') {
            return '';
        }

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        return $digits;
    }
}
