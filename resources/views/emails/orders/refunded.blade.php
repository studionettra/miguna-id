<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Konfirmasi Pengembalian Dana - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Konfirmasi Pengembalian Dana #{{ $order->order_number }}</p>
        </div>

        <div style="padding: 28px;">
            <p style="margin: 0 0 14px; font-size: 15px;">Halo {{ $order->customer_name ?: ($order->user->name ?? 'Pelanggan') }},</p>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
                Pengembalian dana untuk pesanan <strong>#{{ $order->order_number }}</strong> telah diproses sebesar <strong>Rp{{ number_format((float) ($order->refund_amount ?? $order->total_amount), 0, ',', '.') }}</strong>.
            </p>

            @if($order->refund_reason)
                <div style="background: #f4f4f5; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px; color: #3f3f46;">
                    <strong>Catatan:</strong> {{ $order->refund_reason }}
                </div>
            @endif

            <p style="margin: 0 0 18px; font-size: 13px; line-height: 1.6; color: #52525b;">
                Sesuai kebijakan pengembalian dana, hak akses unduhan, kunci lisensi, dan izin Google Drive terkait pesanan ini telah dinonaktifkan.
            </p>

            <p style="margin: 0; font-size: 12px; color: #71717a;">
                Jika ada pertanyaan, silakan hubungi kami di {{ $supportEmail }}.
            </p>
        </div>
    </div>
</body>
</html>
