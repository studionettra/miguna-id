<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="id">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>@yield('title', ($brandSiteName ?? config('app.name', 'Miguna')))</title>
    <style type="text/css">
        body {
            margin: 0;
            padding: 0;
            width: 100% !important;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
            background-color: #F4F5F4;
            font-family: 'Plus Jakarta Sans', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #27272A;
        }
        table {
            border-collapse: collapse;
            mso-table-lspace: 0pt;
            mso-table-rspace: 0pt;
        }
        img {
            border: 0;
            outline: none;
            text-decoration: none;
            -ms-interpolation-mode: bicubic;
        }
        a {
            color: #ED2144;
        }
        @media only screen and (max-width: 620px) {
            .email-wrapper {
                padding: 16px 10px !important;
            }
            .email-card {
                width: 100% !important;
                border-radius: 12px !important;
            }
            .email-header,
            .email-body,
            .email-footer {
                padding-left: 20px !important;
                padding-right: 20px !important;
            }
            .email-cta {
                display: block !important;
                width: 100% !important;
                box-sizing: border-box !important;
                text-align: center !important;
            }
        }
    </style>
</head>
@php
    $resolvedSiteName = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
    $resolvedSupportEmail = $supportEmail ?? $brandSupportEmail ?? 'support@miguna.id';
    $resolvedContactPhone = $brandContactPhone ?? '';
    $resolvedAddress = $brandAddress ?? '';
    $resolvedAppUrl = $brandAppUrl ?? rtrim((string) config('app.url', 'https://miguna.id'), '/');
    $logoFilePath = public_path('asset/miguna-logo/miguna-logo-dark.png');
    $logoSrc = (isset($message) && is_object($message) && method_exists($message, 'embed') && file_exists($logoFilePath))
        ? $message->embed($logoFilePath)
        : asset('asset/miguna-logo/miguna-logo-dark.png');
@endphp
<body style="margin: 0; padding: 0; background-color: #F4F5F4; font-family: 'Plus Jakarta Sans', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #27272A;">
    @hasSection('preheader')
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
        @yield('preheader')
        &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>
    @endif

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F5F4; width: 100%;">
        <tr>
            <td align="center" class="email-wrapper" style="padding: 28px 16px;">
                <table role="presentation" class="email-card" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; background-color: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 16px; overflow: hidden;">
                    {{-- Primary Crimson Accent Strip --}}
                    <tr>
                        <td style="height: 4px; background-color: #ED2144; background-image: linear-gradient(90deg, #ED2144 0%, #F85A89 100%); font-size: 0; line-height: 0;">&nbsp;</td>
                    </tr>

                    {{-- Deep Charcoal Olive Brand Header --}}
                    <tr>
                        <td class="email-header" style="background-color: #313A2E; padding: 24px 28px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="left" valign="middle">
                                        <a href="{{ $resolvedAppUrl }}" target="_blank" rel="noopener" style="display: inline-block; text-decoration: none;">
                                            <img src="{{ $logoSrc }}" alt="{{ $resolvedSiteName }}" width="126" height="30" style="display: block; width: 126px; height: 30px; border: 0; color: #FFFFFF; font-size: 20px; font-weight: 700; letter-spacing: -0.02em;" />
                                        </a>
                                    </td>
                                    @hasSection('status_badge')
                                    <td align="right" valign="middle" style="padding-left: 12px;">
                                        @yield('status_badge')
                                    </td>
                                    @endif
                                </tr>
                            </table>
                            @hasSection('header_subtitle')
                            <p style="margin: 12px 0 0 0; font-size: 13px; line-height: 1.5; color: #D4DDD1;">
                                @yield('header_subtitle')
                            </p>
                            @endif
                        </td>
                    </tr>

                    {{-- Main Content --}}
                    <tr>
                        <td class="email-body" style="padding: 28px; color: #27272A; font-size: 14px; line-height: 1.65;">
                            @yield('content')

                            @hasSection('fallback_url')
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 24px; border-top: 1px solid #E4E4E7;">
                                <tr>
                                    <td style="padding-top: 16px; font-size: 12px; line-height: 1.6; color: #71717A;">
                                        Jika tombol di atas tidak berfungsi, salin dan tempel tautan berikut ke peramban Anda:<br />
                                        <a href="@yield('fallback_url')" target="_blank" rel="noopener" style="color: #ED2144; word-break: break-all; text-decoration: underline;">@yield('fallback_url')</a>
                                    </td>
                                </tr>
                            </table>
                            @endif
                        </td>
                    </tr>

                    {{-- Official Brand Footer --}}
                    <tr>
                        <td class="email-footer" style="background-color: #F9FAFB; border-top: 1px solid #E4E4E7; padding: 20px 28px;">
                            <p style="margin: 0 0 6px 0; font-size: 12px; line-height: 1.6; color: #52525B;">
                                Butuh bantuan? Hubungi tim <strong style="color: #313A2E;">{{ $resolvedSiteName }}</strong> di
                                <a href="mailto:{{ $resolvedSupportEmail }}" style="color: #ED2144; text-decoration: none; font-weight: 600;">{{ $resolvedSupportEmail }}</a>@if($resolvedContactPhone !== '') &middot; WhatsApp: {{ $resolvedContactPhone }}@endif
                            </p>
                            @if($resolvedAddress !== '')
                            <p style="margin: 0 0 6px 0; font-size: 12px; line-height: 1.5; color: #71717A;">
                                {{ $resolvedAddress }}
                            </p>
                            @endif
                            <p style="margin: 8px 0 0 0; font-size: 11px; line-height: 1.5; color: #A1A1AA;">
                                Email ini dikirim otomatis oleh sistem {{ $resolvedSiteName }}.<br />
                                &copy; {{ date('Y') }} {{ $resolvedSiteName }}. Hak cipta dilindungi undang-undang.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
