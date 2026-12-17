<x-mail::message>
# Halo {{ $order->customer_name }},

Pesanan Anda dengan nomor **#{{ $order->order_number }}** sebesar **Rp {{ number_format((float) $order->total_amount, 0, ',', '.') }}** masih menunggu pembayaran dan akan segera melewati batas waktu pembayaran otomatis.

<x-mail::panel>
**Nomor Pesanan:** #{{ $order->order_number }}  
**Total Pembayaran:** Rp {{ number_format((float) $order->total_amount, 0, ',', '.') }}
</x-mail::panel>

@if($order->payment_url)
<x-mail::button :url="$order->payment_url">
Lanjutkan Pembayaran Sekarang
</x-mail::button>
@endif

Anda juga dapat memeriksa status atau membatalkan pesanan melalui [halaman status pesanan]({{ $statusUrl }}).

Terima kasih,<br>
{{ $brandSiteName ?? config('app.name') }}
</x-mail::message>
