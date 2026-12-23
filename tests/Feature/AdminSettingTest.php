<?php

use App\Models\Coupon;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\MetaConversionsApiService;
use App\Services\WhatsAppService;
use App\Support\CookieConsentDefaults;
use App\Support\TitlebarHelper;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

test('admin can view settings page', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($admin)->get(route('admin.settings.index'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('Admin/Settings/Index')
    );
});

test('admin can update settings', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $logo = UploadedFile::fake()->image('logo.png');

    $response = $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'New Site Name',
        'support_email' => 'support@newsite.com',
        'contact_phone' => '08123456789',
        'address' => 'Jl. Baru No. 1',
        'logo' => $logo,
    ]);

    $response->assertRedirect();

    expect(SiteSetting::get('site_name'))->toBe('New Site Name');
    expect(SiteSetting::get('support_email'))->toBe('support@newsite.com');
    expect(SiteSetting::get('logo_url'))->not()->toBeNull();
});

test('admin uploading a new logo deletes the previous logo even when stored as a full url', function () {
    Storage::fake('public');

    Storage::disk('public')->put('settings/old-logo.png', 'old-content');
    SiteSetting::set('logo_url', 'https://miguna.id/storage/settings/old-logo.png', 'general', 'image');

    $admin = User::factory()->create(['role' => 'admin']);
    $newLogo = UploadedFile::fake()->image('new-logo.png');

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'logo' => $newLogo,
    ])->assertRedirect();

    Storage::disk('public')->assertMissing('settings/old-logo.png');

    $newLogoUrl = SiteSetting::get('logo_url');

    expect($newLogoUrl)->toBeString()
        ->and($newLogoUrl)->toStartWith('/storage/settings/')
        ->and($newLogoUrl)->not->toContain('http://')
        ->and($newLogoUrl)->not->toContain('https://');
    Storage::disk('public')->assertExists(substr((string) $newLogoUrl, strlen('/storage/')));
});

test('home shares Miguna as default site_name', function () {
    $response = $this->get(route('home'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->where('site_settings.site_name', 'Miguna')
    );
});

test('brand migration updates legacy Digital Insani settings to Miguna without overwriting custom values', function () {
    SiteSetting::set('site_name', 'Digital Insani');
    SiteSetting::set('support_email', 'support@digitalinsani.com');

    $migration = require database_path('migrations/2026_12_08_020605_update_brand_to_miguna_in_site_settings.php');
    $migration->up();

    expect(SiteSetting::get('site_name'))->toBe('Miguna')
        ->and(SiteSetting::get('support_email'))->toBe('support@miguna.id');

    SiteSetting::set('site_name', 'Custom Store');
    $migration->up();

    expect(SiteSetting::get('site_name'))->toBe('Custom Store');
});

test('admin can set flash sale promo coupon code and it is shared to frontend props', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_title' => 'Promo Akhir Tahun',
        'flash_sale_discount_percentage' => 30,
        'flash_sale_coupon_code' => 'flash30',
    ])->assertRedirect();

    expect(SiteSetting::get('flash_sale_coupon_code'))->toBe('FLASH30');

    $this->get(route('home'))
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.coupon_code', 'FLASH30')
        );
});

test('admin can save google site verification token or meta tag and public head renders it with env fallback', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    config()->set('services.google.site_verification', 'env-verification-token');

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('<meta name="google-site-verification" content="env-verification-token">', false);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'google_site_verification' => '<meta name="google-site-verification" content="admin-gsc-token-123" />',
    ])->assertRedirect();

    expect(SiteSetting::get('google_site_verification'))->toBe('admin-gsc-token-123');

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('<meta name="google-site-verification" content="admin-gsc-token-123">', false)
        ->assertDontSee('env-verification-token', false);
});

