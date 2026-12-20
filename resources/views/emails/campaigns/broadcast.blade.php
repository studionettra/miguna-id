@extends('emails.layouts.miguna')

@section('title', $campaign->subject)
@section('preheader', \Illuminate\Support\Str::limit(strip_tags((string) $campaign->body), 120))
@section('header_subtitle', $campaign->title)

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $recipient->name }},
    </p>

    <div style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.7; color: #3F3F46;">
        {!! nl2br(e($campaign->body)) !!}
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $catalogUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Lihat Katalog Produk
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $catalogUrl)
