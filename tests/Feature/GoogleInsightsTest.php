<?php

use App\Models\ExternalAnalyticsSnapshot;
use App\Models\Order;
use App\Models\ShareLink;
use App\Models\ShareLinkClick;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\GoogleInsightsService;
use Google\Service\AnalyticsData;
use Google\Service\AnalyticsData\DimensionValue;
use Google\Service\AnalyticsData\MetricValue;
use Google\Service\AnalyticsData\Resource\Properties as AnalyticsProperties;
use Google\Service\AnalyticsData\Row as GaRow;
use Google\Service\AnalyticsData\RunReportResponse;
use Google\Service\SearchConsole;
use Google\Service\SearchConsole\ApiDataRow;
use Google\Service\SearchConsole\Resource\Searchanalytics;
use Google\Service\SearchConsole\SearchAnalyticsQueryResponse;
use Inertia\Testing\AssertableInertia as Assert;

test('google insights service syncs gsc and ga4 snapshots cleanly', function () {
    SiteSetting::set('gsc_site_url', 'sc-domain:miguna.id', 'analytics');
    SiteSetting::set('ga4_property_id', '123456789', 'analytics');

    $gscRow = new ApiDataRow;
    $gscRow->setKeys(['worksheet anak']);
    $gscRow->setClicks(12);
    $gscRow->setImpressions(200);
    $gscRow->setCtr(0.06);
    $gscRow->setPosition(4.5);

    $gscResponse = new SearchAnalyticsQueryResponse;
    $gscResponse->setRows([$gscRow]);

    $searchAnalyticsResource = Mockery::mock(Searchanalytics::class);
    $searchAnalyticsResource->shouldReceive('query')->andReturn($gscResponse);

    $searchConsoleMock = Mockery::mock(SearchConsole::class);
    $searchConsoleMock->searchanalytics = $searchAnalyticsResource;

    $deviceDim = new DimensionValue;
    $deviceDim->setValue('mobile');
    $deviceUsers = new MetricValue;
    $deviceUsers->setValue('20');
    $deviceSessions = new MetricValue;
    $deviceSessions->setValue('25');
    $deviceRow = new GaRow;
    $deviceRow->setDimensionValues([$deviceDim]);
    $deviceRow->setMetricValues([$deviceUsers, $deviceSessions]);

    $deviceResponse = new RunReportResponse;
    $deviceResponse->setRows([$deviceRow]);

    $cityDim = new DimensionValue;
    $cityDim->setValue('Jakarta');
    $cityUsers = new MetricValue;
    $cityUsers->setValue('15');
    $citySessions = new MetricValue;
    $citySessions->setValue('18');
    $cityRow = new GaRow;
    $cityRow->setDimensionValues([$cityDim]);
    $cityRow->setMetricValues([$cityUsers, $citySessions]);

    $cityResponse = new RunReportResponse;
    $cityResponse->setRows([$cityRow]);

    $propertiesResource = Mockery::mock(AnalyticsProperties::class);
    $propertiesResource->shouldReceive('runReport')->andReturn($deviceResponse, $cityResponse);

    $analyticsDataMock = Mockery::mock(AnalyticsData::class);
    $analyticsDataMock->properties = $propertiesResource;

    $service = new GoogleInsightsService($searchConsoleMock, $analyticsDataMock);
    $result = $service->syncRange('30d');

    expect($result['errors'])->toBeEmpty()
        ->and($result['gsc'])->toBeTrue()
        ->and($result['ga4'])->toBeTrue();

    $gscSnapshot = ExternalAnalyticsSnapshot::query()
        ->where('provider', 'gsc')
        ->where('range_key', '30d')
        ->firstOrFail();
    expect($gscSnapshot->payload['summary']['clicks'])->toBe(12)
        ->and($gscSnapshot->payload['queries'][0]['query'])->toBe('worksheet anak');

    $ga4Snapshot = ExternalAnalyticsSnapshot::query()
        ->where('provider', 'ga4')
        ->where('range_key', '30d')
        ->firstOrFail();
    expect($ga4Snapshot->payload['devices'][0]['label'])->toBe('HP')
        ->and($ga4Snapshot->payload['cities'][0]['city'])->toBe('Jakarta');
});

test('admin analytics marketing_seo tab renders internal share stats and google snapshots', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $link = ShareLink::create([
        'code' => 'wa-test',
        'name' => 'Grup WA Promo',
        'target_type' => 'home',
        'target_url' => '/',
        'platform' => 'whatsapp',
        'placement' => 'grup_wa',
        'clicks_count' => 1,
        'unique_clicks_count' => 1,
        'is_active' => true,
    ]);
    ShareLinkClick::create([
        'share_link_id' => $link->id,
        'visitor_hash' => hash('sha256', 'visitor-1'),
        'created_at' => now(),
    ]);
    Order::factory()->create([
        'status' => 'paid',
        'paid_at' => now(),
        'total_amount' => 125000,
        'share_link_id' => $link->id,
        'utm_source' => 'whatsapp',
        'utm_medium' => 'grup_wa',
        'utm_campaign' => 'wa-test',
    ]);

    ExternalAnalyticsSnapshot::create([
        'provider' => 'gsc',
        'range_key' => '30d',
        'payload' => [
            'summary' => ['clicks' => 25, 'impressions' => 500, 'ctr' => 5.0, 'position' => 6.2],
            'queries' => [['query' => 'motocare pro', 'clicks' => 10, 'impressions' => 100, 'ctr' => 10.0, 'position' => 2.1]],
            'pages' => [],
        ],
        'synced_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get('/admin/analytics?tab=marketing_seo&range=30d')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Analytics/Index')
            ->where('tab', 'marketing_seo')
            ->where('marketingSeoAnalytics.summary.total_clicks', 1)
            ->where('marketingSeoAnalytics.summary.attributed_paid_orders', 1)
            ->where('marketingSeoAnalytics.summary.attributed_revenue', 125000)
            ->where('marketingSeoAnalytics.google_insights.gsc.data.summary.clicks', 25)
        );
});

test('google insights settings endpoints enforce manage-settings permission', function () {
    $editor = User::factory()->create(['role' => 'content_editor']);
    $this->actingAs($editor)->get('/admin/settings/google-insights/connect')->assertForbidden();
    $this->actingAs($editor)->post('/admin/settings/google-insights/sync')->assertForbidden();
    $this->actingAs($editor)->delete('/admin/settings/google-insights/disconnect')->assertForbidden();
});
