# 04. Environment & Deployment (Shared Hosting / Hostinger)

## Konfigurasi `.env` Produksi

```env
APP_NAME="Miguna"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://miguna.id
# Isi IP/CIDR proxy (atau REMOTE_ADDR) hanya jika di depan server ada CDN/reverse proxy.
TRUSTED_PROXIES=
# Regex host tambahan tanpa delimiter "/" (mis. ^www\.miguna\.id$) jika www tidak di-redirect di CDN/.htaccess.
TRUSTED_HOSTS=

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
    - `bootstrap/app.php` dan `config/trustedproxy.php` mengatur `trustProxies` via `TRUSTED_PROXIES` (dengan mengecualikan `X-Forwarded-Host` untuk mencegah *host header spoofing*), `trustHosts` via `APP_URL` + `TRUSTED_HOSTS` (`subdomains: false`, aktif otomatis di non-`local`), serta `URL::forceScheme('https')` dan `URL::forceRootUrl($appUrl)` di produksi.
    - **Penentuan `TRUSTED_PROXIES`:**
      - Jika aplikasi diakses langsung ke LiteSpeed/Apache Hostinger tanpa CDN/proxy, biarkan `TRUSTED_PROXIES=` kosong agar header `X-Forwarded-For` dari klien tidak dapat dipalsukan.
      - Jika memakai **Cloudflare**, isi `TRUSTED_PROXIES` dengan daftar CIDR IPv4/IPv6 resmi Cloudflare (dipisahkan koma) dan batasi akses langsung ke origin; jika memakai **Hostinger CDN**, isi subnet proxy CDN atau `REMOTE_ADDR` hanya apabila seluruh lalu lintas publik dipastikan melewati proxy tersebut.
      - Jika `TRUSTED_PROXIES` dibiarkan kosong di belakang CDN/proxy, rate limiter dan log anomali unduhan akan membaca IP edge CDN, dan header `Strict-Transport-Security` (HSTS) tidak dikirim bila terminasi SSL berada di proxy.
    - **Penanganan `www.miguna.id`:** Disarankan membuat redirect permanen `301` dari `www.miguna.id` ke `https://miguna.id` di level Cloudflare atau `.htaccess`. Jika `www.miguna.id` tetap diteruskan ke Laravel, isi `TRUSTED_HOSTS=^www\.miguna\.id$` (tanpa garis miring `/` pembungkus) agar tidak ditolak dengan HTTP `400`.
    - Atur Notification URL / Webhook di dashboard DOKU ke `https://miguna.id/webhook/doku`.
    - Pastikan aturan cache, WAF, dan proteksi bot pada CDN/Cloudflare tidak memblokir maupun meng-cache halaman HTML dinamis serta endpoint `POST /webhook/doku`, `POST /api/licenses/verify`, dan `POST /api/licenses/deactivate`.
    - Daftarkan `miguna.id` dan `www.miguna.id` pada Hostname Management Cloudflare Turnstile.