test('admin can configure meta pixel and capi settings with env fallback and safe token handling', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    config()->set('services.meta.pixel_id', '999888777666');
    config()->set('services.meta.capi_access_token', 'env-capi-secret-token');

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('999888777666', false)
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.meta_pixel_id', '999888777666')
        );

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'meta_pixel_id' => '123456789012345',
        'meta_capi_enabled' => true,
        'meta_capi_access_token' => 'db-capi-secret-token',
        'meta_test_event_code' => 'TEST9876',
    ])->assertRedirect();

    expect(SiteSetting::get('meta_pixel_id'))->toBe('123456789012345')
        ->and(SiteSetting::get('meta_capi_enabled'))->toBe('1')
        ->and(SiteSetting::get('meta_capi_access_token'))->not->toBe('db-capi-secret-token')
        ->and(SiteSetting::getSecret('meta_capi_access_token'))->toBe('db-capi-secret-token')
        ->and(app(MetaConversionsApiService::class)->getAccessToken())->toBe('db-capi-secret-token')
        ->and(SiteSetting::get('meta_test_event_code'))->toBe('TEST9876');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.meta_pixel_id', '123456789012345')
            ->where('settings.meta_capi_enabled', true)
            ->where('settings.has_meta_capi_token', true)
            ->where('settings.meta_test_event_code', 'TEST9876')
            ->missing('settings.meta_capi_access_token')
            ->missing('settings.whatsapp_api_token')
        );

    // Updating settings with blank token keeps existing DB token unless clear flag is set
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'meta_pixel_id' => '123456789012345',
        'meta_capi_enabled' => true,
        'meta_capi_access_token' => '',
    ])->assertRedirect();

    expect(SiteSetting::getSecret('meta_capi_access_token'))->toBe('db-capi-secret-token');

    // Submitting both a new token and clear flag prioritizes the new token
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'meta_capi_access_token' => 'new-capi-secret-token',
        'clear_meta_capi_access_token' => true,
    ])->assertRedirect();

    expect(SiteSetting::getSecret('meta_capi_access_token'))->toBe('new-capi-secret-token');

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'clear_meta_capi_access_token' => true,
    ])->assertRedirect();

    expect(SiteSetting::getSecret('meta_capi_access_token'))->toBe('');
});

test('admin can configure gtm id with env fallback and consent mode v2 signals', function () {
    config()->set('inertia.ssr.enabled', false);

    $admin = User::factory()->create(['role' => 'admin']);

    config()->set('services.gtm.id', 'GTM-ENV1234');

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('GTM-ENV1234', false)
        ->assertSee('ad_user_data', false)
        ->assertSee('ad_personalization', false)
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.gtm_id', 'GTM-ENV1234')
        );

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'gtm_id' => 'gtm-admin99',
    ])->assertRedirect();

    expect(SiteSetting::get('gtm_id'))->toBe('GTM-ADMIN99');

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('GTM-ADMIN99', false)
        ->assertDontSee('GTM-ENV1234', false)
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.gtm_id', 'GTM-ADMIN99')
        );
});

test('admin settings preserves env meta capi fallback and encrypts whatsapp token safely', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    config()->set('services.meta.pixel_id', '111222333444');
    config()->set('services.meta.capi_access_token', 'env-capi-token');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.meta_capi_enabled', true)
            ->where('settings.has_env_meta_capi_fallback', true)
        );

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna Store',
        'support_email' => 'support@miguna.id',
        'whatsapp_api_token' => 'wa-secret-token-xyz',
    ])->assertRedirect();

    expect(SiteSetting::get('whatsapp_api_token'))->not->toBe('wa-secret-token-xyz')
        ->and(SiteSetting::getSecret('whatsapp_api_token'))->toBe('wa-secret-token-xyz')
        ->and(app(WhatsAppService::class)->getApiKey())->toBe('wa-secret-token-xyz');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.has_whatsapp_api_token', true)
            ->missing('settings.whatsapp_api_token')
        );
});

test('admin can send meta capi test event from settings', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    Http::fake([
        'https://graph.facebook.com/*' => Http::response(['events_received' => 1], 200),
    ]);

    // Requires test event code
    $this->actingAs($admin)->post(route('admin.settings.test-meta-capi'), [
        'meta_pixel_id' => '123456789012345',
        'meta_capi_access_token' => 'test-token',
        'meta_test_event_code' => '',
    ])->assertRedirect()
        ->assertSessionHas('error');

    Http::assertNothingSent();

    $this->actingAs($admin)->post(route('admin.settings.test-meta-capi'), [
        'meta_pixel_id' => '123456789012345',
        'meta_capi_access_token' => 'test-token',
        'meta_test_event_code' => 'TEST4321',
    ])->assertRedirect()
        ->assertSessionHas('success');

    Http::assertSent(function ($request): bool {
        $data = $request->data();
        $event = $data['data'][0] ?? [];

        return str_contains($request->url(), 'https://graph.facebook.com/v21.0/123456789012345/events')
            && ($data['test_event_code'] ?? null) === 'TEST4321'
            && ($event['event_name'] ?? null) === 'PageView';
    });
});

