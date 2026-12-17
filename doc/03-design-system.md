# 03. Brand, UI/UX & Design System — Miguna

Mengacu pada `public/asset/miguna-logo/miguna-brand-guideline.pdf` dan token CSS pada `resources/css/app.css`.

Dokumen ini menjadi acuan baku untuk tampilan visual (**UI**), perilaku antarmuka (**UX**), pemilihan ikon, serta gaya bahasa (**microcopy & diksi**) di seluruh storefront publik, portal member, dan panel admin Miguna.

---

## 1. Palet Warna Resmi & Token CSS

### 1.1 Warna Brand Resmi (`miguna-brand-guideline.pdf`)

| Token / Peran                                                     | Hex       | Penggunaan Utama                                                                                     |
| ----------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| Primary Crimson (`--primary`, `--ring`, `--color-miguna-crimson`) | `#ED2144` | Tombol CTA utama, focus ring, indikator menu/tab aktif, aksen utama brand                            |
| Secondary Rose Pink (`--color-miguna-pink`)                       | `#F85A89` | Ujung gradien brand (`#ED2144 → #F85A89`), aksen/link brand di dark mode, ambient glow               |
| Deep Charcoal Olive (`--color-miguna-olive`)                      | `#313A2E` | Wordmark logo light mode, teks headline utama light mode, badge kontras tinggi                       |
| Pure White                                                        | `#FFFFFF` | Latar kartu/permukaan light mode (`--card`), teks di atas tombol `#ED2144` atau gradien crimson-pink |

### 1.2 Token Permukaan Light Mode & Dark Olive Scale (`resources/css/app.css`)

Di mode gelap, Miguna **tidak menggunakan latar hitam-abu polos (`#09090b`)**, melainkan skala bertingkat berbasis warna resmi **Deep Charcoal Olive (`#313A2E`)** agar kedalaman antar-section dan kartu tetap terasa selaras dengan identitas brand:

| Token CSS                  | Light (`:root`) | Dark Olive (`.dark`)           | Penggunaan                                        |
| -------------------------- | --------------- | ------------------------------ | ------------------------------------------------- |
| `--background`             | `#fafafa`       | `#081007` (`miguna-olive-950`) | Latar dasar halaman                               |
| `--foreground`             | `#09090b`       | `#f4f7f3`                      | Teks utama isi halaman                            |
| `--card` / `--popover`     | `#ffffff`       | `#141c13` (`miguna-olive-900`) | Permukaan kartu, modal, dropdown, section elevasi |
| `--muted`                  | `#f4f4f5`       | `#1e281d` (`miguna-olive-850`) | Permukaan kartu bersarang, panel halus            |
| `--secondary` / `--accent` | `#f4f4f5`       | `#273425` (`miguna-olive-800`) | Tombol sekunder, chip kategori, state hover       |
| `--muted-foreground`       | `#71717a`       | `#a1ae9e`                      | Teks sekunder, label, tanggal, metadata           |
| `--border` / `--input`     | `#e4e4e7`       | `#253023`                      | Garis pemisah dan batas input                     |
| `--destructive`            | `#ef4444`       | `#7f1d1d`                      | Aksi hapus, error fatal, status gagal             |

### 1.3 Aturan Kontras, Gradien Hero & Konsistensi Warna

1. **Teks di atas warna brand:** Teks dan ikon di atas latar `#ED2144` atau `.bg-miguna-gradient` wajib berwarna `#FFFFFF` agar mudah dibaca.
2. **Aksen teks/link brand per mode:** Gunakan `text-[#ED2144]` di light mode dan `dark:text-[#F85A89]` di dark mode. Hindari memakai `#ED2144` langsung untuk teks kecil di atas latar olive gelap (`#081007` / `#141c13` / `#313A2E`).
3. **Headline utama:** Di light mode gunakan `#313A2E` (atau `zinc-900`) agar selaras dengan wordmark logo; di dark mode wajib beralih ke `dark:text-[#f4f7f3]` atau `dark:text-white`.
4. **Gradien Hero Dark Mode (Layered Depth):** Gunakan gradien olive bertingkat (`#081007 → #162015 → #313A2E`) ditambah radial _ambient glow_ tipis (`#ED2144` ~15% dan `#F85A89` ~12% ber-blur besar). **Jangan** mencampur `#313A2E` ke `#ED2144` secara linear penuh agar tengah gradien tidak tampak keruh (_muddy_), serta gunakan alternasi `#081007` dan `#141c13` pada section berikutnya agar ritme warna tidak patah ke hitam polos.
5. **Proporsi warna brand:** Jangan menjadikan `#ED2144` sebagai warna latar blok konten besar (selain banner pengumuman promo atau elemen sorotan). Biarkan mayoritas halaman tetap tenang dengan latar netral terang di light mode dan skala olive gelap di dark mode supaya CTA utama langsung terlihat.
6. **Tint permukaan halus (selaras variasi tint halaman 8 PDF):** Untuk menandai kartu paket/promo ringan tanpa menyilaukan mata, gunakan tint lembut `bg-rose-50 dark:bg-rose-950/30` dengan batas `border-rose-200/80 dark:border-rose-900/50`.

