@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
    $productTitle = $orderItem->product->title ?? 'Produk Digital';
    $variationName = $orderItem->productVariation->name ?? 'Layanan Pendampingan';
    $orderNumber = $order->order_number ?? (string) $orderItem->order_id;
    $customerName = $order->customer_name ?? ($order->user->name ?? 'Pelanggan');
    $customerEmail = $order->customer_email ?? ($order->user->email ?? '-');
    $customerPhone = $order->customer_phone ?? '-';
@endphp

@section('title', ($isReschedule ? 'Ubah Jadwal Sesi' : 'Jadwal Sesi Baru').' - '.$resolvedSite)
@section('preheader', ($isReschedule ? 'Pembeli mengubah jadwal sesi' : 'Pembeli memilih jadwal sesi baru').' pesanan #'.$orderNumber.' ('.$newScheduleWib.').')
@section('header_subtitle', ($isReschedule ? 'Ubah Jadwal Sesi' : 'Jadwal Sesi Baru').' — #'.$orderNumber)

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo Tim {{ $resolvedSite }},
    </p>

    <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        @if ($isReschedule)
            Pembeli telah <strong>mengubah jadwal sesi</strong> pendampingan untuk pesanan <strong style="color: #18181B;">#{{ $orderNumber }}</strong>.
        @else
            Pembeli telah memilih <strong>jadwal sesi pendampingan baru</strong> untuk pesanan <strong style="color: #18181B;">#{{ $orderNumber }}</strong>.
        @endif
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F4F5; border-left: 3px solid #313A2E; border-radius: 10px; margin-bottom: 20px;">
        <tr>
            <td style="padding: 16px 18px; font-size: 13.5px; line-height: 1.7; color: #27272A;">
                <p style="margin: 0;"><strong>Pesanan:</strong> #{{ $orderNumber }}</p>
                <p style="margin: 4px 0 0 0;"><strong>Produk:</strong> {{ $productTitle }} ({{ $variationName }})</p>
                <p style="margin: 4px 0 0 0;"><strong>Pembeli:</strong> {{ $customerName }}</p>
                <p style="margin: 4px 0 0 0;"><strong>Email:</strong> {{ $customerEmail }}</p>
                <p style="margin: 4px 0 0 0;"><strong>WhatsApp:</strong> {{ $customerPhone }}</p>
                @if ($previousScheduleWib)
                    <p style="margin: 8px 0 0 0; padding-top: 8px; border-top: 1px solid #E4E4E7;">
                        <strong>Jadwal Sebelumnya:</strong> {{ $previousScheduleWib }}
                    </p>
                @endif
                <p style="margin: 4px 0 0 0;">
                    <strong>{{ $isReschedule ? 'Jadwal Baru' : 'Jadwal Sesi' }}:</strong> {{ $newScheduleWib }} (±{{ $durationMinutes }} menit)
                </p>
                @if ($booking->customer_note)
                    <p style="margin: 8px 0 0 0; padding-top: 8px; border-top: 1px solid #E4E4E7;">
                        <strong>Catatan Pembeli:</strong><br>
                        {!! nl2br(e($booking->customer_note)) !!}
                    </p>
                @endif
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 12px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $adminOrderUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Buka Detail Pesanan di Admin
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $adminOrderUrl)
