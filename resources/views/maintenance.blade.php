<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') === 'dark'])>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow, noarchive">
    <title>{{ $siteName }} | {{ $maintenance['title'] }}</title>
    @include('partials.og-meta', [
        'meta' => [
            'title' => $siteName.' | '.$maintenance['title'],
            'description' => $maintenance['message'] ?? '',
            'type' => 'website',
            'canonical' => url('/'),
        ],
    ])
    <link rel="icon" href="/favicon.ico?v=3" sizes="any">
    <link rel="icon" href="/asset/miguna-logo/miguna-icon.png?v=3" type="image/png">
    <link rel="apple-touch-icon" href="/asset/miguna-logo/apple-touch-icon.png?v=3">

    @fonts

    <script>
        (function () {
            try {
                var appearance = @json($appearance ?? 'system');
                var stored = localStorage.getItem('miguna-maintenance-theme');
                var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                var isDark = stored
                    ? stored === 'dark'
                    : (appearance === 'dark' || (appearance === 'system' && prefersDark));

                document.documentElement.classList.toggle('dark', isDark);
            } catch (e) {}
        })();
    </script>

    <style>
        :root {
            --bg-page: #f8f9f7;
            --bg-surface: #ffffff;
            --bg-subtle: #eff2ee;
            --text-primary: #313a2e;
            --text-secondary: #525c4f;
            --text-muted: #677264;
            --border-hairline: #313a2e21;
            --border-strong: #313a2e3d;
            --accent-crimson: #ed2144;
            --accent-rose: #f85a89;
            --accent-aa: #c91636;
            --accent-soft: #ed214414;
            --accent-border: #ed214433;
            --shadow-tinted: 0 24px 60px -18px #313a2e1f;
        }

        html.dark {
            --bg-page: #1d231b;
            --bg-surface: #252d23;
            --bg-subtle: #313a2e;
            --text-primary: #f5f6f4;
            --text-secondary: #c9d0c6;
            --text-muted: #9ea89b;
            --border-hairline: #f5f6f41f;
            --border-strong: #f5f6f438;
            --accent-crimson: #ed2144;
            --accent-rose: #f85a89;
            --accent-aa: #f85a89;
            --accent-soft: #f85a8924;
            --accent-border: #f85a8940;
            --shadow-tinted: 0 28px 70px -20px #0d110c8c;
        }

        *, *::before, *::after {
            box-sizing: border-box;
        }

        html, body {
            margin: 0;
            padding: 0;
            min-height: 100%;
            background-color: var(--bg-page);
            color: var(--text-primary);
            font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }

        ::selection {
            background: rgba(237, 33, 68, 0.20);
            color: #ed2144;
        }

        html.dark ::selection {
            background: rgba(248, 90, 137, 0.25);
            color: #f85a89;
        }

        .page {
            min-height: 100dvh;
            display: flex;
            flex-direction: column;
            position: relative;
            overflow-x: hidden;
            background-color: var(--bg-page);
        }

        .ambient-glow {
            position: fixed;
            top: 2rem;
            right: -3rem;
            width: 440px;
            height: 440px;
            border-radius: 9999px;
            background: radial-gradient(circle, rgba(237, 33, 68, 0.14) 0%, rgba(248, 90, 137, 0.06) 45%, transparent 72%);
            filter: blur(40px);
            pointer-events: none;
            z-index: 0;
        }

        .container {
            width: 100%;
            max-width: 1200px;
            margin: 0 auto;
            padding: 0 1.25rem;
            position: relative;
            z-index: 1;
        }

        @media (min-width: 640px) {
            .container {
                padding: 0 1.75rem;
            }
        }

        @media (min-width: 1024px) {
            .container {
                padding: 0 2.5rem;
            }
        }

        header {
            position: sticky;
            top: 0;
            z-index: 40;
            border-bottom: 1px solid var(--border-hairline);
            background: color-mix(in srgb, var(--bg-page) 90%, transparent);
            backdrop-filter: blur(12px);
        }

        .header-inner {
            height: 72px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
        }

        .brand {
            display: inline-flex;
            align-items: center;
            gap: 0.75rem;
            text-decoration: none;
            color: var(--text-primary);
        }

        .brand img {
            height: 30px;
            width: auto;
            object-fit: contain;
        }

        .logo-dark { display: none; }
        html.dark .logo-light { display: none; }
        html.dark .logo-dark { display: block; }

        .theme-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 40px;
            height: 40px;
            border-radius: 9999px;
            border: 1px solid var(--border-hairline);
            background: var(--bg-surface);
            color: var(--text-primary);
            cursor: pointer;
            transition: border-color 150ms ease, transform 150ms ease, background-color 150ms ease;
        }

        .theme-btn:hover {
            border-color: var(--border-strong);
        }

        .theme-btn:active {
            transform: scale(0.96);
        }

        .theme-btn:focus-visible {
            outline: none;
            box-shadow: 0 0 0 2px rgba(237, 33, 68, 0.5);
        }

        .icon-sun { display: none; }
        html.dark .icon-moon { display: none; }
        html.dark .icon-sun { display: block; }

        main {
            flex: 1;
            display: flex;
            align-items: center;
            padding: 2.5rem 0 3rem;
        }

        @media (min-width: 768px) {
            main {
                padding: 3.5rem 0;
            }
        }

        .hero-wrap {
            width: 100%;
            max-width: 720px;
            margin: 0 auto;
        }

        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.375rem 0.875rem;
            border-radius: 9999px;
            background: var(--accent-soft);
            border: 1px solid var(--accent-border);
            color: var(--accent-aa);
            font-size: 0.7rem;
            font-weight: 700;
            letter-spacing: 0.16em;
            text-transform: uppercase;
        }

        .status-dot {
            width: 7px;
            height: 7px;
            border-radius: 9999px;
            background: var(--accent-aa);
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.45; transform: scale(0.88); }
        }

        h1 {
            margin: 1.5rem 0 0;
            font-size: clamp(2.15rem, 4.8vw, 3.35rem);
            line-height: 1.1;
            letter-spacing: -0.025em;
            font-weight: 700;
            color: var(--text-primary);
        }

        .headline-accent {
            display: inline-block;
            font-weight: 600;
            font-style: italic;
            color: var(--accent-aa);
        }

        .lead {
            margin: 1.25rem 0 0;
            font-size: 1.05rem;
            line-height: 1.7;
            color: var(--text-secondary);
            max-width: 52ch;
            white-space: pre-line;
        }

        @media (min-width: 640px) {
            .lead {
                font-size: 1.125rem;
            }
        }

        .eta-box {
            margin-top: 2rem;
            padding: 1.5rem;
            border-radius: 1rem;
            background: var(--bg-surface);
            border: 1px solid var(--border-hairline);
            box-shadow: var(--shadow-tinted);
        }

        .eta-header {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            justify-content: space-between;
            gap: 0.5rem 1rem;
        }

        .eta-label {
            font-size: 0.7rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.14em;
            color: var(--text-muted);
            margin: 0;
        }

        .eta-date {
            margin: 0;
            font-size: 0.95rem;
            font-weight: 600;
            color: var(--text-primary);
        }

        .countdown-grid {
            margin-top: 1.15rem;
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 0.75rem;
        }

        .countdown-cell {
            background: var(--bg-page);
            border: 1px solid var(--border-hairline);
            border-radius: 0.75rem;
            padding: 0.95rem 0.5rem;
            text-align: center;
        }

        .countdown-value {
            display: block;
            font-size: clamp(1.4rem, 3.2vw, 1.95rem);
            font-weight: 700;
            line-height: 1.1;
            letter-spacing: -0.02em;
            font-variant-numeric: tabular-nums;
            color: var(--accent-aa);
        }

        .countdown-unit {
            display: block;
            margin-top: 0.3rem;
            font-size: 0.68rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: var(--text-muted);
        }

        .contact-bar {
            margin-top: 2rem;
            padding-top: 1.5rem;
            border-top: 1px solid var(--border-hairline);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem 1rem;
        }

        .contact-caption {
            font-size: 0.875rem;
            color: var(--text-muted);
        }

        .contact-link {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            max-width: 100%;
            overflow-wrap: anywhere;
            padding: 0.55rem 1rem;
            border-radius: 9999px;
            border: 1px solid var(--border-hairline);
            background: var(--bg-surface);
            color: var(--text-primary);
            font-size: 0.85rem;
            font-weight: 600;
            text-decoration: none;
            transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
        }

        .contact-link:hover {
            border-color: var(--border-strong);
            color: var(--accent-aa);
        }

        footer {
            border-top: 1px solid var(--border-hairline);
            padding: 1.5rem 0;
        }

        .footer-inner {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            font-size: 0.75rem;
            color: var(--text-muted);
        }
    </style>
