# 04. Environment & Deployment (Shared Hosting / Hostinger)

## Konfigurasi `.env` Produksi

```env
APP_NAME="Miguna"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://miguna.id

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=
DB_USERNAME=
DB_PASSWORD=

MAIL_FROM_ADDRESS="support@miguna.id"
MAIL_FROM_NAME="${APP_NAME}"
VITE_APP_NAME="${APP_NAME}"

MIDTRANS_MERCHANT_ID=
MIDTRANS_CLIENT_KEY=
MIDTRANS_SERVER_KEY=
MIDTRANS_IS_PRODUCTION=true
MIDTRANS_IS_SANITIZED=true
MIDTRANS_IS_3DS=true

VITE_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=

GOOGLE_DRIVE_CLIENT_ID=
GOOGLE_DRIVE_CLIENT_SECRET=
GOOGLE_DRIVE_REFRESH_TOKEN=
GOOGLE_DRIVE_FOLDER_ID=
```

## Checklist Deployment Shared Hosting

1. **Build Frontend Lokal / CI:** Jalankan `npm run build` dan pastikan folder `public/build/` ikut ter-deploy (tidak menjalankan `npm run dev` / Node.js SSR di produksi).
2. **Database & Migrasi:** Jalankan `php artisan migrate --force`. Pengaturan toko default (`site_name`, `support_email`, `logo`, Flash Sale, WhatsApp) juga dapat diubah kapan saja melalui `/admin/settings`.
3. **Storage Symlink:** Pastikan `php artisan storage:link` aktif agar cover produk dan sampel PDF di `storage/app/public` dapat diakses.
4. **Cron & Queue:** Jika menggunakan shared hosting tanpa persistent worker, sesuaikan `QUEUE_CONNECTION` atau jalankan `php artisan schedule:run` melalui Cron Job.
5. **Cloudflare & Midtrans:**
   - Atur URL Notification/Webhook di dashboard Midtrans ke `https://miguna.id/webhook/midtrans`.
   - Pastikan aturan cache Cloudflare tidak meng-cache endpoint dinamis terautentikasi maupun `/webhook/midtrans`.