### 1.4 Warna Semantik Status

Pisahkan warna brand (`#ED2144`) dari warna status sistem agar pengguna tidak salah menafsirkan aksi utama sebagai pesan error:

| Status                   | Warna                                                  | Penggunaan                                                                                                                           |
| ------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Error / Destruktif**   | `red-600` / `--destructive`                            | Error validasi form (`InputError`), gagal bayar/upload, tombol hapus                                                                 |
| **Berhasil (Success)**   | `emerald-600` (`bg-emerald-50 dark:bg-emerald-950/30`) | Status pembayaran lunas, kupon valid, aksi berhasil disimpan                                                                         |
| **Peringatan (Warning)** | `amber-600` (`bg-amber-50 dark:bg-amber-950/30`)       | Status menunggu pembayaran (`pending`), catatan penting, pengingat batas waktu                                                       |
| **Info**                 | Biru / netral (`blue-*` / `zinc-*`)                    | Toast informasi (`sonner.tsx`), badge info admin, status netral — jangan memakai crimson atau merah agar tidak tertukar dengan error |

---

## 2. Strategi Logo & Aset (`public/asset/miguna-logo/`)

- **Navbar, Footer, Auth, & Error:** Menggunakan komponen `BrandLogo` (`miguna-logo.webp` di light mode dan `miguna-logo-dark.webp` di dark mode) **tanpa teks wordmark tambahan** di samping logo horizontal.
- **Sidebar Admin & Member (Collapsible):**
    - Saat sidebar **terbuka** (dan di drawer mobile): gunakan komponen `BrandLogo` (logo horizontal lengkap dengan teks logo) **tanpa** label teks tambahan (_Admin Portal_ / _Area Member_).
    - Saat sidebar **tertutup (collapsed `icon`)**: gunakan `AppLogoIcon` (`miguna-icon.webp`) saja secara terpusat.
    - Konten sidebar wajib memakai `.no-scrollbar` agar tetap bisa di-scroll tanpa scrollbar bawaan browser.
- **Banner Gradien Brand & Cetak PDF:** Gunakan `miguna-logo-white.png` di atas latar gradien crimson-pink dan `miguna-logo.png` pada Invoice PDF (DomPDF wajib `.png`).
- **Favicon & SEO Open Graph:**
    - `public/favicon.ico` (multi-size `16×16`, `32×32`, `48×48`).
    - `public/asset/miguna-logo/apple-touch-icon.png` (`180×180`).
    - `public/images/og-default.png` (`1200×630`, tampilan terang bersih dengan logo Miguna dan domain `miguna.id`).

---

## 3. Tipografi

- **Guideline Brand:** Keluarga geometris (_Gotham_).
- **Implementasi Web:** Menggunakan **`Plus Jakarta Sans`** (bobot `400, 500, 600, 700, 800`) yang di-self-host otomatis via `laravel-vite-plugin/fonts` (`vite.config.ts`) dan dirender oleh `@fonts` di `resources/views/app.blade.php`.
- **Hierarki Keterbacaan:**
    - **Judul utama / Hero:** `font-extrabold tracking-tight`, maksimal 2–3 baris ringkas.
    - **Judul bagian / Kartu:** `font-bold` atau `font-semibold`, jelas dan langsung menyebutkan isi bagian.
    - **Isi teks & deskripsi:** `text-sm` atau `text-base` dengan `leading-relaxed`; hindari teks panjang rata tengah di desktop untuk paragraf lebih dari 2 baris.
    - **Label & metadata:** `text-xs` dengan kontras cukup (`text-zinc-600 dark:text-zinc-400`, jangan terlalu pudar).

---

## 4. Layout, Permukaan & Komponen UI

- **Struktur Layout Resmi (`resources/js/layouts/`):**
    - Storefront publik: `GuestLayout.tsx`
    - Portal pembeli/member: `MemberLayout.tsx`
    - Panel admin: `AdminLayout.tsx`
    - Halaman masuk/daftar/reset sandi: `auth-layout.tsx`
