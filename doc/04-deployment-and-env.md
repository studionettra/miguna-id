# 04. Environment & Deployment (Shared Hosting / Hostinger)

## Konfigurasi `.env` Produksi

```env
APP_NAME="Miguna"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://miguna.id

APP_LOCALE=id
APP_FALLBACK_LOCALE=id

LOG_CHANNEL=stack
LOG_STACK=daily
LOG_DAILY_DAYS=14
LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=
DB_USERNAME=
DB_PASSWORD=

SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=database
INERTIA_SSR_ENABLED=false

MAIL_MAILER=smtp
MAIL_SCHEME=smtps
MAIL_HOST=smtp.hostinger.com
MAIL_PORT=465
MAIL_USERNAME=support@miguna.id
MAIL_PASSWORD=
MAIL_FROM_ADDRESS="support@miguna.id"
MAIL_FROM_NAME="${APP_NAME}"

VITE_APP_NAME="${APP_NAME}"

DOKU_CLIENT_ID=
DOKU_SECRET_KEY=
DOKU_IS_PRODUCTION=true
DOKU_PAYMENT_DUE_DATE=60
DOKU_PAYMENT_METHOD_TYPES=

VITE_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=

GOOGLE_DRIVE_FOLDER_ID=
WHATSAPP_PROVIDER=fonnte
WHATSAPP_API_KEY=
WHATSAPP_NOTIFICATION_ENABLED=false

# Opsional — Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI="${APP_URL}/auth/google/callback"

# Opsional — Analytics & Ads Tracking
GTM_ID=
GOOGLE_SITE_VERIFICATION=
META_PIXEL_ID=
META_CAPI_ACCESS_TOKEN=
```

## Struktur Direktori Aman di Hostinger

Pisahkan kode inti Laravel dari document root `public_html` agar file sensitif (`.env`, `google-credentials.json`, `storage/`) tidak dapat diakses langsung melalui HTTP:

- `/home/<username>/domains/miguna.id/laravel_app/` — menyimpan seluruh direktori inti Laravel (`app`, `bootstrap`, `config`, `database`, `resources`, `routes`, `storage`, `vendor`, `.env`, `artisan`, `google-credentials.json`).
- `/home/<username>/domains/miguna.id/public_html/` — menyimpan isi `public/` (`index.php` yang menunjuk ke `../laravel_app`, `.htaccess`, `build/`, `images/`, `asset/`, dan symlink `storage`).

## Checklist Deployment Shared Hosting (Hostinger)

1. **Backup Konten Aktif:** Sebelum menimpa `public_html/`, cadangkan file atau data lama yang masih dibutuhkan.
2. **Build Frontend Lokal / CI:** Jalankan `npm run build` dengan variabel `VITE_*` produksi aktif. Pastikan `public/build/` ikut terunggah ke `public_html/build/` dan file `public/hot` **tidak** ikut ter-deploy. Aplikasi berjalan tanpa Node.js SSR di produksi (`INERTIA_SSR_ENABLED=false`).
3. **Kredensial Google Drive:** Salin file Service Account `google-credentials.json` ke `laravel_app/google-credentials.json` dengan izin akses `600`.
4. **Database & Migrasi:** Buat database MySQL baru di Hostinger, hubungkan ke `127.0.0.1:3306`, lalu jalankan `php artisan migrate --force`. **Jangan** menjalankan `php artisan db:seed` memakai `DatabaseSeeder` di produksi karena berisi akun dan produk dummy; buat akun admin produksi secara manual.
5. **Storage Symlink via SSH:** Pada Hostinger Shared Hosting, fungsi PHP `symlink()` dinonaktifkan untuk web PHP. Buat symlink melalui SSH dari dalam `public_html/`:
    ```bash
    ln -s ../laravel_app/storage/app/public storage
    ```
6. **Optimasi Cache Laravel:** Jalankan `php artisan config:cache`, `php artisan route:cache`, dan `php artisan view:cache` dari `laravel_app/`.
7. **Cron Job & Antrean (`schedule:run`):** Pasang satu Cron Job setiap menit di hPanel Hostinger:
    ```text
    * * * * * cd /home/<username>/domains/miguna.id/laravel_app && /usr/bin/php artisan schedule:run >> /dev/null 2>&1
    ```
    Perintah ini otomatis menjalankan pemrosesan antrean (`queue:work --stop-when-empty --max-time=50 --tries=3`), kedaluwarsa pesanan (`orders:expire-pending`), pengingat pembayaran (`orders:send-payment-reminders`), dan rilis pembaruan terjadwal (`updates:dispatch-scheduled`).
8. **Hostinger CDN, Cloudflare & DOKU:**
    - `bootstrap/app.php` sudah mengonfigurasi `trustProxies(at: '*')` serta `URL::forceScheme('https')` untuk produksi agar IP pengunjung (`$request->ip()`) dan tautan HTTPS terbaca akurat di belakang CDN.
    - Atur Notification URL / Webhook di dashboard DOKU ke `https://miguna.id/webhook/doku`.
    - Pastikan aturan cache, WAF, dan proteksi bot pada CDN/Cloudflare tidak memblokir maupun meng-cache endpoint dinamis terautentikasi, `POST /webhook/doku`, `POST /api/licenses/verify`, dan `POST /api/licenses/deactivate`.
    - Daftarkan `miguna.id` dan `www.miguna.id` pada Hostname Management Cloudflare Turnstile.
