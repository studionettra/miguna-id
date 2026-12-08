# 05. Testing, Quality Check, & Maintenance

## Perintah Verifikasi Utama

| Tujuan | Perintah |
| --- | --- |
| Format kode PHP (Pint) | `vendor/bin/pint --format agent` |
| Cek tipe TypeScript | `npm run types:check` |
| Build produksi Vite | `npm run build` |
| Menjalankan seluruh test suite | `php artisan test --compact` |
| Cek statis PHPStan | `composer types:check` |

## Konvensi Pengembangan

- **Test Suite:** Menggunakan **Pest** dengan SQLite `:memory:` (`phpunit.xml`). Tambahkan atau perbarui feature test untuk setiap perubahan perilaku.
- **Routing Frontend:** Gunakan fungsi route ter-generate dari **Laravel Wayfinder** (`@/routes/...` dan `@/actions/...`) bila tersedia, bukan URL hardcoded.
- **Konfigurasi Brand Dinamis:** Nama toko, email support, nomor WhatsApp, dan logo custom disimpan di tabel `site_settings` (di-cache oleh `SiteSetting::get()`) dengan fallback default `Miguna` dan `support@miguna.id`.

## Catatan Perubahan Brand (Desember 2026)

- Migrasi identitas penuh dari *Digital Insani* ke **Miguna** (`miguna.id`, `support@miguna.id`).
- Optimasi & normalisasi seluruh aset logo di `public/asset/miguna-logo/`, regenerasi multi-size `public/favicon.ico`, serta penambahan `public/images/og-default.png`.
- Penyelarasan palet UI ke `#ED2144` / `#F85A89` / `#313A2E` dan tipografi web `Plus Jakarta Sans`.
- Penghapusan duplikasi judul tab browser (sufiks `- Miguna` dikelola terpusat oleh `resources/js/app.tsx`).
