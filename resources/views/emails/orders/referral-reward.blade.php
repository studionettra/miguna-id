<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Kupon Reward Referral - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Reward Program Referral</p>
        </div>

        <div style="padding: 28px;">
            <p style="margin: 0 0 14px; font-size: 15px;">Halo {{ $referrer->name }},</p>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
                Teman yang Anda ajak baru saja menyelesaikan transaksi pertamanya di {{ $siteName }}. Sebagai apresiasi, berikut kupon diskon personal khusus untuk akun Anda:
            </p>

            <div style="background: #fdf2f4; border: 1px dashed #ED2144; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 20px;">
                <p style="margin: 0 0 6px; font-size: 12px; color: #71717a; text-transform: uppercase; letter-spacing: 0.05em;">Kode Kupon Personal Anda</p>
                <p style="margin: 0; font-size: 24px; font-weight: 800; color: #ED2144; letter-spacing: 0.08em;">{{ $coupon->code }}</p>
                <p style="margin: 8px 0 0; font-size: 13px; color: #3f3f46;">
                    Diskon <strong>{{ rtrim(rtrim(number_format($coupon->discount_amount, 2, '.', ''), '0'), '.') }}%</strong>
                    @if($coupon->min_purchase)
                        &middot; Minimal belanja Rp{{ number_format((float) $coupon->min_purchase, 0, ',', '.') }}
                    @endif
                </p>
                @if($coupon->valid_until)
                    <p style="margin: 4px 0 0; font-size: 12px; color: #71717a;">
                        Berlaku hingga {{ $coupon->valid_until->translatedFormat('d F Y') }}
                    </p>
                @endif
            </div>

            <p style="margin: 0 0 22px;">
                <a href="{{ $catalogUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Gunakan di Katalog Produk
                </a>
            </p>

            <p style="margin: 0; font-size: 12px; color: #71717a; line-height: 1.6;">
                Kupon ini hanya dapat digunakan satu kali pada akun Anda. Jika ada pertanyaan, hubungi kami di {{ $supportEmail }}.
            </p>
        </div>
    </div>
</body>
</html>
