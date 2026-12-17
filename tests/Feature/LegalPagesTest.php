<?php

use App\Models\SiteSetting;
use App\Support\LegalContentDefaults;
use Inertia\Testing\AssertableInertia as Assert;

it('can render refund policy page', function () {
    $this->get(route('legal.refund'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Legal/RefundPolicy')
            ->has('page.sections', 5)
            ->has('meta.title')
            ->has('meta.description')
        );
});

it('can render terms of service page', function () {
    $this->get(route('legal.terms'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Legal/Terms')
            ->has('page.sections', 7)
            ->has('meta.title')
            ->has('meta.description')
        );
});

it('can render privacy policy page', function () {
    $this->get(route('legal.privacy'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Legal/PrivacyPolicy')
            ->has('page.sections', 5)
            ->has('meta.title')
            ->has('meta.description')
        );
});

it('shares dynamic store address and interpolated legal props on legal pages', function () {
    SiteSetting::set('site_name', 'Toko Miguna Jaya');
    SiteSetting::set('address', 'Jl. Merdeka No. 10, Jakarta');
    SiteSetting::set('support_email', 'halo@migunajaya.test');
    SiteSetting::set('contact_phone', '08123456789');

    $this->get(route('legal.terms'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Legal/Terms')
            ->where('siteName', 'Toko Miguna Jaya')
            ->where('site_settings.address', 'Jl. Merdeka No. 10, Jakarta')
            ->where('site_settings.support_email', 'halo@migunajaya.test')
            ->where('site_settings.contact_phone', '08123456789')
            ->where('page.meta_title', 'Syarat & Ketentuan - Toko Miguna Jaya')
            ->has('siteDomain')
            ->has('lastUpdated')
            ->has('page.sections.0.body')
        );
});

it('does not claim an unenforced 5-download limit in default legal copy', function () {
    $defaults = LegalContentDefaults::defaults();
    $termsJson = json_encode($defaults['terms']);

    expect($termsJson)
        ->not->toContain('5 (lima) kali unduhan')
        ->not->toContain('maksimal 5')
        ->toContain('24 jam')
        ->toContain('tanpa pembatasan jumlah klik unduhan');
});

it('documents meta pixel and capi consent behavior in default privacy copy', function () {
    $defaults = LegalContentDefaults::defaults();
    $privacyJson = json_encode($defaults['privacy']);

    expect($privacyJson)
        ->toContain('Meta (Facebook) Pixel')
        ->toContain('Meta Conversions API')
        ->toContain('_fbp')
        ->toContain('_fbc')
        ->toContain('Pengaturan Cookie');
});
