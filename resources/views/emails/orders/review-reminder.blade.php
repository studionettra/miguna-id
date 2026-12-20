@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
@endphp

@section('title', 'Bagikan Ulasan Anda - '.$resolvedSite)
@section('preheader', 'Bagikan ulasan Anda untuk produk pada pesanan #'.$order->order_number.' di '.$resolvedSite.'.')
@section('header_subtitle', 'Pengingat Ulasan Pesanan — #'.$order->order_number)

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $order->customer_name ?: ($order->user->name ?? 'Pelanggan') }},
    </p>

    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Terima kasih telah menggunakan produk digital dari {{ $resolvedSite }}. Jika Anda sudah sempat mencoba produk pada pesanan <strong style="color: #18181B;">#{{ $order->order_number }}</strong>, kami sangat menghargai ulasan jujur Anda untuk membantu pembeli lain dan meningkatkan kualitas produk kami.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F9FAFB; border: 1px solid #E4E4E7; border-radius: 12px; margin-bottom: 22px;">
        <tr>
            <td style="padding: 14px 18px;">
                <ul style="margin: 0; padding-left: 18px; font-size: 14px; color: #27272A; line-height: 1.75;">
                    @foreach($order->items as $item)
                        @if($item->product)
                            <li><strong>{{ $item->product->title }}</strong></li>
                        @endif
                    @endforeach
                </ul>
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $reviewUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Tulis Ulasan Sekarang
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $reviewUrl)
