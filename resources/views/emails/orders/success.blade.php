@extends('emails.layouts.miguna')

@php
    $orderActionUrl = $order->user_id !== null
        ? route('member.orders.show', $order->id)
        : route('checkout.status', ['order' => $order->id, 'token' => $order->access_token]);

    $paymentMethodLabel = match (strtolower((string) ($order->payment_method ?? ''))) {
        'free' => 'Gratis',
        'manual_admin' => 'Verifikasi Admin',
        '' => 'DOKU',
        default => strtoupper(str_replace('_', ' ', (string) $order->payment_method)),
    };

    $paidTimestamp = $order->paid_at ?? $order->created_at;
    $formattedPaidDate = $paidTimestamp ? $paidTimestamp->translatedFormat('d F Y, H:i').' WIB' : '-';
@endphp

@section('title', 'Pembayaran Berhasil untuk Pesanan '.$order->order_number)
@section('preheader', 'Pembayaran untuk pesanan '.$order->order_number.' telah terverifikasi. Akses produk digital dan faktur PDF Anda sekarang.')
@section('header_subtitle', 'Konfirmasi Pembayaran & Akses Produk — #'.$order->order_number)

@section('status_badge')
    <span style="display: inline-block; background-color: #DCFCE7; color: #166534; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
        Lunas
    </span>
