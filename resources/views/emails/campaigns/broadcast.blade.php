<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>{{ $campaign->subject }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">{{ $campaign->title }}</p>
        </div>
        <div style="padding: 28px;">
            <p style="margin: 0 0 14px; font-size: 15px;">Halo {{ $recipient->name }},</p>
            <div style="margin: 0 0 22px; font-size: 14px; line-height: 1.7; color: #3f3f46;">
                {!! nl2br(e($campaign->body)) !!}
            </div>
            <p style="margin: 0;">
                <a href="{{ $catalogUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Lihat Katalog Produk
                </a>
            </p>
        </div>
    </div>
</body>
</html>
