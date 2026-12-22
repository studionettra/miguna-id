# 04. Environment & Deployment (Shared Hosting / Hostinger)

## Konfigurasi `.env` Produksi

```env
APP_NAME="Miguna"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://miguna.id
# Isi REMOTE_ADDR saat berada di belakang Hostinger CDN (atau CIDR resmi Cloudflare jika memakai Cloudflare). Kosongkan jika tanpa reverse proxy/CDN.
TRUSTED_PROXIES=REMOTE_ADDR
# Regex host tambahan tanpa delimiter "/" (mis. ^www\.miguna\.id$) sebagai pengaman jika www tidak ter-redirect di CDN/.htaccess.
TRUSTED_HOSTS=^www\.miguna\.id$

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

- `/home/<username>/domains/miguna.id/laravel_app/` — menyimpan seluruh direktori inti Laravel (`app`, `bootstrap`, `config`, `database`, `resources`, `routes`, `storage`, `vendor`, `.env`, `artisan`, `google-credentials.json`). **Pertahankan folder `laravel_app/public/asset/`** agar worker antrean CLI (`queue:work`) tetap menemukan berkas logo untuk email dan Invoice PDF.
- `/home/<username>/domains/miguna.id/public_html/` — menyimpan isi `public/` (`index.php` yang menunjuk ke `../laravel_app` dan memanggil `$app->usePublicPath(__DIR__);`, `.htaccess`, `build/`, `images/`, `asset/`, `favicon.ico`, dan symlink `storage`).

Contoh `public_html/index.php` untuk struktur terpisah di Hostinger:

```php
<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

if (file_exists($maintenance = __DIR__.'/../laravel_app/storage/framework/maintenance.php')) {
    require $maintenance;
}

require __DIR__.'/../laravel_app/vendor/autoload.php';

/** @var Application $app */
$app = require_once __DIR__.'/../laravel_app/bootstrap/app.php';

$app->usePublicPath(__DIR__);

