@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
    $discountPercent = rtrim(rtrim(number_format((float) $coupon->discount_amount, 2, '.', ''), '0'), '.');
@endphp

@section('title', 'Kupon Reward Referral - '.$resolvedSite)
@section('preheader', 'Kupon diskon '.$discountPercent.'% ('.$coupon->code.') telah diterbitkan untuk akun Anda.')
@section('header_subtitle', 'Reward Program Referral')

@section('status_badge')
    <span style="display: inline-block; background-color: #FDF2F4; color: #ED2144; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
        Kupon Aktif
    </span>
@endsection

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $referrer->name }},
    </p>

    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Teman yang Anda ajak baru saja menyelesaikan transaksi pertamanya di {{ $resolvedSite }}. Sebagai apresiasi, berikut kupon diskon personal khusus untuk akun Anda:
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FDF2F4; border: 1px dashed #ED2144; border-radius: 12px; margin-bottom: 22px;">
        <tr>
            <td align="center" style="padding: 20px 18px;">
                <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; color: #71717A; text-transform: uppercase; letter-spacing: 0.06em;">
                    Kode Kupon Personal Anda
                </p>
                <p style="margin: 0; font-size: 24px; font-weight: 800; color: #ED2144; letter-spacing: 0.08em; font-family: Consolas, Monaco, 'Courier New', monospace;">
                    {{ $coupon->code }}
                </p>
                <p style="margin: 10px 0 0 0; font-size: 13px; color: #3F3F46;">
                    Diskon <strong style="color: #313A2E;">{{ $discountPercent }}%</strong>
                    @if($coupon->min_purchase)
                        &middot; Minimal belanja Rp {{ number_format((float) $coupon->min_purchase, 0, ',', '.') }}
                    @endif
                </p>
                @if($coupon->valid_until)
                <p style="margin: 4px 0 0 0; font-size: 12px; color: #71717A;">
                    Berlaku hingga {{ $coupon->valid_until->translatedFormat('d F Y') }}
                </p>
                @endif
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 22px 0 18px 0;">
        <tr>
            <td align="center">
                <a href="{{ $catalogUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Lihat Katalog Produk
                </a>
            </td>
        </tr>
    </table>

    <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #71717A;">
        Kupon ini hanya dapat digunakan satu kali pada akun Anda.
    </p>
@endsection

@section('fallback_url', $catalogUrl)
