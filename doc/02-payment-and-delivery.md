# 02. Pembayaran (DOKU Checkout) & Pengiriman Produk

## Integrasi DOKU Checkout (Non-SNAP Hosted Page / Redirect)

- Konfigurasi berada di `config/services.php` (`doku`) dengan environment variables `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, `DOKU_IS_PRODUCTION`, `DOKU_PAYMENT_DUE_DATE`, dan `DOKU_PAYMENT_METHOD_TYPES` (opsional).
- **Format `external_id` / `invoice_number`:** `DIGIPROD-{order_id}-{timestamp}` (dibuat oleh `App\Services\DokuService`).
- **Endpoint API DOKU:** `POST /checkout/v1/payment` (pembuatan sesi pembayaran) dan `GET /orders/v1/status/{invoice_number}` (sinkronisasi status proaktif).
- **Webhook Endpoint:** `POST /webhook/doku` (dikecualikan dari CSRF di `bootstrap/app.php`).

### Alur Verifikasi & Keamanan Webhook (`DokuWebhookController`)
1. Validasi header wajib (`Client-Id`, `Request-Id`, `Request-Timestamp`, `Signature`) serta kecocokan `Client-Id`.
2. Verifikasi tanda tangan `HMAC-SHA256` dengan `Digest` SHA-256 Base64 dari raw request body (`$request->getContent()`).
3. Validasi field payload (`order.invoice_number`, `transaction.status`) dan filter prefix `DIGIPROD-`.
4. Simpan log payload mentah ke tabel `payment_webhook_events` (`provider = 'doku'`).
5. Proses idempoten: pesanan yang sudah berstatus `paid` tidak diproses ulang.
6. Saat `transaction.status = 'SUCCESS'`: tandai pesanan lunas (`paid`), simpan `channel.id` ke `payment_method`, berikan *entitlement*, kirim email konfirmasi + Invoice PDF, dan jadwalkan notifikasi WhatsApp jika aktif. Saat `EXPIRED`, ubah status menjadi `failed` dan lepaskan kuota kupon.

## Pengiriman File & Entitlement

- **Otorisasi Server-Side:** Pengguna tidak pernah menerima tautan langsung ke bucket/Google Drive publik. Unduhan selalu melewati controller backend (`DownloadController` / `GuestDownloadController`).
- **Batasan & Pengamanan Akses:**
  - Setiap pengunduhan mencatat `download_count`, alamat IP, dan *user-agent*, serta memantau anomali akses IP berbeda dalam 24 jam (`SUSPICIOUS_DOWNLOAD_IP_THRESHOLD`, default `10`).
  - Tautan unduhan tamu menggunakan `access_token` dengan masa berlaku **24 jam** sejak pembayaran lunas (`paid_at`).
  - Anggota terdaftar dapat mengunduh melalui Dasbor Member selama status hak akses (*entitlement*) aktif tanpa batas jumlah klik unduhan.
  - Mendukung produk bertipe file arsip (`.zip`/dokumen), tautan eksternal (`delivery_type = url`), izin akses Google Drive Terbatas (`gdrive_restricted`), serta verifikasi kunci lisensi (`LicenseService`).
- **Invoice PDF:** Dihasilkan dengan `barryvdh/laravel-dompdf` dari `resources/views/emails/orders/invoice.blade.php` dengan identitas toko dinamis dari `SiteSetting`.
