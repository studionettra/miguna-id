<?php

use App\Models\AdminAuditLog;
use App\Models\SiteSetting;
use App\Models\User;
use App\Support\LegalContentDefaults;
use Inertia\Testing\AssertableInertia as Assert;

test('guest and member cannot access or mutate admin legal pages editor', function () {
    $member = User::factory()->create(['role' => 'member']);

    $this->get(route('admin.legal-pages.index'))
        ->assertRedirect(route('login'));

    $this->actingAs($member)
        ->get(route('admin.legal-pages.index'))
        ->assertRedirect(route('member.dashboard'));

    $this->actingAs($member)
        ->put(route('admin.legal-pages.update', 'terms'), [])
        ->assertRedirect(route('member.dashboard'));

    $this->actingAs($member)
        ->post(route('admin.legal-pages.reset', 'terms'))
        ->assertRedirect(route('member.dashboard'));
});

test('admin can view legal pages editor with all default documents', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('admin.legal-pages.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/LegalPages/Index')
            ->has('pages.terms.sections', 7)
            ->has('pages.privacy.sections', 5)
            ->has('pages.refund.sections', 5)
            ->has('placeholders')
            ->has('highlightTones')
        );
});

test('admin can update a legal page independently with html sanitization, placeholder rendering, and audit log', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    SiteSetting::set('site_name', 'Miguna Digital');
    SiteSetting::set('support_email', 'cs@migunadigital.test');

    $payload = LegalContentDefaults::defaults()['privacy'];
    $payload['updated_at'] = '20 Desember 2026';
    $payload['intro'] = 'Kebijakan privasi resmi untuk {site_name}.';
    $payload['sections'] = [
        [
            'title' => 'Pengumpulan Data Pelanggan',
            'body' => '<p>Hubungi {support_email} di {site_name}.</p><script>alert(1)</script><p onclick="steal()">Aman</p>',
            'highlight_title' => 'Catatan Penting',
            'highlight_body' => '<p>Kami menjaga data Anda.<img src="x" onerror="alert(2)"></p>',
            'highlight_tone' => 'info',
        ],
    ];

    $this->actingAs($admin)
        ->put(route('admin.legal-pages.update', 'privacy'), $payload)
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('legal.privacy'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Legal/PrivacyPolicy')
            ->where('lastUpdated', '20 Desember 2026')
            ->where('page.intro', 'Kebijakan privasi resmi untuk Miguna Digital.')
            ->has('page.sections', 1)
            ->where('page.sections.0.body', function (string $body): bool {
                return str_contains($body, 'cs@migunadigital.test')
                    && str_contains($body, 'Miguna Digital')
                    && ! str_contains($body, '<script>')
                    && ! str_contains($body, 'onclick=');
            })
            ->where('page.sections.0.highlight_body', function (string $highlightBody): bool {
                return ! str_contains($highlightBody, 'onerror=');
            })
        );

    // Other legal pages keep their own updated_at unaffected.
    $this->get(route('legal.terms'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('lastUpdated', '17 Desember 2026')
        );

    $audit = AdminAuditLog::query()->where('action', 'legal_page.updated')->latest('id')->first();
    expect($audit)->not->toBeNull()
        ->and($audit->metadata['page'] ?? null)->toBe('privacy')
        ->and($audit->metadata['updated_at'] ?? null)->toBe('20 Desember 2026');
});

test('admin validation rejects script-only empty section body and unknown legal page slug', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $validPayload = LegalContentDefaults::defaults()['terms'];
    $invalidPayload = $validPayload;
    $invalidPayload['sections'][0]['body'] = '<script>alert("xss")</script>';

    $this->actingAs($admin)
        ->put(route('admin.legal-pages.update', 'terms'), $invalidPayload)
        ->assertSessionHasErrors(['sections.0.body']);

    $this->actingAs($admin)
        ->put(route('admin.legal-pages.update', 'unknown-page'), $validPayload)
        ->assertNotFound();
});

test('admin can reset a legal page back to defaults', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $payload = LegalContentDefaults::defaults()['refund'];
    $payload['title'] = 'Judul Pengembalian Kustom';
    $payload['updated_at'] = '25 Desember 2026';

    $this->actingAs($admin)
        ->put(route('admin.legal-pages.update', 'refund'), $payload)
        ->assertRedirect();

    $this->actingAs($admin)
        ->post(route('admin.legal-pages.reset', 'refund'))
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->get(route('legal.refund'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('page.title', 'Kebijakan Pengembalian Dana')
            ->where('lastUpdated', '17 Desember 2026')
        );

    $audit = AdminAuditLog::query()->where('action', 'legal_page.reset')->latest('id')->first();
    expect($audit)->not->toBeNull()
        ->and($audit->metadata['page'] ?? null)->toBe('refund');
});
