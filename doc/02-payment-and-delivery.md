# 02. Pembayaran (Midtrans) & Pengiriman Produk

## Integrasi Midtrans

- Konfigurasi berada di `config/services.php` (`midtrans`) dengan environment variables `MIDTRANS_MERCHANT_ID`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, `MIDTRANS_IS_SANITIZED`, dan `MIDTRANS_IS_3DS`.
- **Format `external_id`:** `DIGIPROD-{order_id}-{timestamp}` (dibuat oleh `App\Services\MidtransService`).
- **Webhook Endpoint:** `POST /webhook/midtrans` (dikecualikan dari CSRF di `bootstrap/app.php`).

### Alur Verifikasi & Keamanan Webhook (`MidtransWebhookController`)
1. Validasi field wajib (`order_id`, `status_code`, `gross_amount`).
2. Filter prefix `DIGIPROD-` untuk mengabaikan notifikasi dari transaksi non-toko.
3. Verifikasi tanda tangan SHA-512: `hash('sha512', order_id . status_code . gross_amount . server_key)`.
4. Simpan log payload mentah ke tabel `payment_webhook_events`.
5. Proses idempoten: pesanan yang sudah berstatus `paid` tidak diproses ulang.
6. Saat status `settlement` atau `capture` (`accept`): tandai pesanan lunas, berikan *entitlement*, kirim email konfirmasi + Invoice PDF, dan jadwalkan notifikasi WhatsApp jika aktif.

## Pengiriman File & Entitlement

- **Otorisasi Server-Side:** Pengguna tidak pernah menerima tautan langsung ke bucket/Google Drive publik. Unduhan selalu melewati controller backend (`DownloadController` / `GuestDownloadController`).
- **Batasan Keamanan:**
  - Maksimal **5 kali unduh** per item pesanan.
  - Tautan unduhan tamu menggunakan `access_token` dengan masa berlaku **24 jam**.
  - Mendukung produk bertipe file arsip (`.zip`/dokumen) maupun akses tautan eksternal (`delivery_type = url`).
- **Invoice PDF:** Dihasilkan dengan `barryvdh/laravel-dompdf` dari `resources/views/emails/orders/invoice.blade.php` dengan identitas toko dinamis dari `SiteSetting`.
