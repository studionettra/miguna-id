@extends('emails.layouts.miguna')

@php
    $resolvedStatusUrl = $statusUrl ?? ($order->user_id !== null
        ? route('member.orders.show', ['order' => $order->id])
        : route('checkout.status', [
            'order' => $order->id,
            'token' => $order->access_token,
        ]));
    $dueMinutes = max(1, (int) config('services.doku.payment_due_date', 60));
    $primaryUrl = $order->payment_url ?: $resolvedStatusUrl;
@endphp

@section('title', 'Menunggu Pembayaran Pesanan '.$order->order_number)
@section('preheader', 'Pesanan '.$order->order_number.' sebesar Rp '.number_format((float) $order->total_amount, 0, ',', '.').' menunggu pembayaran.')
@section('header_subtitle', 'Rincian Tagihan Pesanan — #'.$order->order_number)

@section('status_badge')
    <span style="display: inline-block; background-color: #FEF3C7; color: #92400E; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
        Menunggu
    </span>
@endsection

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $user->name ?? $order->customer_name ?? 'Pelanggan' }},
    </p>

    <p style="margin: 0 0 22px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Terima kasih telah memesan di {{ $brandSiteName ?? 'Miguna' }}. Pesanan Anda <strong style="color: #18181B;">#{{ $order->order_number }}</strong> sedang menunggu pembayaran. Selesaikan pembayaran dalam batas waktu {{ $dueMinutes }} menit agar akses produk digital langsung aktif secara otomatis.
    </p>

    {{-- Pending Summary Box --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFBEB; border: 1px solid #FDE68A; border-radius: 12px; margin-bottom: 22px;">
        <tr>
            <td style="padding: 18px 20px;">
                <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #92400E;">
                    Detail Tagihan
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 13px; color: #27272A;">
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Nomor Pesanan</td>
                        <td align="right" style="padding: 4px 0; font-weight: 600; color: #18181B;">#{{ $order->order_number }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Status Pesanan</td>
                        <td align="right" style="padding: 4px 0; font-weight: 700; color: #B45309;">Menunggu</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="padding-top: 10px; border-bottom: 1px solid #FDE68A; font-size: 0; line-height: 0;">&nbsp;</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0 0 0; font-size: 14px; font-weight: 700; color: #313A2E;">Total Pembayaran</td>
                        <td align="right" style="padding: 10px 0 0 0; font-size: 16px; font-weight: 800; color: #313A2E;">
                            Rp {{ number_format((float) $order->total_amount, 0, ',', '.') }}
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    @if($order->relationLoaded('items') && $order->items->isNotEmpty())
    <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #313A2E;">
        Produk dalam Pesanan
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border: 1px solid #E4E4E7; border-radius: 12px; overflow: hidden; margin-bottom: 22px;">
        <tbody>
            @foreach($order->items as $item)
            <tr>
                <td style="padding: 11px 14px; border-bottom: 1px solid #F4F4F5; font-size: 13px; color: #18181B;">
                    <strong>{{ $item->product?->title ?? 'Produk Digital' }}</strong>
                    @if(($item->quantity ?? 1) > 1)
                        <span style="color: #71717A;">(x{{ $item->quantity }})</span>
                    @endif
                    @if($item->productVariation)
                        <div style="font-size: 12px; color: #71717A; margin-top: 2px;">{{ $item->productVariation->name }}</div>
                    @endif
                </td>
                <td align="right" style="padding: 11px 14px; border-bottom: 1px solid #F4F4F5; font-size: 13px; font-weight: 600; color: #18181B; white-space: nowrap;">
                    Rp {{ number_format((float) $item->price * ($item->quantity ?? 1), 0, ',', '.') }}
                </td>
            </tr>
            @endforeach
        </tbody>
    </table>
    @endif

    @if($order->payment_url)
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0 16px 0;">
        <tr>
            <td align="center">
                <a href="{{ $order->payment_url }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Bayar Sekarang
                </a>
            </td>
        </tr>
    </table>
    @endif

    <p style="margin: 0 0 18px 0; text-align: center; font-size: 13px; color: #52525B;">
        Atau pantau status pesanan melalui <a href="{{ $resolvedStatusUrl }}" target="_blank" rel="noopener" style="color: #ED2144; font-weight: 600; text-decoration: underline;">halaman status pesanan</a>.
    </p>

    <p style="margin: 0 0 10px 0; font-size: 13px; line-height: 1.6; color: #52525B;">
        Jika Anda sudah menyelesaikan pembayaran, silakan abaikan email ini. Konfirmasi pembayaran beserta tautan akses produk akan dikirim otomatis setelah transaksi terverifikasi.
    </p>

    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #27272A;">
        Terima kasih,<br />
        <strong style="color: #313A2E;">Tim {{ $brandSiteName ?? 'Miguna' }}</strong>
    </p>
@endsection

@section('fallback_url', $primaryUrl)