@endsection

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $user->name ?? $order->customer_name ?? 'Pelanggan' }},
    </p>

    <p style="margin: 0 0 22px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Pembayaran untuk pesanan Anda <strong style="color: #18181B;">#{{ $order->order_number }}</strong> telah terverifikasi. Produk digital pada pesanan ini sudah aktif dan dapat diakses kapan saja melalui tautan di bawah.
    </p>

    {{-- Payment Receipt Summary Box --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 12px; margin-bottom: 24px;">
        <tr>
            <td style="padding: 18px 20px;">
                <p style="margin: 0 0 12px 0; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #166534;">
                    Ringkasan Pembayaran
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 13px; color: #27272A;">
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Nomor Pesanan</td>
                        <td align="right" style="padding: 4px 0; font-weight: 600; color: #18181B;">#{{ $order->order_number }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Tanggal Pembayaran</td>
                        <td align="right" style="padding: 4px 0; font-weight: 600; color: #18181B;">{{ $formattedPaidDate }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Metode Pembayaran</td>
                        <td align="right" style="padding: 4px 0; font-weight: 600; color: #18181B;">{{ $paymentMethodLabel }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 4px 0; color: #52525B;">Status Pesanan</td>
                        <td align="right" style="padding: 4px 0; font-weight: 700; color: #166534;">Lunas</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="padding-top: 10px; border-bottom: 1px solid #BBF7D0; font-size: 0; line-height: 0;">&nbsp;</td>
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

    {{-- Purchased Items Table --}}
    <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #313A2E;">
        Rincian Produk
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border: 1px solid #E4E4E7; border-radius: 12px; overflow: hidden; margin-bottom: 22px;">
        <thead>
            <tr style="background-color: #F9FAFB;">
                <th align="left" style="padding: 11px 14px; font-size: 12px; font-weight: 700; color: #52525B; border-bottom: 1px solid #E4E4E7;">Produk</th>
                <th align="right" style="padding: 11px 14px; font-size: 12px; font-weight: 700; color: #52525B; border-bottom: 1px solid #E4E4E7; white-space: nowrap;">Harga</th>
            </tr>
        </thead>
        <tbody>
            @foreach($order->items as $item)
            <tr>
                <td style="padding: 12px 14px; border-bottom: 1px solid #F4F4F5; vertical-align: top;">
                    <div style="font-size: 14px; font-weight: 600; color: #18181B;">
                        {{ $item->product?->title ?? 'Produk Digital' }}
                        @if(($item->quantity ?? 1) > 1)
                            <span style="font-size: 12px; font-weight: 500; color: #71717A;">(x{{ $item->quantity }})</span>
                        @endif
                    </div>
                    @if($item->productVariation)
                        <div style="margin-top: 2px; font-size: 12px; color: #71717A;">{{ $item->productVariation->name }}</div>
                    @endif
                    @if($item->productVariation && filled($item->productVariation->post_purchase_note))
                        <div style="margin-top: 8px; font-size: 12px; line-height: 1.5; background-color: #FFFBEB; border: 1px solid #FDE68A; padding: 7px 10px; border-radius: 6px; color: #92400E;">
                            {{ $item->productVariation->post_purchase_note }}
                        </div>
                    @endif
                    @if($item->license)
                        <div style="margin-top: 8px; font-size: 12px; background-color: #F4F4F5; border: 1px solid #E4E4E7; padding: 7px 10px; border-radius: 6px; font-family: Consolas, Monaco, 'Courier New', monospace; color: #18181B;">
                            <strong>Kunci Lisensi:</strong> {{ $item->license->license_key }}
                        </div>
                    @endif
                </td>
                <td align="right" style="padding: 12px 14px; border-bottom: 1px solid #F4F4F5; vertical-align: top; font-size: 13px; font-weight: 600; color: #18181B; white-space: nowrap;">
                    Rp {{ number_format((float) $item->price * ($item->quantity ?? 1), 0, ',', '.') }}
                </td>
            </tr>
            @endforeach
        </tbody>
        @if((float) ($order->discount_amount ?? 0) > 0)
        <tfoot>
            <tr style="background-color: #FAFAFA;">
                <td style="padding: 8px 14px; font-size: 12px; color: #52525B;">Subtotal</td>
                <td align="right" style="padding: 8px 14px; font-size: 12px; color: #52525B; white-space: nowrap;">
                    Rp {{ number_format((float) ($order->subtotal ?? $order->total_amount), 0, ',', '.') }}
                </td>
            </tr>
            <tr style="background-color: #FAFAFA;">
                <td style="padding: 6px 14px; font-size: 12px; color: #166534;">
                    Diskon{{ $order->coupon_code ? ' ('.$order->coupon_code.')' : '' }}
                </td>
                <td align="right" style="padding: 6px 14px; font-size: 12px; font-weight: 600; color: #166534; white-space: nowrap;">
                    - Rp {{ number_format((float) $order->discount_amount, 0, ',', '.') }}
                </td>
            </tr>
            <tr style="background-color: #F9FAFB;">
                <td style="padding: 10px 14px; font-size: 13px; font-weight: 700; color: #313A2E; border-top: 1px solid #E4E4E7;">Total</td>
                <td align="right" style="padding: 10px 14px; font-size: 14px; font-weight: 800; color: #313A2E; border-top: 1px solid #E4E4E7; white-space: nowrap;">
                    Rp {{ number_format((float) $order->total_amount, 0, ',', '.') }}
                </td>
            </tr>
        </tfoot>
        @endif
    </table>

    {{-- Google Drive Restricted Notice --}}
    @if($order->items->contains(fn ($item) => $item->productVariation?->access_strategy === 'gdrive_restricted'))
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 10px; margin-bottom: 22px;">
        <tr>
            <td style="padding: 14px 16px; font-size: 13px; line-height: 1.6; color: #1E40AF;">
                <strong>Akses Google Drive Terbatas:</strong> Izin baca Google Drive untuk produk pada pesanan ini diberikan khusus ke alamat email Google <strong>{{ $order->google_email ?: $order->customer_email }}</strong>.
            </td>
        </tr>
    </table>
    @endif

    {{-- Primary CTA --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0;">
        <tr>
            <td align="center">
                <a href="{{ $orderActionUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Akses Produk Anda
                </a>
            </td>
        </tr>
    </table>

    {{-- Guest Account Reminder --}}
    @if(isset($user->is_guest) && $user->is_guest)
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFBEB; border: 1px solid #FDE68A; border-radius: 12px; margin-bottom: 22px;">
        <tr>
            <td style="padding: 18px 20px;">
                <p style="margin: 0 0 6px 0; font-size: 14px; font-weight: 700; color: #92400E;">
                    Simpan Pesanan di Dasbor Member
                </p>
                <p style="margin: 0 0 14px 0; font-size: 13px; line-height: 1.6; color: #78350F;">
                    Pesanan ini dilakukan sebagai Tamu. Daftar akun menggunakan alamat email <strong>{{ $user->email }}</strong> agar riwayat pesanan dan tautan unduhan tersimpan permanen di Dasbor Member.
                </p>
                <a href="{{ url('/register') }}" target="_blank" rel="noopener" style="display: inline-block; background-color: #313A2E; color: #FFFFFF; text-decoration: none; font-size: 13px; font-weight: 600; padding: 9px 18px; border-radius: 8px;">
                    Daftar Akun
                </a>
            </td>
        </tr>
    </table>
    @endif

    <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.6; color: #52525B;">
        Faktur pembayaran (PDF) juga kami lampirkan pada email ini sebagai bukti transaksi Anda.
    </p>
    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #27272A;">
        Terima kasih telah berbelanja di {{ $brandSiteName ?? 'Miguna' }},<br />
        <strong style="color: #313A2E;">Tim {{ $brandSiteName ?? 'Miguna' }}</strong>
    </p>
@endsection

@section('fallback_url', $orderActionUrl)
