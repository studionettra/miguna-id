<?php

namespace App\Services;

use App\Models\ExternalAnalyticsSnapshot;
use App\Models\SiteSetting;
use App\Support\SessionSecurity;
use Carbon\CarbonImmutable;
use Google\Client;
use Google\Service\AnalyticsData;
use Google\Service\AnalyticsData\DateRange;
use Google\Service\AnalyticsData\Dimension;
use Google\Service\AnalyticsData\Metric;
use Google\Service\AnalyticsData\MetricOrderBy;
use Google\Service\AnalyticsData\OrderBy;
use Google\Service\AnalyticsData\RunReportRequest;
use Google\Service\SearchConsole;
use Google\Service\SearchConsole\SearchAnalyticsQueryRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class GoogleInsightsService
{
    /**
     * @var array<int, string>
     */
    public const SCOPES = [
        'https://www.googleapis.com/auth/analytics.readonly',
        'https://www.googleapis.com/auth/webmasters.readonly',
    ];

    /**
     * @var array<string, int>
     */
    public const SYNC_RANGES = [
        '7d' => 7,
        '30d' => 30,
        '90d' => 90,
    ];

    public const REFRESH_TOKEN_KEY = 'google_insights_refresh_token';

    public const LAST_SYNCED_KEY = 'google_insights_last_synced_at';

    public const LAST_ERROR_KEY = 'google_insights_last_error';

    public function __construct(
        private readonly ?SearchConsole $searchConsole = null,
        private readonly ?AnalyticsData $analyticsData = null,
    ) {}

    /**
     * @return array{
     *     oauth_configured: bool,
     *     connected: bool,
     *     ga4_property_id: string,
     *     has_env_ga4_property_id: bool,
     *     gsc_site_url: string,
     *     has_env_gsc_site_url: bool,
     *     last_synced_at: ?string,
     *     last_error: ?string
     * }
     */
    public function getConfig(): array
    {
        $hasSettings = Schema::hasTable('site_settings');
        $oauthConfigured = filled(config('services.google.client_id')) && filled(config('services.google.client_secret'));
        $connected = $hasSettings && SiteSetting::getSecret(self::REFRESH_TOKEN_KEY, '') !== '';

        $dbPropertyId = $hasSettings ? trim((string) (SiteSetting::get('ga4_property_id', '') ?: '')) : '';
        $envPropertyId = trim((string) (config('services.ga4.property_id') ?? ''));

        $dbSiteUrl = $hasSettings ? trim((string) (SiteSetting::get('gsc_site_url', '') ?: '')) : '';
        $envSiteUrl = trim((string) (config('services.gsc.site_url') ?? ''));

        return [
            'oauth_configured' => $oauthConfigured,
            'connected' => $connected,
            'ga4_property_id' => $dbPropertyId !== '' ? $dbPropertyId : $envPropertyId,
            'has_env_ga4_property_id' => $envPropertyId !== '',
            'gsc_site_url' => $dbSiteUrl !== '' ? $dbSiteUrl : $envSiteUrl,
            'has_env_gsc_site_url' => $envSiteUrl !== '',
            'last_synced_at' => $hasSettings ? (SiteSetting::get(self::LAST_SYNCED_KEY) ?: null) : null,
            'last_error' => $hasSettings ? (SiteSetting::get(self::LAST_ERROR_KEY) ?: null) : null,
        ];
    }

    public function isConnected(): bool
    {
        if ($this->searchConsole !== null || $this->analyticsData !== null) {
            return true;
        }

        $config = $this->getConfig();

        return $config['oauth_configured'] && $config['connected'];
    }

    public function buildAuthorizationUrl(string $redirectUri, string $state): string
    {
        $client = new Client;
        $client->setClientId((string) config('services.google.client_id'));
        $client->setClientSecret((string) config('services.google.client_secret'));
        $client->setRedirectUri($redirectUri);
        $client->setAccessType('offline');
        $client->setPrompt('consent');
        $client->setState($state);
        foreach (self::SCOPES as $scope) {
            $client->addScope($scope);
        }

        return $client->createAuthUrl();
    }

    public function exchangeCode(string $code, string $redirectUri): bool
    {
        $client = new Client;
        $client->setClientId((string) config('services.google.client_id'));
        $client->setClientSecret((string) config('services.google.client_secret'));
        $client->setRedirectUri($redirectUri);

        $token = $client->fetchAccessTokenWithAuthCode($code);
        if (isset($token['error'])) {
            Log::warning('Google Insights OAuth token exchange failed', ['error' => $token['error']]);

            return false;
        }

        $refreshToken = trim((string) ($token['refresh_token'] ?? ''));
        if ($refreshToken !== '') {
            SiteSetting::setSecret(self::REFRESH_TOKEN_KEY, $refreshToken, 'analytics');
        }

        return SiteSetting::getSecret(self::REFRESH_TOKEN_KEY, '') !== '';
    }

    public function disconnect(): void
    {
        SiteSetting::forget(self::REFRESH_TOKEN_KEY);
        SiteSetting::forget(self::LAST_SYNCED_KEY);
        SiteSetting::forget(self::LAST_ERROR_KEY);

        if (Schema::hasTable('external_analytics_snapshots')) {
            ExternalAnalyticsSnapshot::query()->delete();
        }
    }

    /**
     * Synchronize all standard ranges (7d, 30d, 90d) for both GSC and GA4.
     *
     * @return array{gsc_synced: int, ga4_synced: int, errors: array<int, string>}
     */
    public function syncAllRanges(): array
    {
        $gscSynced = 0;
        $ga4Synced = 0;
        $errors = [];

        foreach (array_keys(self::SYNC_RANGES) as $rangeKey) {
            $result = $this->syncRange($rangeKey);
            if ($result['gsc']) {
                $gscSynced++;
            }
            if ($result['ga4']) {
                $ga4Synced++;
            }
            foreach ($result['errors'] as $error) {
                if (! in_array($error, $errors, true)) {
                    $errors[] = $error;
                }
            }
        }

        if (Schema::hasTable('site_settings')) {
            if ($gscSynced > 0 || $ga4Synced > 0) {
                SiteSetting::set(self::LAST_SYNCED_KEY, now()->toIso8601String(), 'analytics');
            }
            SiteSetting::set(
                self::LAST_ERROR_KEY,
                $errors !== [] ? implode(' | ', $errors) : '',
                'analytics'
            );
        }

        return [
            'gsc_synced' => $gscSynced,
            'ga4_synced' => $ga4Synced,
            'errors' => $errors,
        ];
    }

    /**
     * Synchronize a single date range snapshot into external_analytics_snapshots.
     *
     * @return array{gsc: bool, ga4: bool, errors: array<int, string>}
     */
    public function syncRange(string $rangeKey = '30d'): array
    {
        $days = self::SYNC_RANGES[$rangeKey] ?? 30;
        $normalizedRange = array_key_exists($rangeKey, self::SYNC_RANGES) ? $rangeKey : '30d';
        $config = $this->getConfig();
        $errors = [];
        $gscOk = false;
        $ga4Ok = false;

        if ($config['gsc_site_url'] !== '') {
            try {
                $gscClient = $this->resolveSearchConsoleClient();
                if ($gscClient !== null) {
                    $payload = $this->fetchGscData($gscClient, $config['gsc_site_url'], $days);
                    $this->storeSnapshot('gsc', $normalizedRange, $payload, null);
                    $gscOk = true;
                }
            } catch (\Throwable $e) {
                $sanitized = SessionSecurity::sanitizeErrorMessage($e->getMessage());
                Log::warning('Google Search Console sync failed', [
                    'range' => $normalizedRange,
                    'error' => $sanitized,
                ]);
                $friendly = 'Gagal memperbarui data Pencarian Google. Periksa alamat situs dan izin akun Google Anda.';
                $this->recordSnapshotError('gsc', $normalizedRange, $friendly);
                $errors[] = $friendly;
            }
        }

        if ($config['ga4_property_id'] !== '') {
            try {
                $ga4Client = $this->resolveAnalyticsDataClient();
                if ($ga4Client !== null) {
                    $payload = $this->fetchGa4Data($ga4Client, $config['ga4_property_id'], $days);
                    $this->storeSnapshot('ga4', $normalizedRange, $payload, null);
                    $ga4Ok = true;
                }
            } catch (\Throwable $e) {
                $sanitized = SessionSecurity::sanitizeErrorMessage($e->getMessage());
                Log::warning('Google Analytics sync failed', [
                    'range' => $normalizedRange,
                    'error' => $sanitized,
                ]);
                $friendly = 'Gagal memperbarui data Profil Pengunjung Google Analytics. Periksa ID Properti dan izin akun Google Anda.';
                $this->recordSnapshotError('ga4', $normalizedRange, $friendly);
                $errors[] = $friendly;
            }
        }

        return [
            'gsc' => $gscOk,
            'ga4' => $ga4Ok,
            'errors' => $errors,
        ];
    }

    /**
     * @return array{
     *     summary: array{clicks: int, impressions: int, ctr: float, position: float},
     *     queries: array<int, array{query: string, clicks: int, impressions: int, ctr: float, position: float}>,
     *     pages: array<int, array{page: string, clicks: int, impressions: int, ctr: float, position: float}>,
     *     start_date: string,
     *     end_date: string
     * }
     */
    private function fetchGscData(SearchConsole $service, string $siteUrl, int $days): array
    {
        $endDate = CarbonImmutable::now('Asia/Jakarta')->subDays(2);
        $startDate = $endDate->subDays(max(1, $days - 1));
        $startStr = $startDate->toDateString();
        $endStr = $endDate->toDateString();

        $summaryRequest = new SearchAnalyticsQueryRequest;
        $summaryRequest->setStartDate($startStr);
        $summaryRequest->setEndDate($endStr);
        $summaryResponse = $service->searchanalytics->query($siteUrl, $summaryRequest);
        $summaryRows = $summaryResponse->getRows() ?? [];
        $summaryRow = $summaryRows[0] ?? null;

        $summary = [
            'clicks' => (int) round((float) ($summaryRow?->getClicks() ?? 0)),
            'impressions' => (int) round((float) ($summaryRow?->getImpressions() ?? 0)),
            'ctr' => round(((float) ($summaryRow?->getCtr() ?? 0)) * 100, 1),
            'position' => round((float) ($summaryRow?->getPosition() ?? 0), 1),
        ];

        $queriesRequest = new SearchAnalyticsQueryRequest;
        $queriesRequest->setStartDate($startStr);
        $queriesRequest->setEndDate($endStr);
        $queriesRequest->setDimensions(['query']);
        $queriesRequest->setRowLimit(10);
        $queriesResponse = $service->searchanalytics->query($siteUrl, $queriesRequest);

        $queries = [];
        foreach ($queriesResponse->getRows() ?? [] as $row) {
            $keys = $row->getKeys() ?? [];
            $queries[] = [
                'query' => (string) ($keys[0] ?? ''),
                'clicks' => (int) round((float) $row->getClicks()),
                'impressions' => (int) round((float) $row->getImpressions()),
                'ctr' => round(((float) $row->getCtr()) * 100, 1),
                'position' => round((float) $row->getPosition(), 1),
            ];
        }

        $pagesRequest = new SearchAnalyticsQueryRequest;
        $pagesRequest->setStartDate($startStr);
        $pagesRequest->setEndDate($endStr);
        $pagesRequest->setDimensions(['page']);
        $pagesRequest->setRowLimit(10);
        $pagesResponse = $service->searchanalytics->query($siteUrl, $pagesRequest);

        $pages = [];
        foreach ($pagesResponse->getRows() ?? [] as $row) {
            $keys = $row->getKeys() ?? [];
            $pages[] = [
                'page' => (string) ($keys[0] ?? ''),
                'clicks' => (int) round((float) $row->getClicks()),
                'impressions' => (int) round((float) $row->getImpressions()),
                'ctr' => round(((float) $row->getCtr()) * 100, 1),
                'position' => round((float) $row->getPosition(), 1),
            ];
        }

        return [
            'summary' => $summary,
            'queries' => $queries,
            'pages' => $pages,
            'start_date' => $startStr,
            'end_date' => $endStr,
        ];
    }

    /**
     * Fetch only audience context (devices and top cities) to avoid duplicating server-side product funnel metrics.
     *
     * @return array{
     *     devices: array<int, array{device: string, label: string, active_users: int, sessions: int, share: float}>,
     *     cities: array<int, array{city: string, active_users: int, sessions: int}>,
     *     start_date: string,
     *     end_date: string
     * }
     */
    private function fetchGa4Data(AnalyticsData $service, string $propertyId, int $days): array
    {
        $endDate = CarbonImmutable::now('Asia/Jakarta');
        $startDate = $endDate->subDays(max(1, $days - 1));
        $startStr = $startDate->toDateString();
        $endStr = $endDate->toDateString();
        $propertyResource = 'properties/'.ltrim($propertyId, '/');

        $dateRange = new DateRange;
        $dateRange->setStartDate($startStr);
        $dateRange->setEndDate($endStr);

        $activeUsersMetric = new Metric;
        $activeUsersMetric->setName('activeUsers');

        $sessionsMetric = new Metric;
        $sessionsMetric->setName('sessions');

        $deviceDim = new Dimension;
        $deviceDim->setName('deviceCategory');

        $deviceRequest = new RunReportRequest;
        $deviceRequest->setDateRanges([$dateRange]);
        $deviceRequest->setDimensions([$deviceDim]);
        $deviceRequest->setMetrics([$activeUsersMetric, $sessionsMetric]);

        $deviceResponse = $service->properties->runReport($propertyResource, $deviceRequest);
        $rawDevices = [];
        $totalDeviceUsers = 0;

        foreach ($deviceResponse->getRows() ?? [] as $row) {
            $dimValues = $row->getDimensionValues() ?? [];
            $metricValues = $row->getMetricValues() ?? [];
            $rawKey = strtolower(trim((string) ($dimValues[0]?->getValue() ?? 'other')));
            $users = (int) ($metricValues[0]?->getValue() ?? 0);
            $sessions = (int) ($metricValues[1]?->getValue() ?? 0);
            $totalDeviceUsers += $users;

            $rawDevices[] = [
                'device' => $rawKey,
                'label' => match ($rawKey) {
                    'mobile' => 'HP',
                    'desktop' => 'Desktop',
                    'tablet' => 'Tablet',
                    default => 'Lainnya',
                },
                'active_users' => $users,
                'sessions' => $sessions,
            ];
        }

        $devices = array_map(static function (array $row) use ($totalDeviceUsers): array {
            return [
                ...$row,
                'share' => $totalDeviceUsers > 0 ? round(($row['active_users'] / $totalDeviceUsers) * 100, 1) : 0.0,
            ];
        }, $rawDevices);

        $cityDim = new Dimension;
        $cityDim->setName('city');

        $metricOrder = new MetricOrderBy;
        $metricOrder->setMetricName('activeUsers');

        $orderBy = new OrderBy;
        $orderBy->setDesc(true);
        $orderBy->setMetric($metricOrder);

        $cityRequest = new RunReportRequest;
        $cityRequest->setDateRanges([$dateRange]);
        $cityRequest->setDimensions([$cityDim]);
        $cityRequest->setMetrics([$activeUsersMetric, $sessionsMetric]);
        $cityRequest->setOrderBys([$orderBy]);
        $cityRequest->setLimit('15');

        $cityResponse = $service->properties->runReport($propertyResource, $cityRequest);
        $cities = [];
        foreach ($cityResponse->getRows() ?? [] as $row) {
            $dimValues = $row->getDimensionValues() ?? [];
            $metricValues = $row->getMetricValues() ?? [];
            $cityName = trim((string) ($dimValues[0]?->getValue() ?? ''));
            if ($cityName === '' || strtolower($cityName) === '(not set)') {
                continue;
            }

            $cities[] = [
                'city' => $cityName,
                'active_users' => (int) ($metricValues[0]?->getValue() ?? 0),
                'sessions' => (int) ($metricValues[1]?->getValue() ?? 0),
            ];

            if (count($cities) >= 10) {
                break;
            }
        }

        return [
            'devices' => $devices,
            'cities' => $cities,
            'start_date' => $startStr,
            'end_date' => $endStr,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function storeSnapshot(string $provider, string $rangeKey, array $payload, ?string $error): void
    {
        if (! Schema::hasTable('external_analytics_snapshots')) {
            return;
        }

        ExternalAnalyticsSnapshot::updateOrCreate(
            ['provider' => $provider, 'range_key' => $rangeKey],
            [
                'payload' => $payload,
                'synced_at' => now(),
                'last_error' => $error,
            ]
        );
    }

    private function recordSnapshotError(string $provider, string $rangeKey, string $error): void
    {
        if (! Schema::hasTable('external_analytics_snapshots')) {
            return;
        }

        $existing = ExternalAnalyticsSnapshot::query()
            ->where('provider', $provider)
            ->where('range_key', $rangeKey)
            ->first();

        if ($existing) {
            $existing->update(['last_error' => $error]);

            return;
        }

        ExternalAnalyticsSnapshot::create([
            'provider' => $provider,
            'range_key' => $rangeKey,
            'payload' => [],
            'synced_at' => null,
            'last_error' => $error,
        ]);
    }

    private function buildAuthorizedClient(): ?Client
    {
        $clientId = trim((string) config('services.google.client_id'));
        $clientSecret = trim((string) config('services.google.client_secret'));
        $refreshToken = SiteSetting::getSecret(self::REFRESH_TOKEN_KEY, '');

        if ($clientId === '' || $clientSecret === '' || $refreshToken === '') {
            return null;
        }

        $client = new Client;
        $client->setClientId($clientId);
        $client->setClientSecret($clientSecret);
        $client->refreshToken($refreshToken);

        return $client;
    }

    private function resolveSearchConsoleClient(): ?SearchConsole
    {
        if ($this->searchConsole !== null) {
            return $this->searchConsole;
        }

        $client = $this->buildAuthorizedClient();

        return $client ? new SearchConsole($client) : null;
    }

    private function resolveAnalyticsDataClient(): ?AnalyticsData
    {
        if ($this->analyticsData !== null) {
            return $this->analyticsData;
        }

        $client = $this->buildAuthorizedClient();

        return $client ? new AnalyticsData($client) : null;
    }
}