test('admin can configure global browser titlebar brand and separator and public pages reflect them', function () {
    config()->set('inertia.ssr.enabled', false);

    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'titlebar_separator' => 'invalid-sep',
    ])->assertSessionHasErrors('titlebar_separator');

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'titlebar_brand' => 'Miguna Digital Hub',
        'titlebar_separator' => '—',
    ])->assertRedirect();

    expect(SiteSetting::get('titlebar_brand'))->toBe('Miguna Digital Hub')
        ->and(SiteSetting::get('titlebar_separator'))->toBe('—');

    $this->get(route('products.index'))
        ->assertOk()
        ->assertSee('<title>Katalog Produk Digital — Miguna Digital Hub</title>', false)
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.titlebar_brand', 'Miguna Digital Hub')
            ->where('site_settings.titlebar_separator', '—')
        );

    $this->get(route('articles.index'))
        ->assertOk()
        ->assertSee('<title>Artikel &amp; Berita — Miguna Digital Hub</title>', false)
        ->assertInertia(fn ($page) => $page
            ->where('meta.title', 'Artikel & Berita — Miguna Digital Hub')
            ->where('site_settings.titlebar_brand', 'Miguna Digital Hub')
            ->where('site_settings.titlebar_separator', '—')
        );

    // Clearing titlebar_brand falls back to site_name and avoids duplicating suffixes
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Toko Miguna Baru',
        'support_email' => 'support@miguna.id',
        'titlebar_brand' => '',
        'titlebar_separator' => '|',
    ])->assertRedirect();

    expect(TitlebarHelper::getBrand())->toBe('Toko Miguna Baru')
        ->and(TitlebarHelper::format('Katalog Produk Digital'))->toBe('Katalog Produk Digital | Toko Miguna Baru')
        ->and(TitlebarHelper::format('Katalog Produk Digital | Toko Miguna Baru'))->toBe('Katalog Produk Digital | Toko Miguna Baru')
        ->and(TitlebarHelper::format('Syarat & Ketentuan - Toko Miguna Baru'))->toBe('Syarat & Ketentuan - Toko Miguna Baru');
});

test('admin can configure cookie consent banner copy and clearing fields falls back to defaults', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $defaults = CookieConsentDefaults::defaults();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.cookie_consent.title', $defaults['title'])
            ->where('site_settings.cookie_consent.description', $defaults['description'])
            ->where('site_settings.cookie_consent.accept_label', $defaults['accept_label'])
            ->where('site_settings.cookie_consent.decline_label', $defaults['decline_label'])
            ->where('site_settings.cookie_consent.footer_button_label', $defaults['footer_button_label'])
        );

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'cookie_banner_title' => '  Preferensi Cookie Situs  ',
        'cookie_banner_description' => '  Kami memakai cookie untuk keamanan dan analitik opsional.  ',
        'cookie_banner_accept_label' => 'Setuju',
        'cookie_banner_decline_label' => 'Hanya Esensial',
        'cookie_footer_button_label' => 'Kelola Cookie',
    ])->assertRedirect();

    expect(SiteSetting::get('cookie_banner_title'))->toBe('Preferensi Cookie Situs')
        ->and(SiteSetting::get('cookie_banner_description'))->toBe('Kami memakai cookie untuk keamanan dan analitik opsional.')
        ->and(SiteSetting::get('cookie_banner_accept_label'))->toBe('Setuju')
        ->and(SiteSetting::get('cookie_banner_decline_label'))->toBe('Hanya Esensial')
        ->and(SiteSetting::get('cookie_footer_button_label'))->toBe('Kelola Cookie');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.cookie_banner_title', 'Preferensi Cookie Situs')
            ->where('settings.cookie_banner_description', 'Kami memakai cookie untuk keamanan dan analitik opsional.')
            ->where('settings.cookie_banner_accept_label', 'Setuju')
            ->where('settings.cookie_banner_decline_label', 'Hanya Esensial')
            ->where('settings.cookie_footer_button_label', 'Kelola Cookie')
        );

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.cookie_consent.title', 'Preferensi Cookie Situs')
            ->where('site_settings.cookie_consent.description', 'Kami memakai cookie untuk keamanan dan analitik opsional.')
            ->where('site_settings.cookie_consent.accept_label', 'Setuju')
            ->where('site_settings.cookie_consent.decline_label', 'Hanya Esensial')
            ->where('site_settings.cookie_consent.footer_button_label', 'Kelola Cookie')
        );

    // Clearing fields falls back to defaults
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'cookie_banner_title' => '',
        'cookie_banner_description' => '',
        'cookie_banner_accept_label' => '',
        'cookie_banner_decline_label' => '',
        'cookie_footer_button_label' => '',
    ])->assertRedirect();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.cookie_consent.title', $defaults['title'])
            ->where('site_settings.cookie_consent.description', $defaults['description'])
            ->where('site_settings.cookie_consent.accept_label', $defaults['accept_label'])
            ->where('site_settings.cookie_consent.decline_label', $defaults['decline_label'])
            ->where('site_settings.cookie_consent.footer_button_label', $defaults['footer_button_label'])
        );
});

