<?php

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

test('trusted proxy headers resolve client ip for rate limiting and https urls for sitemap', function () {
    for ($i = 0; $i < 15; $i++) {
        $this->withHeaders(['X-Forwarded-For' => '203.0.113.10'])
            ->postJson(route('coupon.validate'), [
                'coupon_code' => 'INVALID'.$i,
                'subtotal' => 100000,
            ])->assertStatus(422);
    }

    $this->withHeaders(['X-Forwarded-For' => '203.0.113.10'])
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'INVALID16',
            'subtotal' => 100000,
        ])->assertTooManyRequests();

    $this->withHeaders(['X-Forwarded-For' => '203.0.113.11'])
        ->postJson(route('coupon.validate'), [
            'coupon_code' => 'OTHERCLIENT',
            'subtotal' => 100000,
        ])->assertStatus(422);

    $this->withHeaders([
        'X-Forwarded-Proto' => 'https',
        'X-Forwarded-Host' => 'miguna.id',
    ])
        ->get('/robots.txt')
        ->assertOk()
        ->assertSee('Sitemap: https://miguna.id/sitemap.xml', false);
});

test('webhook and license api routes are exempt from csrf verification', function () {
    $middleware = app(PreventRequestForgery::class);
    $method = new ReflectionMethod($middleware, 'inExceptArray');

    $exemptRequests = [
        Request::create('/webhook/doku', 'POST'),
        Request::create('/api/licenses/verify', 'POST'),
        Request::create('/api/licenses/deactivate', 'POST'),
    ];

    foreach ($exemptRequests as $request) {
        expect($method->invoke($middleware, $request))->toBeTrue();
    }

    $protectedRequest = Request::create('/checkout', 'POST');
    expect($method->invoke($middleware, $protectedRequest))->toBeFalse();
});

test('scheduler registers queue worker with stop-when-empty and business commands', function () {
    $events = collect(app(Schedule::class)->events());

    $queueEvent = $events->first(
        fn ($event) => str_contains((string) $event->command, 'queue:work')
    );

    expect($queueEvent)->not->toBeNull()
        ->and($queueEvent->command)->toContain('--stop-when-empty')
        ->and($queueEvent->expression)->toBe('* * * * *')
        ->and($queueEvent->withoutOverlapping)->toBeTrue()
        ->and($queueEvent->expiresAt)->toBe(5);

    $registeredCommands = $events->map(fn ($event) => (string) $event->command)->implode("\n");

    expect($registeredCommands)
        ->toContain('orders:expire-pending')
        ->toContain('orders:send-payment-reminders')
        ->toContain('orders:send-review-reminders')
        ->toContain('updates:dispatch-scheduled');

    $reviewReminderEvent = $events->first(
        fn ($event) => str_contains((string) $event->command, 'orders:send-review-reminders')
    );

    expect($reviewReminderEvent)->not->toBeNull()
        ->and($reviewReminderEvent->expression)->toBe('0 9 * * *')
        ->and($reviewReminderEvent->timezone)->toBe('Asia/Jakarta');
});

test('production password defaults require at least 8 characters with letters and numbers without symbols', function () {
    $originalEnv = app()->environment();

    try {
        app()->detectEnvironment(fn (): string => 'production');

        expect(Validator::make(['password' => 'abc1234'], ['password' => [Password::defaults()]])->fails())->toBeTrue()
            ->and(Validator::make(['password' => 'abcdefgh'], ['password' => [Password::defaults()]])->fails())->toBeTrue()
            ->and(Validator::make(['password' => '12345678'], ['password' => [Password::defaults()]])->fails())->toBeTrue()
            ->and(Validator::make(['password' => 'rahasia1'], ['password' => [Password::defaults()]])->passes())->toBeTrue();
    } finally {
        app()->detectEnvironment(fn (): string => $originalEnv);
    }
});
