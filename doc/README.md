# Miguna (`miguna.id`) — Dokumentasi Proyek

Dokumentasi ringkas untuk platform e-commerce produk digital **Miguna** (`https://miguna.id`, email dukungan `support@miguna.id`).

## Daftar Dokumen

| No | Dokumen | Ringkasan |
| --- | --- | --- |
| 01 | [`01-architecture-and-features.md`](./01-architecture-and-features.md) | Stack teknologi, peran pengguna, dan fitur utama |
| 02 | [`02-payment-and-delivery.md`](./02-payment-and-delivery.md) | Integrasi DOKU Checkout, entitlement, file delivery, & notifikasi |
| 03 | [`03-design-system.md`](./03-design-system.md) | Brand guideline, warna, logo, tipografi, komponen UI/UX, ikonografi, & diksi |
| 04 | [`04-deployment-and-env.md`](./04-deployment-and-env.md) | Environment variables, build asset, & deployment shared hosting |
| 05 | [`05-testing-and-maintenance.md`](./05-testing-and-maintenance.md) | Testing Pest, formatting, static analysis, & aturan kontribusi |

## Prinsip Inti Arsitektur

- **Satu aplikasi Laravel monolitik** (Laravel 13 + Inertia.js v3 + React 19 + Tailwind CSS v4).
- **Backend adalah sumber kebenaran (*authoritative*):** harga, kupon, status pembayaran, hak unduh (*entitlement*), dan validasi file dikelola penuh di server.
- **Tanpa proses Node.js persisten di produksi:** frontend di-build lokal/CI (`npm run build`) dan hasil `public/build/` di-deploy bersama kode PHP.
- **Database utama:** MySQL (atau SQLite `:memory:` untuk testing otomatis).