test('cookie consent settings validate max lengths', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'cookie_banner_title' => str_repeat('a', 121),
        'cookie_banner_description' => str_repeat('b', 1001),
        'cookie_banner_accept_label' => str_repeat('c', 41),
        'cookie_banner_decline_label' => str_repeat('d', 41),
        'cookie_footer_button_label' => str_repeat('e', 61),
    ])->assertSessionHasErrors([
        'cookie_banner_title',
        'cookie_banner_description',
        'cookie_banner_accept_label',
        'cookie_banner_decline_label',
        'cookie_footer_button_label',
    ]);
});

test('flash sale banner badge label follows coupon type and supports custom override', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    Coupon::factory()->create([
        'code' => 'MIGUNA27',
        'discount_type' => 'fixed_price',
        'discount_amount' => 27,
        'is_active' => true,
        'valid_until' => now()->addDays(5),
    ]);
    Coupon::factory()->create([
        'code' => 'POTONG50K',
        'discount_type' => 'fixed',
        'discount_amount' => 50000,
        'is_active' => true,
        'valid_until' => now()->addDays(5),
    ]);
    Coupon::factory()->create([
        'code' => 'PCT30',
        'discount_type' => 'percentage',
        'discount_amount' => 30,
        'is_active' => true,
        'valid_until' => now()->addDays(5),
    ]);

    SiteSetting::set('flash_sale_active', '1');
    SiteSetting::set('flash_sale_ends_at', now()->addDays(3)->format('Y-m-d\TH:i'));
    SiteSetting::set('flash_sale_badge_text', '');

    // fixed_price -> Serba Rp27/item
    SiteSetting::set('flash_sale_coupon_code', 'MIGUNA27');
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.badge_label', 'Serba Rp27/item')
        );

    // fixed -> Potongan Rp50.000
    SiteSetting::set('flash_sale_coupon_code', 'POTONG50K');
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.badge_label', 'Potongan Rp50.000')
        );

    // percentage -> Diskon Kilat 30%
    SiteSetting::set('flash_sale_coupon_code', 'PCT30');
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.badge_label', 'Diskon Kilat 30%')
        );

    // Custom override saved via admin settings
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_ends_at' => now()->addDays(3)->format('Y-m-d\TH:i'),
        'flash_sale_coupon_code' => 'MIGUNA27',
        'flash_sale_badge_text' => 'SERBA Rp 27',
    ])->assertRedirect();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.badge_label', 'SERBA Rp 27')
        );

    // Clearing custom override reverts to automatic coupon label
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_ends_at' => now()->addDays(3)->format('Y-m-d\TH:i'),
        'flash_sale_coupon_code' => 'MIGUNA27',
        'flash_sale_badge_text' => '',
    ])->assertRedirect();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.badge_label', 'Serba Rp27/item')
        );

    // No coupon & no custom text falls back to Promo Terbatas
    SiteSetting::set('flash_sale_coupon_code', '');
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.badge_label', 'Promo Terbatas')
        );
});

test('failed login returns friendly indonesian message instead of raw auth failed key', function () {
    config()->set('app.locale', 'id');
    app()->setLocale('id');

    $user = User::factory()->create([
        'email' => 'admin@miguna.id',
        'password' => 'correct-password',
    ]);

    $this->from(route('login'))
        ->post(route('login.store'), [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])
        ->assertSessionHasErrors([
            'email' => 'Email atau kata sandi yang Anda masukkan tidak sesuai.',
        ]);
});

test('admin can configure checkout payment badges and cart renders them', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'checkout_payment_badges' => 'QRIS, BRI VA, qris, e-Wallet',
    ])->assertRedirect();

    expect(SiteSetting::get('checkout_payment_badges'))->toBe('QRIS, BRI VA, e-Wallet');

    $this->get(route('cart.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('paymentBadges', ['QRIS', 'BRI VA', 'e-Wallet'])
        );

    // Clearing reverts cart badges to QRIS default
    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'checkout_payment_badges' => '',
    ])->assertRedirect();

    $this->get(route('cart.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('paymentBadges', ['QRIS'])
        );
});

test('admin receives sandbox payment mode warning only when store is open and doku is not production', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Maintenance off + DOKU sandbox -> warning shown
    SiteSetting::set('maintenance_enabled', '0');
    config()->set('services.doku.is_production', false);

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.doku_is_production', false)
            ->where('payment_mode_warning.is_sandbox', true)
        );

    // Maintenance off + DOKU production -> no warning
    config()->set('services.doku.is_production', true);

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.doku_is_production', true)
            ->where('payment_mode_warning', null)
        );

    // Maintenance on + DOKU sandbox -> no warning
    SiteSetting::set('maintenance_enabled', '1');
    config()->set('services.doku.is_production', false);

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('payment_mode_warning', null)
        );
});
