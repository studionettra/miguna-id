---
paths:
    - 'resources/js/**/*'
    - 'resources/views/**/*'
    - 'app/**/*'
    - 'lang/**/*'
---

# Copywriting & Diksi Miguna

Aturan ini wajib dipatuhi untuk seluruh teks yang terlihat oleh pengguna maupun admin pada UI (`resources/js`), view/email/template (`resources/views`), pesan WhatsApp/notifikasi/error/validasi (`app`), dan file bahasa (`lang`).

## Prinsip Inti

- **Ramah non-IT**: Tulis untuk pembeli dan admin toko digital awam, bukan developer.
- **Ringkas & lugas**: Langsung ke inti fungsi atau tindakan. Satu kalimat pendek lebih baik daripada paragraf penjelas.
- **Natural & konsisten**: Gunakan satu istilah resmi untuk satu konsep di seluruh UI, email, WhatsApp, notifikasi, dan pesan backend.
- **Bebas gaya AI generatif**: Hindari pembuka/penutup klise, over-explaining, kata sifat berlebihan, dan kalimat pengisi (filler).
- **Gunakan Bahasa Indonesia baku yang luwes**: Pilih padanan baku (misalnya `memercayai`, bukan `mempercayai`), namun tetap gunakan istilah Inggris populer yang memang sudah menjadi standar resmi Miguna di tabel berikut.

## Glosarium Resmi Wajib

