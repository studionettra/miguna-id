<x-mail::message>
# Halo {{ $recipientName }},

{!! nl2br(e($update->email_message)) !!}

<x-mail::panel>
**Produk:** {{ $update->product->title }}  
@if($update->version)
**Versi Terbaru:** {{ $update->version }}
@endif
</x-mail::panel>

### Catatan Rilis (Changelog)
{!! \Illuminate\Support\Str::markdown($update->changelog) !!}

@if(! $isMember)
Anda dapat membuka halaman status pesanan untuk memeriksa detail lisensi, atau mendaftarkan akun menggunakan email yang sama agar riwayat pembaruan produk selalu tersedia di Dasbor Member.
@endif

<x-mail::button :url="$ctaUrl">
{{ $ctaLabel }}
</x-mail::button>

Terima kasih,<br>
{{ $brandSiteName ?? config('app.name') }}
</x-mail::message>
