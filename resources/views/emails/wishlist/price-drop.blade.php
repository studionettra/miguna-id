<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Promo Wishlist - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Notifikasi Penurunan Harga Wishlist</p>
        </div>
        <div style="padding: 28px;">
            <p style="margin: 0 0 14px; font-size: 15px;">Halo {{ $user->name }},</p>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
                Produk <strong>{{ $product->title }}</strong> yang Anda simpan di Wishlist kini tersedia dengan harga lebih hemat:
            </p>
            <p style="margin: 0 0 22px; font-size: 18px; font-weight: 700; color: #ED2144;">
                Rp{{ number_format($currentPrice, 0, ',', '.') }}
                @if($previousPrice && $previousPrice > $currentPrice)
                    <span style="font-size: 13px; color: #71717a; text-decoration: line-through; margin-left: 8px; font-weight: 400;">
                        Rp{{ number_format($previousPrice, 0, ',', '.') }}
                    </span>
                @endif
            </p>
            <p style="margin: 0;">
                <a href="{{ $productUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Lihat Produk Sekarang
                </a>
            </p>
        </div>
    </div>
</body>
</html>