| Wajib Digunakan                                    | Jangan Gunakan                                                    | Konteks                                                   |
| -------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| `Password`                                         | `Kata Sandi`                                                      | Auth, profil, keamanan akun, email, pesan error           |
| `Dashboard`, `Dashboard Member`, `Dashboard Admin` | `Dasbor`, `Member Area`, `Portal`                                 | Navigasi, judul halaman, email, CTA                       |
| `Invoice`                                          | `Faktur`                                                          | Transaksi, pembayaran, unduhan, email, WhatsApp           |
| `Bundle`                                           | `Paket Bundle`, `Paket Bundling`                                  | Produk bundling (jangan didobel kata `Paket`)             |
| `Refund`                                           | `Pengembalian Dana`, `Dikembalikan`                               | Status transaksi, kebijakan, form & email refund          |
| `File`, `file asli`                                | `Berkas`, `berkas master`                                         | Unduhan produk, lampiran, upload admin                    |
| `Link`                                             | `Tautan`, `alamat tautan`, `Slug URL`, `Alamat URL`               | Form, tombol salin, email, WhatsApp, pesan error          |
| `Browser`                                          | `Peramban`                                                        | Pesan sesi, keamanan, panduan pengguna                    |
| `Preview`                                          | `Pratinjau`                                                       | Editor, unggahan, tampilan sebelum terbit                 |
| `Lihat Demo`                                       | `Live Demo` (inkonsisten)                                         | Tombol demo pada katalog & halaman produk                 |
| `Perangkat / Domain Aktif`, `Perangkat`            | `Instansi`, `instans`, `Perangkat Terikat`                        | Lisensi & aktivasi perangkat/domain                       |
| `Tanpa Akun`, `Akses Sementara`                    | `Tamu`, `Pembeli Tamu`, `Akses Tamu`                              | Checkout tanpa login & akses pesanan                      |
| `Varian`                                           | `Variasi`, `Variasi Lisensi`                                      | Pilihan varian produk/lisensi                             |
| `Aktif` vs `Mode Uji Coba`                         | `Aktif (Nyata)`, `Transaksi Nyata`, `saldo nyata`                 | Status payment gateway / integrasi pembayaran             |
| `Verifikasi Dua Langkah`                           | `Autentikasi Dua Faktor`, `(2FA)`, `Verifikasi Dua Langkah (2FA)` | Keamanan akun & login                                     |
| `Kode Verifikasi`                                  | `(OTP)`, `Kode OTP`                                               | Verifikasi email, WhatsApp, atau login                    |
| `Kode Cadangan`                                    | `Kode Pemulihan (Recovery Codes)`                                 | Kode cadangan verifikasi dua langkah                      |
| `Kode Manual`, `Scan QR code`                      | `kunci rahasia`                                                   | Setup aplikasi autentikator                               |
| `Penawaran Tambahan`                               | `Order Bump`, `Add-on`                                            | Penawaran ekstra di checkout/produk                       |
| `Jadwal Layanan`, `Jadwal`                         | `Slot`                                                            | Booking & jadwal konsultasi/pendampingan                  |
| `Jadwal Libur`                                     | `Blokir`                                                          | Penutupan jadwal oleh admin                               |
| `Jeda`                                             | `Buffer`                                                          | Waktu jeda antarjadwal                                    |
| `Minimal Pesan Sebelum Sesi`                       | `Lead Time`                                                       | Batas waktu minimum pemesanan sebelum sesi                |
| `Jadwal Dibuka Hingga`                             | `Jendela Booking`                                                 | Rentang hari ke depan yang bisa dipesan                   |
| `Batas Ubah Jadwal`                                | `Cutoff Reschedule`                                               | Batas waktu perubahan jadwal                              |
| `Undangan Kalender`                                | `2-Arah`, `(.ics)`                                                | Sinkronisasi/lampiran kalender pada booking               |
| `Staf`, `Penanggung Jawab`                         | `PIC`                                                             | Petugas layanan atau tiket                                |
| `Sesi Pendampingan`, `Dibantu Pasang`              | `Dibantu Deploy`                                                  | Layanan bantuan instalasi/pendampingan                    |
| `Menunggu Balasan`, `Sudah Dibalas`, `Selesai`     | `Terbuka (Open)`, `Dijawab`, `Ditutup`                            | Status tiket bantuan                                      |
| `Menunggu Persetujuan`, `Disembunyikan`            | `Menunggu Moderasi`, `Ditangguhkan`                               | Status ulasan produk                                      |
| `Terbit` / `Draft`                                 | Variasi campuran lainnya                                          | Status publikasi konten/produk                            |
| `Aktif` / `Nonaktif`                               | `(Aktif)`, `Aktif (Nyata)`                                        | Status fitur, kupon, produk, atau aturan                  |
| `Pesan Promo`                                      | `Broadcast Promo Terarah`, `Campaign`                             | Menu & fitur kirim promo massal                           |
| `Link Promosi`                                     | `Link Share`                                                      | Menu, judul halaman, laporan, dan tombol buat link pendek |
| `Tampilan Link`                                    | `Preview Link Pendek`                                             | Kotak pratinjau alamat URL di form link promosi & produk  |
| `Target Penerima`                                  | `Segmen`                                                          | Filter audiens pesan promo                                |
| `Kirim Melalui`                                    | `Saluran Pengiriman`                                              | Pilihan channel WhatsApp/email pada promo                 |
| `Persentase Terkirim`                              | `Tingkat Keterkiriman`                                            | Metrik pengiriman pesan promo                             |

## Larangan Keras

### 1. Penjelasan dalam kurung yang redundan

Jangan tambahkan keterangan dalam kurung yang mengulang label atau sudah jelas dari konteks:

- `Aktif (Nyata)` → `Aktif`
- `(Opsional)` pada kolom tidak bertanda `*` yang sudah jelas atau sudah punya helper text → hapus
- `(Aktif)`, `(Eksternal)`, `(jika ada)`, `(Panduan Cepat)`, `(Bayar Selisih)`, `(Tampil di ...)` → hapus atau ringkas langsung ke label utama

### 2. Double-istilah ID + EN berdampingan

Jangan menumpuk istilah Indonesia dan Inggris sekaligus untuk satu hal:

- `Tanya Jawab (Q&A)` → `Tanya Jawab`
- `Verifikasi Dua Langkah (2FA)` → `Verifikasi Dua Langkah`
- `Kode Pemulihan (Recovery Codes)` → `Kode Cadangan`
- `Ringkasan (Excerpt)` → `Ringkasan`
- `Catatan Perubahan (Changelog Markdown)` → `Catatan Perubahan`
- `Paket Bundle` → `Bundle`
- `Tiket Terbuka (Open)` → `Menunggu Balasan`
- `simpanan sementara (cache)` → hapus penjelasan kurung; pakai kalimat sederhana bila perlu
- `mode penyamaran (Incognito)` → `mode penyamaran` atau pilih satu istilah yang mudah dipahami
- `Simpan (bookmark)` → `Simpan`
- `Email Bantuan (Support)` → `Email Bantuan`
- `Judul Tab Browser (Titlebar)` → `Judul Tab Browser`

