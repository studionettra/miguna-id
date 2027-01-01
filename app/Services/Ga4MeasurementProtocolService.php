<?php

namespace App\Services;

use App\Models\Order;
use App\Models\SiteSetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class Ga4MeasurementProtocolService
{
    public function getMeasurementId(): string
    {
        $fromDb = Schema::hasTable('site_settings')
            ? trim((string) (SiteSetting::get('ga4_measurement_id', '') ?: ''))
            : '';

        if ($fromDb !== '') {
            return strtoupper($fromDb);
        }

        return strtoupper(trim((string) (config('services.ga4.measurement_id') ?? '')));
    }

    public function getApiSecret(): string
    {
        $fromDb = Schema::hasTable('site_settings')
            ? SiteSetting::getSecret('ga4_api_secret', '')
            : '';

        if ($fromDb !== '') {
            return $fromDb;
        }

        return trim((string) (config('services.ga4.api_secret') ?? ''));
    }

    public function isEnabled(): bool
    {
        if ($this->getMeasurementId() === '' || $this->getApiSecret() === '') {
            return false;
        }

        if (Schema::hasTable('site_settings')) {
            $settingValue = SiteSetting::get('ga4_mp_enabled');
            if ($settingValue !== null && $settingValue !== '') {
                return filter_var($settingValue, FILTER_VALIDATE_BOOLEAN);
            }
        }

        return filled(config('services.ga4.measurement_id')) && filled(config('services.ga4.api_secret'));
    }

    /**
     * Send a purchase event to Google Analytics 4 for a paid order when user consent was granted.
     */
    public function sendPurchaseForOrder(Order $order): bool
    {
        if (! $this->isEnabled()) {
            return false;
        }

        if ($order->status !== 'paid' || ! $order->meta_consent_granted || $order->ga4_purchase_sent_at !== null) {
            return false;
        }

        $order->loadMissing(['items.product', 'items.productVariation']);

        $measurementId = $this->getMeasurementId();
        $apiSecret = $this->getApiSecret();
        $endpoint = 'https://www.google-analytics.com/mp/collect?'.http_build_query([
            'measurement_id' => $measurementId,
            'api_secret' => $apiSecret,
        ]);

        $payload = $this->buildPurchasePayload($order);

        $response = Http::timeout(10)
            ->acceptJson()
            ->post($endpoint, $payload);

        if (! $response->successful()) {
            Log::warning('GA4 Measurement Protocol request failed', [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            $response->throw();
        }

        $order->forceFill([
            'ga4_purchase_sent_at' => now(),
        ])->save();

        return true;
    }

    /**
     * Validate credentials and payload format against Google Analytics debug endpoint.
     *
     * @return array{success: bool, message: string}
     */
    public function sendTestEvent(?string $measurementIdOverride = null, ?string $apiSecretOverride = null): array
    {
        $measurementId = strtoupper(trim((string) ($measurementIdOverride ?: $this->getMeasurementId())));
        $apiSecret = trim((string) ($apiSecretOverride ?: $this->getApiSecret()));

        if ($measurementId === '') {
            return [
                'success' => false,
                'message' => 'ID Pengukuran Google Analytics belum diisi.',
            ];
        }

        if (preg_match('/^G-[A-Z0-9]+$/i', $measurementId) !== 1) {
            return [
                'success' => false,
                'message' => 'Format ID Pengukuran tidak valid. Gunakan format seperti G-XXXXXXXXXX.',
            ];
        }

        if ($apiSecret === '') {
            return [
                'success' => false,
                'message' => 'Kode Akses Google Analytics belum diisi.',
            ];
        }

        $endpoint = 'https://www.google-analytics.com/debug/mp/collect?'.http_build_query([
            'measurement_id' => $measurementId,
            'api_secret' => $apiSecret,
        ]);

        $payload = [
            'client_id' => 'miguna.test.'.now()->timestamp,
            'events' => [
                [
                    'name' => 'purchase',
                    'params' => [
                        'transaction_id' => 'TEST-'.now()->format('YmdHis'),
                        'currency' => 'IDR',
                        'value' => 1000,
                        'items' => [
                            [
                                'item_id' => 'test-product',
                                'item_name' => 'Uji Koneksi Miguna',
                                'price' => 1000,
                                'quantity' => 1,
                            ],
                        ],
                    ],
                ],
            ],
        ];

        try {
            $response = Http::timeout(10)
                ->acceptJson()
                ->post($endpoint, $payload);

            if (! $response->successful()) {
                return [
                    'success' => false,
                    'message' => 'Gagal menghubungi Google Analytics. Periksa kembali ID Pengukuran dan Kode Akses Google Analytics.',
                ];
            }

            $validationMessages = $response->json('validationMessages');
            if (is_array($validationMessages) && count($validationMessages) > 0) {
                $firstDescription = (string) ($validationMessages[0]['description'] ?? 'Format data belum sesuai.');

                return [
                    'success' => false,
                    'message' => 'Validasi Google Analytics belum lolos: '.$firstDescription,
                ];
            }

            return [
                'success' => true,
                'message' => 'Koneksi laporan transaksi Google Analytics valid dan siap digunakan.',
            ];
        } catch (\Throwable) {
            return [
                'success' => false,
                'message' => 'Tidak dapat terhubung ke Google Analytics saat ini. Silakan coba beberapa saat lagi.',
            ];
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function buildPurchasePayload(Order $order): array
    {
        $clientId = trim((string) ($order->ga_client_id ?? ''));
        if ($clientId === '') {
            $clientId = 'miguna.'.$order->id.'.'.abs(crc32($order->order_number));
        }

        $items = $order->items->map(static function ($item): array {
            $entry = [
                'item_id' => (string) ($item->product->slug ?? $item->product_id),
                'item_name' => (string) ($item->product->title ?? 'Produk Digital'),
                'price' => round((float) $item->price, 2),
                'quantity' => max(1, (int) $item->quantity),
            ];

            $variantName = trim((string) ($item->productVariation->name ?? ''));
            if ($variantName !== '') {
                $entry['item_variant'] = $variantName;
            }

            return $entry;
        })->values()->all();

        $params = [
            'transaction_id' => $order->order_number,
            'currency' => 'IDR',
            'value' => round((float) $order->total_amount, 2),
            'items' => $items,
        ];

        if (filled($order->coupon_code)) {
            $params['coupon'] = (string) $order->coupon_code;
        }

        if (filled($order->utm_source)) {
            $params['campaign_source'] = (string) $order->utm_source;
        }

        if (filled($order->utm_medium)) {
            $params['campaign_medium'] = (string) $order->utm_medium;
        }

        if (filled($order->utm_campaign)) {
            $params['campaign_name'] = (string) $order->utm_campaign;
        }

        $paidTimestamp = $order->paid_at ? $order->paid_at->getTimestamp() : now()->getTimestamp();
        $isFreeOrder = (float) $order->total_amount <= 0;

        return [
            'client_id' => $clientId,
            'timestamp_micros' => (string) ($paidTimestamp * 1000000),
            'events' => [
                [
                    'name' => $isFreeOrder ? 'generate_lead' : 'purchase',
                    'params' => $params,
                ],
            ],
        ];
    }
}
