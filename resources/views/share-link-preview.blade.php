<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex, nofollow">
        <title>{{ $ogMeta['title'] }}</title>
        <link rel="canonical" href="{{ $canonicalUrl }}">
        @include('partials.og-meta', ['ogMeta' => $ogMeta])
    </head>
    <body>
        <main>
            <h1>{{ $ogMeta['title'] }}</h1>
            @if(!empty($ogMeta['description']))
                <p>{{ $ogMeta['description'] }}</p>
            @endif
            <p><a href="{{ $destinationUrl }}">Lanjutkan ke halaman tujuan</a></p>
        </main>
    </body>
</html>