- **Radius & Efek (`resources/css/app.css`):**
    - Radius dasar sistem adalah `--radius: 0.75rem` (`rounded-xl` / `rounded-2xl` untuk kartu dan panel; `rounded-full` boleh untuk badge pil atau CTA utama hero storefront).
    - Gunakan `.bento-card` untuk kartu fitur/katalog yang seragam (`rounded-2xl`, border halus, hover `border-primary/20`).
    - Gunakan `.glass-effect` hanya untuk permukaan melayang atau sticky bar, bukan untuk setiap kartu konten.
    - Gunakan `.text-gradient` (`#ED2144 → #F85A89`) secara hemat pada **1–3 kata penekanan** di headline, bukan untuk seluruh paragraf.
- **Hierarki Tombol:**
    - Setiap tampilan/bagian hanya boleh memiliki **1 aksi utama paling menonjol** (`bg-[#ED2144]` / `bg-primary` dengan teks putih).
    - Aksi pendamping gunakan varian sekunder (`outline` atau netral `zinc`), dan aksi berbahaya gunakan varian destruktif.

---

## 5. Ikonografi & Larangan Ikon Sparkle

### 5.1 Aturan Wajib: Hindari Ikon Sparkle & Emoji Dekoratif

**Dilarang** menggunakan ikon kilau/bintang generik seperti `Sparkles`, `Wand2`, `WandSparkles` (dari `lucide-react`) maupun emoji dekoratif/fungsional (`✨`, `🍪`, `⚡`, `🎉`, `🚀`, `✅`, `📦`) pada antarmuka Miguna, banner promo, email resmi, maupun template default WhatsApp — selaras dengan kaidah di [`agent_for_hypebolic_words.md`](./agent_for_hypebolic_words.md).

**Alasan:**

1. Ikon sparkle sudah sangat identik dengan tampilan UI buatan AI generik (_template AI_), sehingga membuat produk terasa kurang orisinal.
2. Secara visual, sparkle tidak memberi informasi nyata tentang fungsi fitur (beda dengan ikon keranjang, unduhan, tag diskon, atau dokumen).

### 5.2 Prinsip Pemilihan Ikon

- Gunakan ikon dari `lucide-react` yang **secara langsung mewakili arti fitur atau aksi**.
- Jika teks badge atau judul sudah jelas tanpa ikon, **lebih baik tampilkan teks saja tanpa ikon hiasan**.
- Pertahankan ketebalan dan ukuran ikon yang konsisten dalam satu baris (`h-3.5 w-3.5` untuk badge kecil, `h-4 w-4` di tombol/form, `h-5 w-5` untuk judul bagian).

### 5.3 Tabel Pengganti Ikon yang Direkomendasikan

| Konteks di Miguna                 | Hindari    | Gunakan Sebagai Pengganti                                   |
| --------------------------------- | ---------- | ----------------------------------------------------------- |
| Promo cepat / Flash sale          | `Sparkles` | `Zap`, `Percent`, atau `Tag`                                |
| Paket bundle hemat                | `Sparkles` | `Package` atau `Layers`                                     |
| Katalog / Rilis terbaru           | `Sparkles` | Tanpa ikon (badge teks bersih), `Layers`, atau `FolderOpen` |
| Ikhtisar / Detail produk          | `Sparkles` | `FileText`                                                  |
| Cuplikan kode / Demo teknis       | `Sparkles` | `Code2` atau `Terminal`                                     |
| Tips form / Panduan versi (Admin) | `Sparkles` | `Info` atau `BookOpen`                                      |
| Pengingat simpan wishlist         | `Sparkles` | `Bookmark` atau `Heart`                                     |
| Pengiriman instan / File siap     | `Sparkles` | `Download` atau `CheckCircle2`                              |

> **Status codebase:** Seluruh pemakaian ikon `Sparkles` legacy di `resources/js/` telah dibersihkan dan diganti dengan ikon kontekstual sesuai tabel di atas. Pastikan komponen atau halaman baru tidak menambahkannya kembali.

---

## 6. Panduan UX, Microcopy & Pemilihan Diksi

Aturan di bawah ini selaras dengan [`agent_for_hypebolic_words.md`](./agent_for_hypebolic_words.md) sebagai rujukan baku penulisan di Miguna.

### 6.1 Prinsip Penulisan Label Fitur, Deskripsi & Konten

