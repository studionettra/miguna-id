@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
@endphp

@section('title', 'Promo Wishlist - '.$resolvedSite)
@section('preheader', 'Harga produk '.$product->title.' di Wishlist Anda turun menjadi Rp '.number_format((float) $currentPrice, 0, ',', '.').'.')
@section('header_subtitle', 'Notifikasi Penurunan Harga Wishlist')

@section('status_badge')
    <span style="display: inline-block; background-color: #FDF2F4; color: #ED2144; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
        Harga Turun
    </span>
@endsection

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $user->name }},
    </p>

    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Produk <strong style="color: #18181B;">{{ $product->title }}</strong> yang Anda simpan di Wishlist kini tersedia dengan harga lebih hemat:
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FDF2F4; border: 1px solid #FECDD3; border-radius: 12px; margin-bottom: 24px;">
        <tr>
            <td align="center" style="padding: 18px 20px;">
                <p style="margin: 0; font-size: 22px; font-weight: 800; color: #ED2144;">
                    Rp {{ number_format((float) $currentPrice, 0, ',', '.') }}
                    @if($previousPrice && $previousPrice > $currentPrice)
                        <span style="font-size: 14px; color: #71717A; text-decoration: line-through; margin-left: 8px; font-weight: 500;">
                            Rp {{ number_format((float) $previousPrice, 0, ',', '.') }}
                        </span>
                    @endif
                </p>
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $productUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Lihat Produk Sekarang
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $productUrl)
