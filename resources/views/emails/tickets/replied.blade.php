@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
@endphp

@section('title', 'Balasan Tiket Bantuan - '.$resolvedSite)
@section('preheader', 'Ada balasan baru pada tiket bantuan #'.$ticket->ticket_number.' ('.$ticket->subject.').')
@section('header_subtitle', 'Tiket Bantuan — #'.$ticket->ticket_number)

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $ticket->user->name ?? 'Pelanggan' }},
    </p>

    <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Tim kami telah membalas tiket bantuan Anda mengenai <strong style="color: #18181B;">{{ $ticket->subject }}</strong>:
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F4F5; border-left: 3px solid #313A2E; border-radius: 10px; margin-bottom: 22px;">
        <tr>
            <td style="padding: 16px 18px; font-size: 14px; line-height: 1.65; color: #27272A;">
                {!! nl2br(e($reply->message)) !!}
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $ticketUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Lihat &amp; Balas Tiket
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $ticketUrl)
