<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

test('profile page is displayed', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get(route('profile.edit'));

    $response->assertOk();
});

test('profile information can be updated', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    $user->refresh();

    expect($user->name)->toBe('Test User');
    expect($user->email)->toBe('test@example.com');
    expect($user->email_verified_at)->toBeNull();
});

test('email verification status is unchanged when the email address is unchanged', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => $user->email,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('user can delete their account', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->delete(route('profile.destroy'), [
            'password' => 'password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('home'));

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
    expect($this->get(route('home'))->viewData('page')['clearHistory'] ?? false)->toBeTrue();
});

test('inertia account deletion triggers hard location redirect and clears history', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->withHeader('X-Inertia', 'true')
        ->delete(route('profile.destroy'), [
            'password' => 'password',
        ])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('home'));

    $this->assertGuest();
    expect($user->fresh())->toBeNull();

    $homeResponse = $this->flushHeaders()->get(route('home'));
    $homeResponse->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->hasFlash('toast.type', 'success')
            ->hasFlash('toast.message', 'Akun Anda berhasil dihapus.')
        );
    expect($homeResponse->viewData('page')['clearHistory'] ?? false)->toBeTrue();
});

test('correct password must be provided to delete account', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('profile.edit'))
        ->delete(route('profile.destroy'), [
            'password' => 'wrong-password',
        ]);

    $response
        ->assertSessionHasErrors('password')
        ->assertRedirect(route('profile.edit'));

    expect($user->fresh())->not->toBeNull();
});

test('profile update saves phone number and legacy member profile route redirects to settings profile', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('member.profile.edit'))
        ->assertRedirect(route('profile.edit'));

    $this->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Updated Name',
            'email' => $user->email,
            'phone' => '081299988877',
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    expect($user->fresh()->phone)->toBe('081299988877');
});

test('profile update flashes indonesian toast and removes duplicate member profile patch route', function () {
    $user = User::factory()->create();

    expect(Route::has('member.profile.update'))->toBeFalse();

    $this->actingAs($user)
        ->followingRedirects()
        ->patch(route('profile.update'), [
            'name' => 'Updated User',
            'email' => $user->email,
            'phone' => null,
        ])
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->hasFlash('toast.type', 'success')
            ->hasFlash('toast.message', 'Profil berhasil diperbarui.')
        );
});