$app->handleRequest(Request::capture());
```

## Checklist Deployment Shared Hosting (Hostinger)

1. **Backup Konten Aktif:** Sebelum mengganti `public_html/`, cadangkan file atau data lama yang masih dibutuhkan (mis. direktori `miguna_subscribers/` di luar `public_html`).
2. **Build Frontend Lokal / CI:** Jalankan `npm run build` dengan variabel `VITE_*` produksi aktif (termasuk `VITE_TURNSTILE_SITE_KEY`). Pastikan `public/build/` ikut terunggah ke `public_html/build/` dan file `public/hot` **tidak** ikut ter-deploy. Aplikasi berjalan tanpa Node.js SSR di produksi (`INERTIA_SSR_ENABLED=false`).
3. **Kredensial Google Drive:** Salin file Service Account `google-credentials.json` ke `laravel_app/google-credentials.json` dengan izin akses `600`.
4. **Database, Migrasi, & Super Admin:** Buat database MySQL baru di Hostinger, hubungkan ke `127.0.0.1:3306`, lalu jalankan `php artisan migrate --force`. **Jangan** menjalankan `php artisan db:seed` di produksi. Buat akun Super Admin produksi via SSH `tinker` (wajib mengisi `role`, `has_password`, dan `email_verified_at`), lalu aktifkan 2FA setelah login pertama:
    ```bash
    php artisan tinker --execute '$u = new App\Models\User(["name" => "Super Admin Miguna", "email" => "admin@miguna.id", "password" => "PASSWORD_KUAT_DISINI"]); $u->forceFill(["role" => "admin", "has_password" => true, "email_verified_at" => now()])->save();'
    ```
5. **Kunci Mode Maintenance Sebelum Membuka `public_html` (Pre-Launch):** Jika ingin mengisi konten dan produk di server produksi sebelum tanggal peluncuran, aktifkan Mode Maintenance melalui CLI terlebih dahulu agar storefront tidak sempat terbuka ke publik:
    ```bash
    php artisan miguna:maintenance on --eta="2026-12-27 00:00"
    ```
    Mode ini menampilkan halaman *Segera Hadir / Maintenance* (`HTTP 503` + header anti-CDN-cache) untuk publik, sementara staf yang login di `/login` tetap dapat mengelola `/admin` dan meninjau storefront secara langsung (atau memakai *Preview Bypass Link* dari **Admin → Pengaturan → Mode Maintenance** untuk QA mode tamu).
6. **Storage Symlink via SSH:** Pada Hostinger Shared Hosting, fungsi PHP `symlink()` dinonaktifkan untuk web PHP. Buat symlink melalui SSH dari dalam `public_html/`:
    ```bash
    ln -s ../laravel_app/storage/app/public storage
    ```
7. **Optimasi Cache Laravel:** Jalankan `php artisan config:cache`, `php artisan route:cache`, dan `php artisan view:cache` dari `laravel_app/`.
8. **Cron Job & Antrean (`schedule:run`):** Pasang satu Cron Job setiap menit di hPanel Hostinger:
    ```text
    * * * * * cd /home/<username>/domains/miguna.id/laravel_app && /usr/bin/php artisan schedule:run >> /dev/null 2>&1
    ```
    Perintah ini otomatis menjalankan pemrosesan antrean (`queue:work --stop-when-empty --max-time=50 --tries=3`), kedaluwarsa pesanan (`orders:expire-pending`), pengingat pembayaran (`orders:send-payment-reminders`), dan rilis pembaruan terjadwal (`updates:dispatch-scheduled`).
9. **Hostinger CDN, Cloudflare, DOKU, & Hari Peluncuran:**
    - `bootstrap/app.php` dan `config/trustedproxy.php` mengatur `trustProxies` via `TRUSTED_PROXIES` (dengan mengecualikan `X-Forwarded-Host` untuk mencegah *host header spoofing*), `trustHosts` via `APP_URL` + `TRUSTED_HOSTS` (`subdomains: false`, aktif otomatis di non-`local`), serta `URL::forceScheme('https')` dan `URL::forceRootUrl($appUrl)` di produksi.
    - **Penentuan `TRUSTED_PROXIES`:**
      - Saat **Hostinger CDN aktif** (default `miguna.id`), isi `TRUSTED_PROXIES=REMOTE_ADDR`. Jika suatu saat Hostinger CDN dimatikan (akses langsung ke origin), kosongkan kembali `TRUSTED_PROXIES=`.
      - Jika memakai **Cloudflare**, isi `TRUSTED_PROXIES` dengan daftar CIDR IPv4/IPv6 resmi Cloudflare (dipisahkan koma) dan batasi akses langsung ke origin.
    - **Penanganan `www.miguna.id`:** `public/.htaccess` menyertakan redirect permanen `301` dari `www.miguna.id` ke `https://miguna.id`, dan `TRUSTED_HOSTS=^www\.miguna\.id$` tetap disarankan sebagai pengaman.
    - **Saat Peluncuran (Go-Live):** Ganti kredensial DOKU di `.env` ke produksi (`DOKU_IS_PRODUCTION=true`), jalankan `php artisan config:cache`, matikan **Mode Maintenance** di **Admin → Pengaturan → Mode Maintenance** (atau `php artisan miguna:maintenance off`), lalu lakukan **Purge All Cache** di hPanel Hostinger agar CDN segera menyajikan halaman live.
    - Atur Notification URL / Webhook di dashboard DOKU Production ke `https://miguna.id/webhook/doku`.
    - Pastikan aturan cache, WAF, dan proteksi bot pada CDN/Cloudflare tidak memblokir maupun meng-cache halaman HTML dinamis serta endpoint `POST /webhook/doku`, `POST /api/licenses/verify`, dan `POST /api/licenses/deactivate`.
    - Daftarkan `miguna.id` dan `www.miguna.id` pada Hostname Management Cloudflare Turnstile.
