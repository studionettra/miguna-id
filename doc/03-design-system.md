# 03. Brand & Design System — Miguna

Mengacu pada `public/asset/miguna-logo/miguna-brand-guideline.pdf`.

## Palet Warna Resmi

| Token / Peran | Hex | Penggunaan |
| --- | --- | --- |
| Primary Crimson (`--primary`, `--color-miguna-crimson`) | `#ED2144` | Tombol CTA utama, focus ring, link aktif, aksen brand |
| Secondary Rose Pink (`--color-miguna-pink`) | `#F85A89` | Ujung gradien brand (`#ED2144 → #F85A89`), ambient glow, aksen |
| Deep Charcoal Olive (`--color-miguna-olive`) | `#313A2E` | Wordmark logo light mode, teks headline utama, badge kontras |
| Pure White | `#FFFFFF` | Latar kartu/permukaan terang, teks di atas gradien `#ED2144 → #F85A89` |

**Catatan UX:** Status semantik `info` tetap menggunakan warna biru/netral (`sonner.tsx`, badge info admin) agar tidak tertukar dengan error/destruktif (`red-600`).

## Strategi Logo & Aset (`public/asset/miguna-logo/`)

- **Navbar, Footer, Auth, & Error:** Menggunakan komponen `BrandLogo` (`miguna-logo.webp` di light mode dan `miguna-logo-dark.webp` di dark mode) **tanpa teks wordmark tambahan** di samping logo horizontal.
- **Sidebar Admin & Member (Collapsible):** Menggunakan `AppLogoIcon` (`miguna-icon.webp`) bersama label teks `Miguna` dan keterangan portal.
- **Banner Gradien Brand & Cetak PDF:** Gunakan `miguna-logo-white.png` di atas latar gradien crimson-pink dan `miguna-logo.png` pada Invoice PDF (DomPDF wajib `.png`).
- **Favicon & SEO Open Graph:**
  - `public/favicon.ico` (multi-size `16×16`, `32×32`, `48×48`).
  - `public/asset/miguna-logo/apple-touch-icon.png` (`180×180`).
  - `public/images/og-default.png` (`1200×630`, tampilan terang bersih dengan logo Miguna dan domain `miguna.id`).

## Tipografi

- **Guideline Brand:** Keluarga geometris (*Gotham*).
- **Implementasi Web:** Menggunakan **`Plus Jakarta Sans`** (bobot `400, 500, 600, 700, 800`) yang di-self-host otomatis via `laravel-vite-plugin/fonts` (`vite.config.ts`) dan dirender oleh `@fonts` di `resources/views/app.blade.php`.
