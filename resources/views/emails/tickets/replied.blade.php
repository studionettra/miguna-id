<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Balasan Tiket Bantuan - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Tiket Bantuan #{{ $ticket->ticket_number }}</p>
        </div>
        <div style="padding: 28px;">
            <p style="margin: 0 0 12px; font-size: 15px;">Halo {{ $ticket->user->name ?? 'Pelanggan' }},</p>
            <p style="margin: 0 0 16px; font-size: 14px; color: #3f3f46;">Tim kami telah membalas tiket bantuan Anda mengenai <strong>{{ $ticket->subject }}</strong>:</p>
            <div style="background: #f4f4f5; border-radius: 12px; padding: 16px; margin-bottom: 20px; font-size: 14px; line-height: 1.6; color: #27272a;">
                {!! nl2br(e($reply->message)) !!}
            </div>
            <p style="margin: 0;">
                <a href="{{ $ticketUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Lihat &amp; Balas Tiket
                </a>
            </p>
        </div>
    </div>
</body>
</html>
