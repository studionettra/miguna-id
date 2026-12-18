<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Lanjutkan Pesanan Anda - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Pengingat Keranjang Belanja</p>
        </div>

        <div style="padding: 28px;">
            <p style="margin: 0 0 14px; font-size: 15px;">Halo {{ $user->name }},</p>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
                Produk digital pilihan Anda masih tersimpan di keranjang belanja {{ $siteName }}. Anda dapat melanjutkan pembayaran kapan saja melalui tautan di bawah ini:
            </p>

            <ul style="margin: 0 0 22px; padding-left: 18px; font-size: 14px; color: #27272a; line-height: 1.7;">
                @foreach($items as $item)
                    <li>
                        <strong>{{ $item['title'] }}</strong>
                        @if($item['variation'])
                            ({{ $item['variation'] }})
                        @endif
                        — Rp{{ number_format($item['price'], 0, ',', '.') }}
                    </li>
                @endforeach
            </ul>

            <p style="margin: 0 0 24px;">
                <a href="{{ $cartUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Buka Keranjang Belanja
                </a>
            </p>

            <p style="margin: 0; font-size: 12px; color: #71717a;">
                Butuh bantuan memilih produk? Hubungi kami di {{ $supportEmail }}.
            </p>
        </div>
    </div>
</body>
</html>
