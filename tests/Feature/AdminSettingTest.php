<?php

use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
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
