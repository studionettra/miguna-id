@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
    $refundAmountFormatted = number_format((float) ($order->refund_amount ?? $order->total_amount), 0, ',', '.');
@endphp

@section('title', 'Konfirmasi Pengembalian Dana - '.$resolvedSite)
@section('preheader', 'Pengembalian dana untuk pesanan #'.$order->order_number.' sebesar Rp '.$refundAmountFormatted.' telah diproses.')
@section('header_subtitle', 'Konfirmasi Pengembalian Dana — #'.$order->order_number)

@section('status_badge')
    <span style="display: inline-block; background-color: #FEE2E2; color: #991B1B; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
        Dikembalikan
    </span>
@endsection

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $order->customer_name ?: ($order->user->name ?? 'Pelanggan') }},
    </p>

    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Pengembalian dana untuk pesanan <strong style="color: #18181B;">#{{ $order->order_number }}</strong> telah diproses sebesar <strong style="color: #313A2E;">Rp {{ $refundAmountFormatted }}</strong>.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F9FAFB; border: 1px solid #E4E4E7; border-radius: 12px; margin-bottom: 18px;">
        <tr>
            <td style="padding: 16px 18px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 13px; color: #27272A;">
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Nomor Pesanan</td>
                        <td align="right" style="padding: 4px 0; font-weight: 600; color: #18181B;">#{{ $order->order_number }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Nominal Pengembalian</td>
                        <td align="right" style="padding: 4px 0; font-weight: 700; color: #313A2E;">Rp {{ $refundAmountFormatted }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    @if($order->refund_reason)
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F4F5; border-left: 3px solid #313A2E; border-radius: 8px; margin-bottom: 18px;">
        <tr>
            <td style="padding: 14px 16px; font-size: 13px; line-height: 1.6; color: #3F3F46;">
                <strong style="color: #18181B;">Catatan:</strong> {{ $order->refund_reason }}
            </td>
        </tr>
    </table>
    @endif

    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #52525B;">
        Sesuai kebijakan pengembalian dana, hak akses unduhan, kunci lisensi, dan izin Google Drive terkait pesanan ini telah dinonaktifkan.
    </p>
@endsection