</head>
<body>
    <div class="page">
        <div class="ambient-glow" aria-hidden="true"></div>

        <header>
            <div class="container header-inner">
                <div class="brand" aria-label="{{ $siteName }}">
                    <img src="/asset/miguna-logo/miguna-logo.webp" alt="{{ $siteName }}" class="logo-light">
                    <img src="/asset/miguna-logo/miguna-logo-dark.webp" alt="{{ $siteName }}" class="logo-dark">
                </div>

                <button type="button" id="theme-toggle" class="theme-btn" aria-label="Ganti tema tampilan" title="Ganti tema tampilan">
                    <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
                    </svg>
                    <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="4"/>
                        <path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
                    </svg>
                </button>
            </div>
        </header>

        <main>
            <div class="container">
                <section class="hero-wrap">
                    <span class="status-badge">
                        <span class="status-dot" aria-hidden="true"></span>
                        Sedang Dalam Persiapan
                    </span>

                    @php
                        $rawTitle = (string) ($maintenance['title'] ?? '');
                        $commaPos = mb_strpos($rawTitle, ',');
                        $titleLead = $commaPos !== false ? mb_substr($rawTitle, 0, $commaPos + 1) : $rawTitle;
                        $titleAccent = $commaPos !== false ? trim(mb_substr($rawTitle, $commaPos + 1)) : '';
                    @endphp

                    <h1>
                        {{ $titleLead }}@if($titleAccent !== '') <span class="headline-accent">{{ $titleAccent }}</span>@endif
                    </h1>

                    <p class="lead">{{ $maintenance['message'] }}</p>

                    @if(!empty($maintenance['eta_iso']) && !empty($maintenance['eta_formatted']))
                        <div class="eta-box" data-eta="{{ $maintenance['eta_iso'] }}" id="maintenance-eta">
                            <div class="eta-header">
                                <p class="eta-label">Perkiraan Kembali Aktif</p>
                                <p class="eta-date">{{ $maintenance['eta_formatted'] }}</p>
                            </div>
                            <div class="countdown-grid" id="countdown-grid" hidden>
                                <div class="countdown-cell">
                                    <span class="countdown-value" id="cd-days">00</span>
                                    <span class="countdown-unit">Hari</span>
                                </div>
                                <div class="countdown-cell">
                                    <span class="countdown-value" id="cd-hours">00</span>
                                    <span class="countdown-unit">Jam</span>
                                </div>
                                <div class="countdown-cell">
                                    <span class="countdown-value" id="cd-minutes">00</span>
                                    <span class="countdown-unit">Menit</span>
                                </div>
                                <div class="countdown-cell">
                                    <span class="countdown-value" id="cd-seconds">00</span>
                                    <span class="countdown-unit">Detik</span>
                                </div>
                            </div>
                        </div>
                    @endif

                    @php
                        $cleanWaPhone = preg_replace('/[^0-9]/', '', (string) ($contactPhone ?? ''));
                        if (is_string($cleanWaPhone) && str_starts_with($cleanWaPhone, '0')) {
                            $cleanWaPhone = '62'.substr($cleanWaPhone, 1);
                        }
                    @endphp

                    <div class="contact-bar">
                        <span class="contact-caption">Butuh bantuan?</span>
                        @if(!empty($supportEmail))
                            <a href="mailto:{{ $supportEmail }}" class="contact-link">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <rect width="20" height="16" x="2" y="4" rx="2"/>
                                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                                </svg>
                                <span>{{ $supportEmail }}</span>
                            </a>
                        @endif
                        @if(!empty($cleanWaPhone))
                            <a href="https://wa.me/{{ $cleanWaPhone }}" target="_blank" rel="noopener noreferrer" class="contact-link">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                                </svg>
                                <span>Chat WhatsApp</span>
                            </a>
                        @endif
                    </div>
                </section>
            </div>
        </main>

        <footer>
            <div class="container footer-inner">
                <span>&copy; {{ date('Y') }} {{ $siteName }}. Hak cipta dilindungi.</span>
                <span>Segera Hadir</span>
            </div>
        </footer>
    </div>

    <script>
        (function () {
            var toggle = document.getElementById('theme-toggle');
            if (toggle) {
                toggle.addEventListener('click', function () {
                    var isDark = document.documentElement.classList.toggle('dark');
                    try {
                        localStorage.setItem('miguna-maintenance-theme', isDark ? 'dark' : 'light');
                    } catch (e) {}
                });
            }

            var etaBox = document.getElementById('maintenance-eta');
            var grid = document.getElementById('countdown-grid');
            if (!etaBox || !grid) return;

            var targetMs = Date.parse(etaBox.getAttribute('data-eta') || '');
            if (!Number.isFinite(targetMs)) return;

            var pad = function (n) { return String(Math.max(0, n)).padStart(2, '0'); };
            var daysEl = document.getElementById('cd-days');
            var hoursEl = document.getElementById('cd-hours');
            var minutesEl = document.getElementById('cd-minutes');
            var secondsEl = document.getElementById('cd-seconds');

            function updateCountdown() {
                var diff = targetMs - Date.now();
                if (diff <= 0) {
                    grid.hidden = true;
                    return false;
                }
                grid.hidden = false;
                var totalSeconds = Math.floor(diff / 1000);
                var days = Math.floor(totalSeconds / 86400);
                var hours = Math.floor((totalSeconds % 86400) / 3600);
                var minutes = Math.floor((totalSeconds % 3600) / 60);
                var seconds = totalSeconds % 60;

                if (daysEl) daysEl.textContent = pad(days);
                if (hoursEl) hoursEl.textContent = pad(hours);
                if (minutesEl) minutesEl.textContent = pad(minutes);
                if (secondsEl) secondsEl.textContent = pad(seconds);
                return true;
            }

            if (updateCountdown()) {
                var timer = setInterval(function () {
                    if (!updateCountdown()) {
                        clearInterval(timer);
                    }
                }, 1000);
            }
        })();
    </script>
</body>
</html>
