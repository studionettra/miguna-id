@extends('emails.layouts.miguna')

@php
    $resolvedSite = $siteName ?? $brandSiteName ?? config('app.name', 'Miguna');
@endphp

@section('title', 'Jawaban Pertanyaan Produk - '.$resolvedSite)
@section('preheader', 'Tim '.$resolvedSite.' telah menjawab pertanyaan Anda pada produk '.($question->product?->title ?? 'kami').'.')
@section('header_subtitle', 'Tanya Jawab Produk')

@section('content')
    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #313A2E;">
        Halo {{ $question->user?->name ?? $question->asker_name }},
    </p>

    <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.65; color: #3F3F46;">
        Tim kami telah menjawab pertanyaan Anda pada produk <strong style="color: #18181B;">{{ $question->product?->title ?? 'produk kami' }}</strong>.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FAFAFA; border: 1px solid #E4E4E7; border-radius: 12px; margin-bottom: 14px;">
        <tr>
            <td style="padding: 14px 16px; font-size: 13px; line-height: 1.6; color: #52525B;">
                <div style="font-weight: 700; color: #313A2E; margin-bottom: 4px;">Pertanyaan Anda:</div>
                {!! nl2br(e($question->question)) !!}
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F4F5; border-left: 3px solid #ED2144; border-radius: 10px; margin-bottom: 22px;">
        <tr>
            <td style="padding: 16px; font-size: 14px; line-height: 1.65; color: #27272A;">
                <div style="font-weight: 700; color: #313A2E; margin-bottom: 4px;">Jawaban Tim {{ $resolvedSite }}:</div>
                {!! nl2br(e($question->answer ?? '')) !!}
            </td>
        </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0 8px 0;">
        <tr>
            <td align="center">
                <a href="{{ $productUrl }}" target="_blank" rel="noopener" class="email-cta" style="display: inline-block; background-color: #ED2144; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 28px; border-radius: 10px;">
                    Lihat Halaman Produk
                </a>
            </td>
        </tr>
    </table>
@endsection

@section('fallback_url', $productUrl)
