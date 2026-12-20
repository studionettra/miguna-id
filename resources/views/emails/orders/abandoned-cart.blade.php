@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
@endphp

@section('title', 'Lanjutkan Pesanan Anda - '.$resolvedSite)
@section('preheader', 'Produk digital pilihan Anda masih tersimpan di Keranjang '.$resolvedSite.'.')
@section('header_subtitle', 'Pengingat Keranjang Belanja')

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $user->name }},
    </p>

    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Produk digital pilihan Anda masih tersimpan di Keranjang {{ $resolvedSite }}. Anda dapat melanjutkan pembayaran kapan saja melalui tautan di bawah ini:
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border: 1px solid #E4E4E7; border-radius: 12px; overflow: hidden; margin-bottom: 22px;">
        <tbody>
            @foreach($items as $item)
            <tr>
                <td style="padding: 12px 14px; border-bottom: 1px solid #F4F4F5; font-size: 14px; color: #18181B;">
                    <strong>{{ $item['title'] }}</strong>
                    @if(! empty($item['variation']))
                        <div style="font-size: 12px; color: #71717A; margin-top: 2px;">{{ $item['variation'] }}</div>
                    @endif
                </td>
                <td align="right" style="padding: 12px 14px; border-bottom: 1px solid #F4F4F5; font-size: 13px; font-weight: 600; color: #313A2E; white-space: nowrap;">
                    Rp {{ number_format((float) $item['price'], 0, ',', '.') }}
                </td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $cartUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Buka Keranjang Belanja
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $cartUrl)