### 3. Jargon developer/IT & nama teknis bocor ke pengguna/admin

Dilarang muncul di UI, email, WhatsApp, alert admin, maupun pesan error user:

- Istilah internal/kode: `Inertia Head`, `RBAC`, `failed job`, `Anomali IP`, `SemVer`, `SLA`, `CAPI`, `Webhook`, `Turnstile` (pada pesan error user), `_fbp`/`_fbc`, `.env`, `GOOGLE_CLIENT_ID`, nama class PHP (seperti `GrantGoogleDriveAccessJob`).
- Istilah desain/CMS teknis: `Eyebrow`, `Hero`, `Mockup`, `Bento`, `CTA`, `Trust Bar`, `Chip`, `Typing`, `Sub-Footer`, `SERP`, `Meta Title/Description`, `Excerpt`, `Changelog`, `Markdown`, `Callout`, `Key -> Value`, `Placeholder Dinamis`, `Panduan Native`.

### 4. Terjemahan literal / salah arti / tidak baku

- `instansi` / `instans` → `Perangkat` atau `Domain`
- `pengalih akses berotorisasi` → ganti dengan deskripsi fungsional yang wajar
- `teks kaya` → deskripsi editor yang sederhana
- `laci menu` → `menu`
- `lembar pencarian` → `pencarian`
- `mundur ke kategori` → `gunakan kategori default` / `kembali ke kategori`
- `Rasio Ambil` → gunakan istilah konversi yang jelas bagi admin
- `Jendela Booking` → `Jadwal Dibuka Hingga`
- `Keranjang Terbengkalai` → gunakan kalimat alami seperti `Checkout Belum Selesai`
- `Akses Terlarang` → `Tidak Ada Akses` / `Halaman Tidak Dapat Diakses`
- `Daftar Simpanan` → `Disimpan` / `Wishlist` (sesuai konteks fitur yang sudah dipakai)
- `Program rujukan` → `Program Afiliasi` / `Referral` (sesuai nama fitur resmi di UI)
- `Cover Gambar` → `Gambar Sampul` / `Thumbnail`
- `mempercayai` → `memercayai`

### 5. Gaya penulisan AI generatif

Hindari kalimat template, basa-basi, dan keterangan yang tidak memberi informasi baru:

- `"Pantau dan kelola seluruh ... di platform Anda"`
- `"Tindakan ini bersifat permanen dan tidak dapat dibatalkan"`
- `"Ini adalah pengingat bahwa..."`
- `"Kami melihat Anda belum..."`
- `"secara terstruktur"`, `"secara transparan"`, `"tanpa mengubah kode"`
- Subtitle kartu form yang hanya mengulang label input tepat di bawahnya

## Checklist Sebelum Menyelesaikan Perubahan Teks

1. Semua istilah yang diubah sudah sesuai tabel **Glosarium Resmi Wajib** (`Password`, `Dashboard`, `Invoice`, `Bundle`, `Refund`, `File`, `Link`, `Browser`, `Preview`, dll.).
2. Tidak ada keterangan dalam kurung yang redundan atau double-istilah ID+EN berdampingan.
3. Tidak ada jargon developer/IT, nama teknis, variabel `.env`, atau nama class PHP yang tampil ke user atau admin.
4. Tidak ada terjemahan literal/salah arti atau ejaan tidak baku (`mempercayai`).
5. Tidak ada kalimat klise gaya AI generatif atau subtitle kartu form yang mengulang label input di bawahnya.
6. Untuk UI, email, WhatsApp, dan pesan validasi backend, pastikan kalimat pendek, jelas, dan langsung pada tindakan.
