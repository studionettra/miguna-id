<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Faktur {{ $order->order_number }}</title>
    <style>
        body { font-family: sans-serif; color: #333; line-height: 1.5; font-size: 14px; }
        .header { text-align: center; border-bottom: 2px solid #ED2144; margin-bottom: 20px; padding-bottom: 12px; }
        .invoice-title { font-size: 24px; font-weight: bold; margin: 0; text-transform: uppercase; }
        .details { margin-bottom: 30px; }
        .details th { text-align: left; padding-right: 20px; }
        .items { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        .items th, .items td { border: 1px solid #ddd; padding: 10px; }
        .items th { background-color: #f8f9fa; }
        .items .text-right { text-align: right; }
        .total-row th, .total-row td { font-weight: bold; }
        .footer { text-align: center; font-size: 12px; color: #777; margin-top: 50px; }
    </style>
</head>
<body>

    @php
        $logoPath = public_path('asset/miguna-logo/miguna-logo.png');
        $logoDataUri = file_exists($logoPath) ? 'data:image/png;base64,'.base64_encode(file_get_contents($logoPath)) : null;
    @endphp

    <div class="header">
        @if($logoDataUri)
            <img src="{{ $logoDataUri }}" alt="{{ $brandSiteName ?? 'Miguna' }}" style="height: 32px; width: auto; margin-bottom: 6px;">
        @else
            <p style="margin: 0 0 4px 0; font-weight: bold; font-size: 16px;">{{ $brandSiteName ?? 'Miguna' }}</p>
        @endif
        <h1 class="invoice-title">FAKTUR</h1>
        <p style="margin: 2px 0 0 0; color: #313A2E; font-weight: bold;">{{ $brandSiteName ?? 'Miguna' }}</p>
        @if(! empty($brandAddress))
            <p style="margin: 4px 0 0 0; color: #666; font-size: 12px;">{{ $brandAddress }}</p>
        @endif
    </div>

    <table class="details">
        <tr>
            <th>No. Faktur</th>
            <td>: {{ $order->order_number }}</td>
        </tr>
        <tr>
            <th>Tanggal</th>
            <td>: {{ $order->created_at->format('d M Y') }}</td>
        </tr>
        @php
            $statusLabel = match ($order->status) {
                'paid' => 'Lunas',
                'pending' => 'Menunggu',
                'refunded' => 'Dikembalikan',
                'failed' => 'Gagal',
                'cancelled' => 'Dibatalkan',
                'expired' => 'Kedaluwarsa',
                default => ucfirst((string) $order->status),
            };
        @endphp
        <tr>
            <th>Status</th>
            <td>: <span style="text-transform: uppercase; font-weight: bold; color: {{ $order->status === 'paid' ? 'green' : 'red' }};">{{ $statusLabel }}</span></td>
        </tr>
        <tr>
            <th>Pelanggan</th>
            <td>: {{ $user?->name ?? $order->customer_name ?? 'Tamu' }} ({{ $user?->email ?? $order->customer_email ?? '-' }})</td>
        </tr>
    </table>

    <table class="items">
        <thead>
            <tr>
                <th>Produk</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Harga Satuan</th>
                <th class="text-right">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach($order->items as $item)
            <tr>
                <td>{{ $item->product ? $item->product->title : 'Produk Digital' }}{{ $item->productVariation ? ' ('.$item->productVariation->name.')' : '' }}</td>
                <td class="text-right">{{ $item->quantity ?? 1 }}</td>
                <td class="text-right">Rp {{ number_format($item->price, 0, ',', '.') }}</td>
                <td class="text-right">Rp {{ number_format($item->price * ($item->quantity ?? 1), 0, ',', '.') }}</td>
            </tr>
            @endforeach
        </tbody>
        <tfoot>
            <tr>
                <td colspan="3" class="text-right"><strong>Subtotal</strong></td>
                <td class="text-right">Rp {{ number_format($order->subtotal, 0, ',', '.') }}</td>
            </tr>
            @if($order->discount_amount > 0)
            <tr>
                <td colspan="3" class="text-right"><strong>Diskon{{ $order->coupon_code ? ' ('.$order->coupon_code.')' : '' }}</strong></td>
                <td class="text-right">- Rp {{ number_format($order->discount_amount, 0, ',', '.') }}</td>
            </tr>
            @endif
            <tr class="total-row">
                <td colspan="3" class="text-right">Total</td>
                <td class="text-right">Rp {{ number_format($order->total_amount, 0, ',', '.') }}</td>
            </tr>
        </tfoot>
    </table>

    <div class="footer">
        Terima kasih atas pembelian Anda!<br>
        Jika ada pertanyaan, hubungi kami di {{ $brandSupportEmail ?? 'support@miguna.id' }}
        @if(! empty($brandContactPhone))
            | WhatsApp: {{ $brandContactPhone }}
        @endif
        @if(! empty($brandAddress))
            <br>{{ $brandAddress }}
        @endif
    </div>

</body>
</html>
