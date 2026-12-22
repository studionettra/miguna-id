<?php

use App\Models\AdminAuditLog;
use App\Models\SiteSetting;
use App\Models\User;
use App\Support\MaintenanceMode;

test('public storefront, registration, google oauth, and sitemap return 503 with anti-cdn-cache headers when maintenance mode is active', function () {
    config()->set('services.gtm.id', 'GTM-TEST999');
    config()->set('services.meta.pixel_id', '1234567890');

    MaintenanceMode::enable(
        title: 'Segera Hadir di Miguna',
        message: 'Kami sedang mempersiapkan peluncuran resmi.',
        eta: '2026-12-27T00:00',
    );

    $blockedRoutes = [
        '/',
        '/products',
        '/bundles',
        '/articles',
        '/cart',
        '/wishlist',
        '/track-order',
        '/register',
        '/auth/google/redirect',
    ];

    foreach ($blockedRoutes as $path) {
        $response = $this->get($path);

        $response->assertStatus(503)
            ->assertHeader('Retry-After')
            ->assertHeader('Pragma', 'no-cache')
            ->assertSee('Segera Hadir di Miguna')
            ->assertSee('Kami sedang mempersiapkan peluncuran resmi.')
            ->assertSee('<meta name="robots" content="noindex, nofollow, noarchive">', false)
            ->assertDontSee('GTM-TEST999', false)
            ->assertDontSee('__MIGUNA_META_PIXEL_ID__', false)
            ->assertDontSee('data-page=', false);

        expect((string) $response->headers->get('Cache-Control'))
            ->toContain('no-store')
            ->toContain('private');
        expect((string) $response->headers->get('Vary'))
            ->toContain('Cookie');
    }

    $sitemap = $this->get('/sitemap.xml');
    $sitemap->assertStatus(503)
        ->assertHeader('Retry-After');
    expect((string) $sitemap->headers->get('Cache-Control'))->toContain('no-store');

    $robots = $this->get('/robots.txt');
    $robots->assertOk()
        ->assertSee("User-agent: *\nDisallow: /", false)
        ->assertDontSee('Sitemap:', false);
    expect((string) $robots->headers->get('Cache-Control'))->toContain('no-store');

    $jsonBlocked = $this->getJson('/products');
    $jsonBlocked->assertStatus(503)
        ->assertHeader('Retry-After')
        ->assertJsonStructure(['message']);
});

test('critical auth, health, webhook, and license endpoints remain accessible during maintenance mode', function () {
    MaintenanceMode::enable();

    $this->get('/login')->assertOk();
    $this->get('/up')->assertOk();
    $this->get('/admin/dashboard')->assertRedirect('/login');

    // DOKU webhook and license API endpoints must never be blocked with 503
    $webhookResponse = $this->postJson('/webhook/doku', []);
    expect($webhookResponse->getStatusCode())->not->toBe(503);

    $licenseVerifyResponse = $this->postJson('/api/licenses/verify', []);
    expect($licenseVerifyResponse->getStatusCode())->not->toBe(503);

    $licenseDeactivateResponse = $this->postJson('/api/licenses/deactivate', []);
    expect($licenseDeactivateResponse->getStatusCode())->not->toBe(503);
});

test('authenticated staff bypasses maintenance mode with anti-cdn-cache headers while regular members remain blocked', function () {
    MaintenanceMode::enable();

    $admin = User::factory()->create(['role' => 'admin']);
    $editor = User::factory()->create(['role' => 'content_editor']);
    $member = User::factory()->create(['role' => 'member']);

    foreach ([$admin, $editor] as $staff) {
        $response = $this->actingAs($staff)->get('/');

        $response->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('maintenance_banner.active', true)
                ->where('maintenance_banner.mode', 'staff')
            );

        expect((string) $response->headers->get('Cache-Control'))
            ->toContain('no-store')
            ->toContain('private');
        expect((string) $response->headers->get('Vary'))
            ->toContain('Cookie');
    }

    $this->actingAs($member)->get('/')->assertStatus(503);
    $this->actingAs($member)->get('/member/dashboard')->assertStatus(503);
    $this->actingAs($member)->get('/settings/profile')->assertStatus(503);
});

test('preview bypass link sets encrypted cookie, strips query token, allows guest preview, and invalidates on rotation or exit', function () {
    MaintenanceMode::enable();
    $token = MaintenanceMode::getPreviewToken();

    expect($token)->not->toBe('');

    // Invalid token stays blocked
    $this->get('/?'.MaintenanceMode::PREVIEW_QUERY_PARAM.'=invalid-token')
        ->assertStatus(503);

    // Valid token redirects cleanly without query token and sets encrypted cookie
    $grantResponse = $this->get('/products?'.MaintenanceMode::PREVIEW_QUERY_PARAM.'='.$token.'&sort=latest');
    $grantResponse->assertRedirect('/products?sort=latest')
        ->assertCookie(MaintenanceMode::PREVIEW_COOKIE_NAME);
    expect((string) $grantResponse->headers->get('Cache-Control'))->toContain('no-store');

    // Follow-up request with valid preview cookie bypasses maintenance as guest
    $previewResponse = $this->withCookie(MaintenanceMode::PREVIEW_COOKIE_NAME, $token)
        ->get('/');
    $previewResponse->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('maintenance_banner.active', true)
            ->where('maintenance_banner.mode', 'preview')
            ->where('maintenance_banner.exit_preview_url', '/?'.MaintenanceMode::EXIT_PREVIEW_QUERY_PARAM.'=1')
        );
    expect((string) $previewResponse->headers->get('Cache-Control'))->toContain('no-store');

    // Rotating token immediately invalidates old preview cookie
    MaintenanceMode::rotatePreviewToken();
    $this->withCookie(MaintenanceMode::PREVIEW_COOKIE_NAME, $token)
        ->get('/')
        ->assertStatus(503);

    // Exit preview clears cookie and redirects cleanly
    $newToken = MaintenanceMode::getPreviewToken();
    $exitResponse = $this->withCookie(MaintenanceMode::PREVIEW_COOKIE_NAME, $newToken)
        ->get('/?'.MaintenanceMode::EXIT_PREVIEW_QUERY_PARAM.'=1');
    $exitResponse->assertRedirect('/')
        ->assertCookieExpired(MaintenanceMode::PREVIEW_COOKIE_NAME);
});