1. **Pakai bahasa sehari-hari yang lugas, denotatif, dan patuh EYD V.** Bayangkan pengguna hanya membaca sekilas selama 2 detik: mereka harus langsung tahu _ini apa_ dan _tombol ini melakukan apa_. Gunakan bentuk baku (`apa pun`, `mana pun`, `kerja sama`, `sering kali`, `praktik`, `analisis`, `risiko`) serta hindari pleonasme (`Wishlist Favorit` -> `Wishlist`, `Cuplikan Sampel` -> `Sampel PDF`).
2. **Dilarang memakai diksi berlebihan, hiperbola AI, atau klaim absolut tanpa bukti.** Hindari kata sifat evaluatif kosong (`premium`, `terbaik`, `terkemuka`, `terpercaya`, `spesial`, `revolusioner`, `mutakhir`, `next-gen`, `game-changer`, `supercharge`) maupun angka/jangka mutlak yang tidak terverifikasi sistem (`100% Instan`, `Bebas Virus 100%`, `Seumur Hidup`).
3. **Kesesuaian faktual dengan logika backend.** Setiap klaim pada antarmuka wajib sesuai dengan perilaku sistem yang sebenarnya (misalnya jangan menulis _"paling banyak diunduh bulan ini"_ jika query hanya mengambil produk terbaru, atau _"tim teknis telah diberitahu"_ jika tidak ada alerting otomatis).
4. **Dilarang meninggalkan sintaks Markdown mentah di JSX.** Jangan menulis `*guest checkout*` atau `*refund*` dalam komponen React; gunakan tag `<em>...</em>` atau padanan bahasa Indonesia baku.
5. **Jujur, ringkas, dan spesifik.** Lebih baik menyebut manfaat nyata (_"Tersedia otomatis setelah pembayaran terverifikasi"_) daripada klaim abstrak (_"Akses ekosistem aset digital tanpa batas"_).

### 6.2 Glosarium Baku Miguna (Inggris vs Indonesia)

Gunakan satu istilah yang sama secara konsisten di storefront publik, portal member, panel admin, email, dan WhatsApp:

| Konsep              | Istilah Baku Miguna                                                                                                           | Hindari / Jangan Dicampur                                                                  |
| :------------------ | :---------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| Autentikasi         | **Masuk**, **Daftar**, **Keluar**                                                                                             | _Log in_, _Login_, _Register_, _Log out_                                                   |
| Portal & Navigasi   | **Beranda**, **Dasbor**, **Dasbor Member**, **Dasbor Admin**                                                                  | _Home_, _Dashboard_, _Overview_, _Member Area_                                             |
| Keranjang & Pesanan | **Keranjang**, **Pesanan**, **Nomor Pesanan**                                                                                 | _Cart_, _Tas Belanja_, _Order_, _Order ID_, _No. Order_                                    |
| Dokumen Tagihan     | **Faktur** (atau `Invoice-ORD-...pdf` khusus nama file unduhan)                                                               | Mencampur _Faktur_ dan _Invoice_ dalam satu alur                                           |
| Akses & Pengunduhan | **Unduh**, **Unduhan**, **Mengunduh**, **Batas Unduhan**                                                                      | _Download_, _mendownloadnya_, _Kuota Download_                                             |
| Pembeli Non-Akun    | **Tamu**                                                                                                                      | _Guest_ (kecuali istilah teknis `*guest checkout*` yang dicetak miring pada dokumen legal) |
| Kontak              | **Nomor WhatsApp**, **Alamat Email**                                                                                          | _No WhatsApp_, _No. WhatsApp_                                                              |
| Status Pesanan      | **Lunas** (`paid`), **Menunggu** (`pending`), **Gagal** (`failed`), **Dibatalkan** (`cancelled`), **Kedaluwarsa** (`expired`) | Status mentah bahasa Inggris (`paid`, `pending`) atau campuran _Menunggu_ vs _Tertunda_    |
| Placeholder Kosong  | **Tidak ada gambar**                                                                                                          | _NO IMAGE_, _No Preview Image_, _No Image Preview_, _IMG_                                  |
| Pembaruan Produk    | **Pembaruan Produk**, **Catatan Rilis**                                                                                       | _Update Gratis_, mencampur _Pembaruan Produk_ & _Pembaruan Versi_ secara tidak konsisten   |
| Hak Cipta Footer    | **Hak cipta dilindungi undang-undang.**                                                                                       | _All rights reserved._                                                                     |

**Istilah teknis bahasa Inggris yang tetap dipertahankan** (lazim di kalangan developer dan tidak perlu diterjemahkan kaku): `source code`, `starter kit`, `boilerplate`, `template`, `script`, `plugin`, `Laravel`, `React`, `Inertia`, `Tailwind CSS`, `Figma`, `Wishlist`, `Checkout`, `Virtual Account`, `QRIS`, `e-Wallet`, `PDF`, `ZIP`, `CSV`, `SEO`, `Sandbox`.

