<?php

use App\Models\User;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk();
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('member.dashboard', absolute: false));
});

test('users with two factor enabled are redirected to two factor challenge', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $response = $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('two-factor.login'));
    $response->assertSessionHas('login.id', $user->id);
    $this->assertGuest();

    $this->get(route('two-factor.login'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('auth/two-factor-challenge'));

    $this->post(route('two-factor.login.store'), [
        'recovery_code' => 'recovery-code-1',
    ])->assertRedirect(route('member.dashboard', absolute: false));

    $this->assertAuthenticatedAs($user);
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('member logout redirects to home, clears inertia history, and flashes toast', function () {
    $member = User::factory()->create(['role' => 'member']);

    $response = $this->actingAs($member)->post(route('logout'));

    $response->assertRedirect(route('home'));
    $this->assertGuest();

    $homeResponse = $this->get(route('home'));
    $homeResponse->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->hasFlash('toast.type', 'success')
            ->hasFlash('toast.message', 'Anda telah berhasil keluar dari akun.')
        );

    expect($homeResponse->viewData('page')['clearHistory'] ?? false)->toBeTrue();
});

test('staff logout always redirects to login even when maintenance mode is off', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $editor = User::factory()->create(['role' => 'content_editor']);

    foreach ([$admin, $editor] as $staff) {
        $this->actingAs($staff)
            ->post(route('logout'))
            ->assertRedirect(route('login'));

        $this->assertGuest();

        $loginResponse = $this->get(route('login'));
        $loginResponse->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/login')
                ->hasFlash('toast.type', 'success')
                ->hasFlash('toast.message', 'Anda telah berhasil keluar dari akun.')
            );

        expect($loginResponse->viewData('page')['clearHistory'] ?? false)->toBeTrue();
    }
});

test('inertia logout triggers hard location visit and clears browser history for member and staff', function () {
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($member)
        ->withHeader('X-Inertia', 'true')
        ->post(route('logout'))
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('home'));

    $this->assertGuest();

    $homeResponse = $this->flushHeaders()->get(route('home'));
    $homeResponse->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->hasFlash('toast.type', 'success')
            ->hasFlash('toast.message', 'Anda telah berhasil keluar dari akun.')
        );
    expect($homeResponse->viewData('page')['clearHistory'] ?? false)->toBeTrue();

    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->withHeader('X-Inertia', 'true')
        ->post(route('logout'))
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('login'));

    $this->assertGuest();

    $loginResponse = $this->flushHeaders()->get(route('login'));
    $loginResponse->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->hasFlash('toast.type', 'success')
            ->hasFlash('toast.message', 'Anda telah berhasil keluar dari akun.')
        );
    expect($loginResponse->viewData('page')['clearHistory'] ?? false)->toBeTrue();
});

test('authenticated dashboards encrypt inertia history and send strict anti-cache headers', function () {
    $member = User::factory()->create(['role' => 'member']);
    $admin = User::factory()->create(['role' => 'admin']);

    $memberResponse = $this->actingAs($member)->get(route('member.dashboard'));
    $memberResponse->assertOk()
        ->assertHeader('Pragma', 'no-cache')
        ->assertHeader('Expires', '0');

    expect((string) $memberResponse->headers->get('Cache-Control'))
        ->toContain('private')
        ->toContain('no-store')
        ->toContain('no-cache');
    expect($memberResponse->viewData('page')['encryptHistory'] ?? false)->toBeTrue();

    $adminResponse = $this->actingAs($admin)->get(route('admin.dashboard'));
    $adminResponse->assertOk()
        ->assertHeader('Pragma', 'no-cache');

    expect((string) $adminResponse->headers->get('Cache-Control'))
        ->toContain('private')
        ->toContain('no-store');
    expect($adminResponse->viewData('page')['encryptHistory'] ?? false)->toBeTrue();
});

test('prevent back history skips history encryption on non-https non-localhost origins while keeping no-store headers', function () {
    config()->set('app.url', 'http://miguna-id.test');
    $member = User::factory()->create(['role' => 'member']);

    $response = $this->actingAs($member)->get('http://miguna-id.test/member/dashboard');
    $response->assertOk();

    expect((string) $response->headers->get('Cache-Control'))
        ->toContain('private')
        ->toContain('no-store');
    expect($response->viewData('page')['encryptHistory'] ?? false)->toBeFalse();
});

test('users are rate limited', function () {
    $user = User::factory()->create();

    RateLimiter::increment(md5('login'.implode('|', [$user->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $response->assertTooManyRequests();
});
