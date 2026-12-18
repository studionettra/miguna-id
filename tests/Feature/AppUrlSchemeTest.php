<?php

use App\Providers\AppServiceProvider;
use Illuminate\Support\Facades\URL;

afterEach(function (): void {
    URL::forceScheme(null);
});

it('forces https scheme when app url uses https even outside production', function (): void {
    config(['app.url' => 'https://example.ngrok-free.app']);

    (new AppServiceProvider(app()))->boot();

    expect(url('/login'))->toStartWith('https://');
});

it('does not force https scheme when app url uses http', function (): void {
    config(['app.url' => 'http://miguna-id.test']);

    (new AppServiceProvider(app()))->boot();

    expect(url('/login'))->toStartWith('http://');
});