test('admin can toggle maintenance mode, update metadata, and rotate preview token with proper authorization', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $editor = User::factory()->create(['role' => 'content_editor']);

    // Non-settings staff cannot rotate preview token
    $this->actingAs($editor)
        ->post(route('admin.settings.maintenance.rotate-preview-token'))
        ->assertForbidden();

    // Admin enables maintenance mode via settings form
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'maintenance_enabled' => true,
        'maintenance_title' => 'Persiapan Launching 27 Desember',
        'maintenance_message' => 'Toko sedang diisi produk digital terbaik kami.',
        'maintenance_eta' => '2026-12-27T00:00',
    ])->assertRedirect();

    expect(MaintenanceMode::isEnabled())->toBeTrue();
    $firstToken = MaintenanceMode::getPreviewToken();
    expect($firstToken)->not->toBe('');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.maintenance_enabled', true)
            ->where('settings.maintenance_title', 'Persiapan Launching 27 Desember')
            ->where('settings.maintenance_eta', '2026-12-27T00:00')
            ->where('settings.maintenance_preview_url', MaintenanceMode::buildPreviewUrl($firstToken))
        );

    // Admin rotates preview token
    $this->actingAs($admin)
        ->post(route('admin.settings.maintenance.rotate-preview-token'))
        ->assertRedirect();

    $rotatedToken = MaintenanceMode::getPreviewToken();
    expect($rotatedToken)->not->toBe($firstToken);

    $auditLog = AdminAuditLog::query()
        ->where('action', 'setting.maintenance_preview_token_rotated')
        ->latest('id')
        ->first();
    expect($auditLog)->not->toBeNull()
        ->and(json_encode($auditLog?->metadata))->not->toContain($rotatedToken);

    // Admin disables maintenance mode -> storefront and robots return to normal
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'maintenance_enabled' => false,
    ])->assertRedirect();

    expect(MaintenanceMode::isEnabled())->toBeFalse();
    $this->get('/')->assertOk();
    $this->get('/robots.txt')->assertOk()->assertSee('Sitemap:', false);
});

test('force off config override disables maintenance mode as an emergency escape hatch', function () {
    MaintenanceMode::enable();
    expect(MaintenanceMode::isEnabled())->toBeTrue();

    config()->set('app.maintenance.force_off', true);
    expect(MaintenanceMode::isEnabled())->toBeFalse();

    $this->get('/')->assertOk();
});

test('artisan miguna:maintenance command manages maintenance state and preview token', function () {
    $this->artisan('miguna:maintenance', [
        'action' => 'on',
        '--title' => 'Pra-Peluncuran Miguna',
        '--eta' => '2026-12-27 00:00',
    ])->assertSuccessful();

    expect(MaintenanceMode::isEnabled())->toBeTrue()
        ->and(SiteSetting::get('maintenance_title'))->toBe('Pra-Peluncuran Miguna')
        ->and(SiteSetting::get('maintenance_eta'))->toBe('2026-12-27T00:00');

    $tokenBefore = MaintenanceMode::getPreviewToken();

    $this->artisan('miguna:maintenance', ['action' => 'rotate-token'])
        ->assertSuccessful();
    expect(MaintenanceMode::getPreviewToken())->not->toBe($tokenBefore);

    $this->artisan('miguna:maintenance', ['action' => 'status'])
        ->expectsOutputToContain('AKTIF')
        ->assertSuccessful();

    $this->artisan('miguna:maintenance', ['action' => 'off'])
        ->assertSuccessful();
    expect(MaintenanceMode::isEnabled())->toBeFalse();

    $this->artisan('miguna:maintenance', ['action' => 'invalid'])
        ->assertFailed();
});

test('logout redirects according to maintenance mode and user role', function () {
    MaintenanceMode::enable();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($admin)
        ->post(route('logout'))
        ->assertRedirect(route('login'));

    $this->assertGuest();

    $this->actingAs($member)
        ->post(route('logout'))
        ->assertRedirect(route('login'));

    $this->assertGuest();

    // Login page exposes maintenance mode state so broken storefront links can be hidden
    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('auth/login')
            ->where('is_maintenance_mode', true)
        );

    // When maintenance mode is off, member logout redirects to home while staff logout stays on login
    MaintenanceMode::disable();

    $this->actingAs($member)
        ->post(route('logout'))
        ->assertRedirect(route('home'));

    $this->assertGuest();

    $this->actingAs($admin)
        ->post(route('logout'))
        ->assertRedirect(route('login'));

    $this->assertGuest();

    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('auth/login')
            ->where('is_maintenance_mode', false)
        );
});

test('inertia xhr requests to maintenance-blocked routes trigger full-page reload via Inertia::location instead of modal popup', function () {
    MaintenanceMode::enable();

    $response = $this->withHeader('X-Inertia', 'true')
        ->get('/products');

    $response->assertStatus(409)
        ->assertHeader('X-Inertia-Location', url('/products'));
    expect((string) $response->headers->get('Cache-Control'))->toContain('no-store');
});