### 6.3 Contoh Perbandingan Diksi (Hindari vs Gunakan)

| Konteks                    | Hindari (Terlalu Kompleks / Hiperbolik / Campur Kode)                                                   | Gunakan (Lugas & Jelas)                                                                        |
| :------------------------- | :------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------- |
| Headline / Subjudul        | _"Karya digital instan untuk developer modern."_ / _"Produk Digital Premium"_                           | _"Source code, template antarmuka, dan starter kit siap pakai."_                               |
| Badge / Label Katalog      | _"Kurasi Solusi Mutakhir 2026"_ / _"Eksplorasi Katalog"_                                                | _"Katalog Produk 2026"_ / _"Lihat Katalog"_ / _"Jelajahi Katalog"_                             |
| Seksi Produk Terbaru       | _"Produk Unggulan — Aset digital terbaik yang paling banyak diunduh bulan ini"_ (jika query `latest()`) | _"Produk Terbaru — Rilis terbaru yang tersedia di katalog Miguna."_                            |
| Info Keamanan & Pengiriman | _"Bebas Virus 100%"_ / _"100% Instan, unduh detik ini juga"_                                            | _"Berkas diperiksa sebelum dirilis"_ / _"Tersedia otomatis setelah pembayaran terverifikasi."_ |
| Garansi Pembaruan          | _"Gratis Pembaruan Minor Seumur Hidup"_                                                                 | _"Gratis Pembaruan Minor Berkelanjutan"_                                                       |
| Ajakan Simpan Wishlist     | _"Simpan ke Wishlist Favorit"_ / _"Sinkronisasi Preferensi Cerdas"_                                     | _"Simpan ke Wishlist"_ / _"Masuk untuk menyimpan wishlist ke akun Anda."_                      |
| Notifikasi Email / Error   | _"Hore! Pembayaran..."_ / _"Ups, Anda tersesat"_                                                        | _"Pembayaran untuk pesanan ... telah terverifikasi."_ / _"Halaman tidak ditemukan."_           |
| Tombol Aksi Checkout       | _"Eksekusi & Proses Transaksi Sekarang"_                                                                | _"Bayar Sekarang"_ / _"Lanjutkan Pembayaran"_                                                  |

### 6.4 Standar Interaksi & Keadaan Halaman (UX States)

- **Empty state:** Jangan tampilkan halaman kosong tanpa arah. Tulis 1 kalimat kondisi (_"Belum ada pesanan"_, _"Keranjang masih kosong"_) beserta 1 tombol aksi yang masuk akal (_"Lihat Katalog"_).
- **Disabled & Loading state:** Tombol submit wajib berubah menjadi state nonaktif dengan teks progres jelas (_"Menyimpan..."_, _"Memproses..."_) untuk mencegah klik ganda. Jika produk belum punya variasi aktif atau user belum memilih variasi, tombol beli wajib `disabled` dengan keterangan singkat yang terlihat.
- **Pesan error & konfirmasi:** Tampilkan error validasi langsung di bawah input terkait (`InputError`), gunakan toast (`sonner.tsx` / `useFlashToast`) untuk hasil aksi sistem, dan jelaskan cara memperbaikinya dengan bahasa sederhana.
- **Zona aman elemen mengambang:** Pastikan banner persetujuan cookie (`CookieConsent.tsx`) dan elemen melayang tidak saling menumpuk atau menutup tombol beli/checkout di layar mobile.

---

## 7. Checklist Singkat Sebelum Rilis Perubahan UI

- [ ] Warna utama mengikuti `#ED2144`, `#F85A89`, `#313A2E`, `#FFFFFF` serta token `:root` / `.dark` di `resources/css/app.css` dengan kontras aman di light & dark mode.
- [ ] Tidak ada ikon `Sparkles`, `Wand2`, `WandSparkles`, atau emoji dekoratif (`✨`, `🍪`, `⚡`, `🎉`) di UI, email, maupun templat default WhatsApp.
- [ ] Seluruh judul, label tombol, badge, halaman legal, dan deskripsi mematuhi EYD V, Glosarium Baku Miguna (§6.2), bebas hiperbola/klaim absolut, dan sesuai fakta perilaku backend.
- [ ] Tidak ada sintaks Markdown mentah (`*...*`) pada komponen JSX.
- [ ] Status `empty`, `loading`, `disabled`, dan pesan `error` sudah ditangani dan diuji di ukuran layar mobile maupun desktop.
