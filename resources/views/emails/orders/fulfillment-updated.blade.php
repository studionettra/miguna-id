@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
    $productTitle = $orderItem->product->title ?? 'Produk Digital';
    $variationName = $orderItem->productVariation->name ?? 'Varian Layanan';
    $orderNumber = $order->order_number ?? (string) $orderItem->order_id;
@endphp

@section('title', 'Update Jadwal Layanan - '.$resolvedSite)
@section('preheader', 'Status layanan '.$productTitle.' (#'.$orderNumber.'): '.$statusLabel)
@section('header_subtitle', 'Layanan Pendampingan — #'.$orderNumber)

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $recipientName }},
    </p>

    <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        @if ($notificationType === 'reminder_24h')
            Ini adalah pengingat bahwa sesi pendampingan Anda untuk <strong style="color: #18181B;">{{ $productTitle }} ({{ $variationName }})</strong> dijadwalkan besok.
        @elseif ($notificationType === 'reminder_1h')
            Sesi pendampingan Anda untuk <strong style="color: #18181B;">{{ $productTitle }} ({{ $variationName }})</strong> akan dimulai sekitar 1 jam lagi.
        @elseif ($notificationType === 'reminder_unscheduled')
            Kami melihat Anda belum memilih jadwal sesi pendampingan untuk <strong style="color: #18181B;">{{ $productTitle }} ({{ $variationName }})</strong>. Silakan pilih waktu yang paling nyaman agar tim kami dapat segera membantu Anda.
        @elseif ($notificationType === 'cancelled')
            Sesi pendampingan untuk <strong style="color: #18181B;">{{ $productTitle }} ({{ $variationName }})</strong> telah dibatalkan.
        @elseif ($orderItem->fulfillment_status === 'completed')
            Layanan pendampingan untuk <strong style="color: #18181B;">{{ $productTitle }} ({{ $variationName }})</strong> telah selesai dikerjakan. Terima kasih telah mempercayai {{ $resolvedSite }}.
        @else
            Terdapat pembaruan status atau jadwal layanan pendampingan untuk <strong style="color: #18181B;">{{ $productTitle }} ({{ $variationName }})</strong>.
        @endif
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F4F5; border-left: 3px solid #ED2144; border-radius: 10px; margin-bottom: 20px;">
        <tr>
            <td style="padding: 16px 18px; font-size: 13.5px; line-height: 1.7; color: #27272A;">
                <p style="margin: 0;"><strong>Pesanan:</strong> #{{ $orderNumber }}</p>
                <p style="margin: 4px 0 0 0;"><strong>Status Layanan:</strong> {{ $statusLabel }}</p>
                @if ($scheduledAtWib)
                    <p style="margin: 4px 0 0 0;"><strong>Jadwal Sesi:</strong> {{ $scheduledAtWib }} (±{{ $durationMinutes }} menit)</p>
                @endif
                @if ($orderItem->fulfillment_meeting_url && $orderItem->fulfillment_status !== 'completed' && $notificationType !== 'cancelled')
                    <p style="margin: 4px 0 0 0;">
                        <strong>Ruang Meeting:</strong>
                        <a href="{{ $orderItem->fulfillment_meeting_url }}" target="_blank" rel="noopener" style="color: #ED2144; font-weight: 600;">{{ $orderItem->fulfillment_meeting_url }}</a>
                    </p>
                @endif
                @if ($orderItem->fulfillment_notes)
                    <p style="margin: 8px 0 0 0; padding-top: 8px; border-top: 1px solid #E4E4E7;">
                        <strong>Catatan dari Tim:</strong><br>
                        {!! nl2br(e($orderItem->fulfillment_notes)) !!}
                    </p>
                @endif
            </td>
        </tr>
    </table>

    @if ($orderItem->fulfillment_status === 'scheduled' && $notificationType !== 'cancelled')
        <p style="margin: 0 0 18px 0; font-size: 13px; line-height: 1.6; color: #52525B;">
            Lampiran file kalender (<strong>.ics</strong>) disertakan pada email ini agar Anda dapat langsung menambahkan jadwal ke Google Calendar atau Apple Calendar. Mohon siapkan akun Google Anda saat sesi berlangsung — <strong>jangan pernah membagikan kata sandi akun Anda</strong>.
        </p>
    @endif

    @if ($orderItem->fulfillment_meeting_url && $orderItem->fulfillment_status === 'scheduled' && $notificationType !== 'cancelled')
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 12px 0 8px 0;">
            <tr>
                <td align="center">
                    <a href="{{ $orderItem->fulfillment_meeting_url }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #313A2E; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 12px 26px; border-radius: 10px;">
                        Buka Ruang Meeting
                    </a>
                </td>
            </tr>
        </table>
    @endif

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 12px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $ctaUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    {{ $ctaLabel }}
                </a>
            </td>
        </tr>
    </table>

    @if (! empty($reviewUrl) && ! empty($reviewLabel))
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFBEB; border: 1px solid #FDE68A; border-radius: 10px; margin: 20px 0 8px 0;">
            <tr>
                <td style="padding: 16px 18px; text-align: center; font-size: 13px; line-height: 1.6; color: #78350F;">
                    <p style="margin: 0 0 10px 0; font-weight: 700; color: #92400E;">
                        Bagaimana pengalaman sesi pendampingan Anda?
                    </p>
                    <p style="margin: 0 0 12px 0;">
                        @if (! empty($reviewRequiresAuth))
                            Masuk atau daftar akun menggunakan email pembelian Anda untuk menulis ulasan terverifikasi dan tetap mengakses panduan kapan saja.
                        @else
                            Luangkan 30 detik untuk membagikan ulasan terverifikasi agar membantu pembeli lainnya.
                        @endif
                    </p>
                    <a href="{{ $reviewUrl }}" target="_blank" rel="noopener" style="display: inline-block; background-color: #313A2E; color: #FFFFFF; text-decoration: none; font-size: 13px; font-weight: 700; padding: 10px 22px; border-radius: 8px;">
                        {{ $reviewLabel }}
                    </a>
                </td>
            </tr>
        </table>
    @endif
@endsection

@section('fallback_url', $ctaUrl)
