<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Bagikan Ulasan Anda - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Pengingat Ulasan Pesanan #{{ $order->order_number }}</p>
        </div>

        <div style="padding: 28px;">
            <p style="margin: 0 0 14px; font-size: 15px;">Halo {{ $order->customer_name ?: ($order->user->name ?? 'Pelanggan') }},</p>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
                Terima kasih telah menggunakan produk digital dari {{ $siteName }}. Jika Anda sudah sempat mencoba produk pada pesanan <strong>#{{ $order->order_number }}</strong>, kami sangat menghargai ulasan jujur Anda untuk membantu pembeli lain dan meningkatkan kualitas produk kami.
            </p>

            <ul style="margin: 0 0 22px; padding-left: 18px; font-size: 14px; color: #27272a; line-height: 1.7;">
                @foreach($order->items as $item)
                    @if($item->product)
                        <li>{{ $item->product->title }}</li>
                    @endif
                @endforeach
            </ul>

            <p style="margin: 0 0 24px;">
                <a href="{{ $reviewUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Tulis Ulasan Sekarang
                </a>
            </p>

            <p style="margin: 0; font-size: 12px; color: #71717a; line-height: 1.6;">
                Jika Anda membutuhkan bantuan terkait produk ini, silakan balas email ini atau hubungi kami di {{ $supportEmail }}.
            </p>
        </div>
    </div>
</body>
</html>
