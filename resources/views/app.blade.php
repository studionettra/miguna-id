<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        @if(!empty($googleSiteVerification))
            <meta name="google-site-verification" content="{{ $googleSiteVerification }}">
        @endif
        @if(!empty($isSensitiveRoute))
            <meta name="robots" content="noindex, nofollow">
        @elseif(!empty($meta['robots']))
            <meta name="robots" content="{{ $meta['robots'] }}">
        @endif

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = @json($appearance ?? 'system');

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: #081007;
            }
        </style>

        <link rel="icon" href="/favicon.ico?v=3" sizes="any">
        <link rel="icon" href="/asset/miguna-logo/miguna-icon.png?v=3" type="image/png">
        <link rel="apple-touch-icon" href="/asset/miguna-logo/apple-touch-icon.png?v=3">

        @if(empty($isSensitiveRoute))
            <link rel="canonical" href="{{ $meta['canonical'] ?? url()->current() }}">
        @endif

        {{-- SEO Meta Tags & Open Graph --}}
        @isset($meta)
            @if(!empty($meta['description']))
                <meta name="description" content="{{ $meta['description'] }}">
            @endif
            <meta property="og:title" content="{{ $meta['title'] ?? config('app.name') }}">
            <meta property="og:description" content="{{ $meta['description'] ?? '' }}">
            <meta property="og:image" content="{{ isset($meta['image']) ? asset($meta['image']) : asset('/images/og-default.png') }}">
            <meta property="og:type" content="{{ $meta['type'] ?? 'website' }}">
            <meta property="og:url" content="{{ $meta['canonical'] ?? url()->current() }}">
            <meta name="twitter:card" content="summary_large_image">
            @if(!empty($meta['json_ld']) && is_array($meta['json_ld']))
                @foreach($meta['json_ld'] as $schema)
                    <script type="application/ld+json">{!! json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) !!}</script>
                @endforeach
            @endif
        @endisset

        {{-- Google Tag Manager --}}
        @if(!empty($gtmId))
        <script>
            window.__MIGUNA_GTM_ID__ = @json($gtmId);
            // Define dataLayer and the gtag function.
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}

            // Default consent to 'denied' (Google Consent Mode v2).
            gtag('consent', 'default', {
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'analytics_storage': 'denied'
            });

            // Update consent if previously granted.
            if(localStorage.getItem('cookie_consent') === 'accepted') {
                gtag('consent', 'update', {
                    'ad_storage': 'granted',
                    'ad_user_data': 'granted',
                    'ad_personalization': 'granted',
                    'analytics_storage': 'granted'
                });
            }
        </script>
        <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer',@json($gtmId));</script>
        @endif
        {{-- End Google Tag Manager --}}

        @if(!empty($metaPixelId))
        <script>
            window.__MIGUNA_META_PIXEL_ID__ = @json($metaPixelId);
        </script>
        @endif

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ !empty($meta['title']) ? $meta['title'] : \App\Support\TitlebarHelper::getBrand() }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        {{-- Google Tag Manager (noscript) --}}
        @if(!empty($gtmId))
        <noscript><iframe src="https://www.googletagmanager.com/ns.html?id={{ urlencode($gtmId) }}"
        height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
        @endif
        {{-- End Google Tag Manager (noscript) --}}
        
        <x-inertia::app />
    </body>
</html>
