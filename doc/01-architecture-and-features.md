# 01. Arsitektur & Fitur Utama — Miguna

## Stack Teknologi

| Area | Teknologi |
| --- | --- |
| Backend | Laravel 13, PHP 8.3+, Laravel Fortify, Wayfinder |
| Frontend & Admin | Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, Radix UI |
| Database | MySQL |
| Payment Gateway | DOKU Checkout (Hosted Payment Page / Redirect) |
| Storage Produk | Local Storage / Google Drive API |
| PDF & Email | `barryvdh/laravel-dompdf`, Laravel Mail |
| Keamanan Form | Cloudflare Turnstile |
| Analytics | Google Tag Manager (Cookie Consent aware) |

## Peran Pengguna (*Roles*)

1. **Guest (Pengunjung):**
   - Menjelajah katalog, membaca artikel, melihat galeri gambar dan tautan pratinjau / *live demo*, serta menyimpan wishlist di `localStorage` (`miguna_guest_wishlist_ids_v1`).
   - Melakukan pembelian (*guest checkout*) dengan akses unduhan sementara via token dan tautan klaim akun.
2. **Member (Pelanggan Terdaftar):**
   - Mengakses Member Area (`/member/dashboard`), riwayat pesanan, unduhan produk permanen, pembaruan versi (*changelog*), profil, dan ulasan terverifikasi.
   - Pesanan guest sebelumnya dengan email yang sama otomatis ditautkan saat registrasi/login.
3. **Admin:**
   - Mengelola produk, variasi lisensi, bundle hemat, kategori, kupon, pesanan, ulasan, pembaruan produk, artikel SEO, data member, dan pengaturan toko (`/admin/settings`).

## Fitur Utama Storefront & Admin

- **Katalog & Pencarian:** Filter kategori dengan jumlah produk, sortir harga/terbaru/nama, serta paginasi.
- **Halaman Produk:** Galeri gambar tambahan (maks. 8 gambar), Tab Deskripsi, Spesifikasi, Riwayat Versi (*Changelog*), Ulasan Terverifikasi, Tombol *Lihat Pratinjau* (`demo_url`), Paket Bundle, dan *Direct Buy* (`Beli Langsung Sekarang`).
- **Flash Sale & Promo Bar:** Banner promo global dengan hitung mundur dinamis yang dikonfigurasi dari Pengaturan Toko Admin.
- **Multi-Channel Notifikasi:** Email transaksi + lampiran Invoice PDF, notifikasi rilis versi baru, dan integrasi WhatsApp Gateway (`Fonnte` / `Wablas` / custom) + tombol konsultasi WhatsApp mengambang.
- **SEO & Legalitas:** Sitemap XML (`/sitemap.xml`), Open Graph meta tags, halaman Syarat & Ketentuan (`/terms`), Kebijakan Privasi (`/privacy-policy`), dan Kebijakan Refund (`/refund-policy`).
