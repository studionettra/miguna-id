<?php

namespace Database\Seeders;

use App\Models\ProductGuide;
use Illuminate\Database\Seeder;

class MotoCareGuideSeeder extends Seeder
{
    public function run(): void
    {
        ProductGuide::query()->updateOrCreate(
            ['slug' => 'panduan-aktivasi-motocare-pro'],
            [
                'title' => 'Panduan Aktivasi MotoCare Pro',
                'subtitle' => 'Panduan Aktivasi & Penggunaan Pertama',
                'scope' => 'product',
                'estimated_minutes' => 5,
                'version_label' => 'v1.0',
                'footer_note' => 'MotoCare Pro v1.0 — Panduan Aktivasi Resmi. Data motor 100% tersimpan di Google Drive Anda.',
                'is_published' => true,
                'requirements' => [
                    'Akun Google aktif & koneksi internet',
                    'Disarankan menggunakan laptop/komputer saat setup pertama',
                ],
                'intro_html' => '<p>Selamat datang di <strong>MotoCare Pro</strong>. Seluruh data motor dan riwayat servis Anda tersimpan langsung di Google Drive pribadi Anda — <strong>tanpa biaya langganan bulanan</strong> dan tanpa perlu menulis kode apa pun.</p><p>Ikuti 4 langkah berikut sekali saja dari laptop atau komputer. Setelah aktif, aplikasi bisa dibuka dengan nyaman dari HP maupun laptop.</p>',
                'comparison_blocks' => [],
                'steps' => [
                    [
                        'id' => 'salin-template',
                        'title' => 'Salin Template ke Google Drive Anda',
                        'body_html' => '<p>Buka tautan template yang Anda terima setelah pembelian, lalu klik tombol biru <strong>Buat salinan</strong> (<em>Make a copy</em>). Template berisi daftar komponen servis, riwayat perawatan, dan program otomatisnya akan langsung tersalin ke akun Google Drive Anda sendiri.</p>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [
                            [
                                'label' => 'Tautan Template Utama',
                                'content' => '{primary_url}',
                                'hint' => 'Klik tombol: Buat salinan',
                                'copyable' => true,
                            ],
                        ],
                        'key_values' => [],
                        'callouts' => [],
                    ],
                    [
                        'id' => 'otorisasi-pengingat',
                        'title' => 'Beri Izin Akses & Aktifkan Pengingat Otomatis',
                        'body_html' => '<p>Di file Google Sheets hasil salinan, tunggu beberapa detik hingga menu <strong>MotoCare Pro</strong> muncul di bar atas (jika belum terlihat, muat ulang halaman spreadsheet). Jalankan dua menu ini secara berurutan:</p><ol><li>Klik <strong>MotoCare Pro → 1. Otorisasi Izin Google (Wajib 1x)</strong> lalu pilih akun Google Anda dan setujui izin yang diminta.</li><li>Setelah selesai, klik <strong>MotoCare Pro → 2. Pasang Otomasi Notifikasi (1-Klik)</strong>.</li></ol>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [],
                        'key_values' => [],
                        'callouts' => [
                            [
                                'variant' => 'dialog',
                                'title' => 'Jika muncul layar “Google hasn\'t verified this app” (belum diverifikasi)',
                                'body_html' => '<p>Peringatan ini wajar muncul karena salinan program berada di akun Google pribadi Anda dan belum didaftarkan sebagai aplikasi publik ke Google. Lanjutkan hanya jika file berasal dari sumber resmi pembelian Anda.</p>',
                                'dialog_steps' => [
                                    'Klik tulisan kecil <strong>Advanced</strong> (<em>Lanjutan</em>) di kiri bawah.',
                                    'Klik <strong>Go to MotoCare Pro (unsafe)</strong> / <em>Buka MotoCare Pro (tidak aman)</em>.',
                                    'Periksa izin yang diminta, lalu klik <strong>Allow</strong> (<em>Izinkan</em>).',
                                ],
                            ],
                            [
                                'variant' => 'info',
                                'title' => 'Cara kerja pengingat harian (pukul 07.00 WIB)',
                                'body_html' => '<p>Setiap pagi, sistem otomatis mengecek jadwal servis semua motor. <strong>Email</strong> dikirim otomatis ke alamat email motor yang diisi (jika kosong, ke email admin pada tab sheet <strong>Settings</strong> baris <code>APP_ADMIN_EMAIL</code>, atau ke email akun Google Anda). <strong>WhatsApp</strong> tidak dikirim otomatis — sistem hanya menyiapkan tautan pesan siap kirim. Status pengingat juga bisa dicek atau diuji lewat tombol <strong>Otomasi</strong> (ikon petir) di aplikasi.</p>',
                                'dialog_steps' => [],
                            ],
                        ],
                    ],
                    [
                        'id' => 'deploy-web-app',
                        'title' => 'Aktifkan Aplikasi Web (Cukup 1 Kali)',
                        'body_html' => '<p>Langkah ini membuat tautan aplikasi web yang bisa Anda buka di browser HP maupun laptop:</p><ol><li>Di Google Sheets, klik <strong>Ekstensi (Extensions) → Apps Script</strong>. Tab baru akan terbuka.</li><li>Di pojok kanan atas, klik tombol biru <strong>Terapkan (Deploy) → Penerapan baru (New deployment)</strong>.</li><li>Pada bagian jenis (<strong>Select type</strong>), klik <strong>ikon gerigi</strong> lalu pilih <strong>Web app</strong>.</li><li>Atur ketiga pilihan persis seperti tabel di bawah, lalu klik tombol biru <strong>Deploy</strong>.</li></ol><p>Jika Google meminta izin sekali lagi, ikuti 3 klik yang sama seperti Langkah 2. Setelah selesai, <strong>salin dan simpan Web app URL</strong> yang muncul.</p>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [
                            [
                                'label' => 'Format tautan aplikasi Anda',
                                'content' => 'https://script.google.com/macros/s/.../exec',
                                'hint' => 'Simpan baik-baik tautan berakhiran /exec milik Anda',
                                'copyable' => false,
                            ],
                        ],
                        'key_values' => [
                            [
                                'key' => 'Select type (ikon gerigi)',
                                'value' => 'Web app',
                            ],
                            [
                                'key' => 'Execute as (Jalankan sebagai)',
                                'value' => 'Me (email akun Google Anda)',
                            ],
                            [
                                'key' => 'Who has access (Siapa yang boleh akses)',
                                'value' => 'Anyone (Siapa saja)',
                            ],
                        ],
                        'callouts' => [
                            [
                                'variant' => 'warning',
                                'title' => 'Penting soal keamanan tautan',
                                'body_html' => '<p>Pilihan <em>Execute as: Me</em> membuat aplikasi bekerja memakai akun Google Anda, sedangkan <em>Who has access: Anyone</em> membuat siapa pun yang memegang tautan — termasuk tanpa login Google — dapat membuka aplikasi. Segera aktifkan <strong>PIN Akses</strong> di Langkah 4 dan bagikan tautan hanya kepada orang tepercaya.</p>',
                                'dialog_steps' => [],
                            ],
                        ],
                    ],
                    [
                        'id' => 'pin-dan-pintasan-hp',
                        'title' => 'Amankan dengan PIN & Pasang di Layar Utama HP',
                        'body_html' => '<p>Buka tautan aplikasi yang baru Anda salin. Sebelum mulai mengisi data harian, lakukan pengaturan singkat berikut:</p><ul><li><strong>Aktifkan PIN Akses (Disarankan):</strong> Klik tombol <strong>PIN</strong> (ikon gembok di pojok kanan atas), lalu buat PIN 4–8 digit angka agar data tetap aman meski tautan tersebar.</li><li><strong>Hapus Data Contoh (Opsional):</strong> Jika file salinan masih berisi data contoh motor, kosongkan dari Google Sheets lewat <strong>MotoCare Pro → 5. Kosongkan Data Motor &amp; Servis (Reset Bersih)</strong>.</li></ul><p><strong>Pasang pintasan ke layar utama HP</strong> (tanpa perlu unduh dari Play Store / App Store; tetap membutuhkan koneksi internet):</p><ul><li><strong>Android (Google Chrome):</strong> Buka tautan aplikasi → ketuk ikon titik tiga di kanan atas → pilih <strong>Tambahkan ke layar utama</strong> (<em>Add to Home screen</em>).</li><li><strong>iPhone (Safari):</strong> Buka tautan aplikasi → ketuk tombol <strong>Bagikan</strong> (kotak dengan panah ke atas) → pilih <strong>Tambah ke Layar Utama</strong> (<em>Add to Home Screen</em>).</li></ul>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [],
                        'key_values' => [],
                        'callouts' => [],
                    ],
                ],
                'faqs' => [
                    [
                        'question' => 'Apakah laptop harus selalu menyala?',
                        'answer_html' => '<p>Tidak. Pengecekan jadwal berjalan otomatis di sistem Google sekitar pukul 07.00 WIB. Email dikirim otomatis; WhatsApp tetap dikirim manual oleh pengguna.</p>',
                    ],
                    [
                        'question' => 'Bagaimana jika lupa memperbarui angka kilometer?',
                        'answer_html' => '<p>Fitur <strong>Perkiraan Kilometer Otomatis</strong> akan menghitung estimasi jarak berdasarkan selisih hari dikali rata-rata pemakaian harian motor Anda.</p>',
                    ],
                    [
                        'question' => 'Bisakah mengubah atau menambah komponen servis?',
                        'answer_html' => '<p>Bisa. Klik tombol <strong>Standar Komponen</strong> di bar atas aplikasi. Pada layar HP, tombol ini tampil sebagai <strong>ikon garis pengaturan</strong> tanpa teks.</p>',
                    ],
                    [
                        'question' => 'Bagaimana jika saya lupa PIN Akses?',
                        'answer_html' => '<p>Buka file Google Sheets database Anda, lalu klik menu <strong>MotoCare Pro → 6. Reset / Hapus PIN Akses Web App</strong>, kemudian muat ulang aplikasi.</p>',
                    ],
                ],
            ]
        );

        ProductGuide::query()->updateOrCreate(
            ['slug' => 'panduan-custom-url-google-sites'],
            [
                'title' => 'Panduan Alamat Web Pendek (Google Sites)',
                'subtitle' => 'Buat URL rapi dan mudah diingat untuk {product_title}',
                'scope' => 'global',
                'estimated_minutes' => 5,
                'version_label' => 'v1.0',
                'footer_note' => 'Panduan Resmi {site_name} — Data Anda tetap 100% tersimpan di Google Drive pribadi.',
                'is_published' => true,
                'requirements' => [
                    'Akun Google aktif',
                    'Sudah memiliki tautan aplikasi Web App (/exec)',
                    'Disarankan menggunakan laptop saat setup',
                ],
                'intro_html' => '<p>Tautan asli dari Google Apps Script sangat panjang dan sulit diingat. Dengan <strong>Google Sites</strong>, Anda bisa membuat alamat web yang ringkas, rapi, dan aman (HTTPS) <strong>tanpa membuat akun baru</strong> dan <strong>tanpa menulis kode</strong>.</p><p><strong>Catatan praktis:</strong> Jika {product_title} hanya dipakai sendiri di HP, tautan asli <code>/exec</code> yang langsung disimpan ke layar utama sebenarnya sudah paling ringan. Gunakan Google Sites jika Anda sering mengetik atau membagikan tautan ke keluarga atau tim.</p>',
                'comparison_blocks' => [
                    [
                        'label' => 'Tautan Asli Bawaan Google',
                        'url' => 'https://script.google.com/macros/s/AKfycbz.../exec',
                        'note' => 'Panjang, acak, dan sulit diketik ulang saat ingin dibagikan.',
                        'is_recommended' => false,
                    ],
                    [
                        'label' => 'Setelah Memakai Google Sites',
                        'url' => 'https://sites.google.com/view/aplikasi-anda',
                        'note' => 'Ringkas, mudah diingat, dan memakai domain resmi google.com.',
                        'is_recommended' => true,
                    ],
                ],
                'steps' => [
                    [
                        'id' => 'buat-google-sites',
                        'title' => 'Buat Situs Kosong di Google Sites',
                        'body_html' => '<p>Pastikan Anda sudah menyelesaikan <strong>Panduan Aktivasi</strong> dan sudah menyimpan tautan aplikasi {product_title} (yang berakhiran <code>/exec</code>).</p><ol><li>Buka situs <code>sites.google.com</code> di browser laptop menggunakan akun Google Anda.</li><li>Pilih tombol <strong>Situs kosong</strong> (<em>Blank site</em>).</li><li>Pada kolom nama situs di pojok kiri atas, ketik nama yang Anda inginkan (contoh: <strong>{product_title} — Tim Anda</strong>).</li></ol>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [
                            [
                                'label' => 'Buka Google Sites',
                                'content' => 'https://sites.google.com',
                                'hint' => 'Login memakai akun Google Anda',
                                'copyable' => true,
                            ],
                        ],
                        'key_values' => [],
                        'callouts' => [],
                    ],
                    [
                        'id' => 'sematkan-aplikasi',
                        'title' => 'Sematkan Aplikasi Layar Penuh',
                        'body_html' => '<p>Masukkan tautan aplikasi {product_title} agar tampil mengisi penuh halaman Google Sites:</p><ol><li>Di panel sebelah kanan, klik tab <strong>Halaman (Pages)</strong>.</li><li>Arahkan kursor ke tombol <strong>+</strong> di bagian bawah panel, lalu pilih <strong>Sematkan seluruh halaman (Full page embed)</strong>.</li><li>Beri nama halaman (contoh: <strong>{product_title}</strong>), lalu klik <strong>Selesai</strong> (<em>Done</em>).</li><li>Pada area halaman kosong yang muncul, klik <strong>Tambahkan sematan</strong> (<em>Add embed</em>) → pilih tab <strong>Dengan URL</strong> (<em>By URL</em>).</li><li>Tempel tautan aplikasi Anda (<code>https://script.google.com/macros/s/.../exec</code>), lalu klik <strong>Sisipkan</strong> (<em>Insert</em>).</li><li>Agar pengunjung langsung masuk ke aplikasi: pada daftar halaman di panel kanan, klik ikon titik tiga (<strong>⋮</strong>) di sebelah halaman aplikasi → pilih <strong>Jadikan beranda</strong> (<em>Set as homepage</em>). Setelah itu, hapus halaman <strong>Beranda</strong> / <em>Home</em> kosong bawaan.</li></ol>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [],
                        'key_values' => [],
                        'callouts' => [],
                    ],
                    [
                        'id' => 'favicon-publikasi',
                        'title' => 'Atur Logo Tab (Favicon) & Publikasikan',
                        'body_html' => '<p>Tambahkan logo terlebih dahulu agar ikon di tab browser dan layar HP tampil rapi, lalu terbitkan alamat pendek Anda:</p><ol><li>Klik ikon gerigi <strong>Setelan (Settings)</strong> di bar atas → buka bagian <strong>Gambar merek</strong> (<em>Brand images</em>).</li><li>Pada bagian <strong>Favicon</strong>, klik <strong>Unggah</strong> (<em>Upload</em>) dan pilih file logo aplikasi berbentuk persegi (format <code>.png</code>), lalu tutup jendela setelan.</li><li>Klik tombol biru <strong>Publikasikan (Publish)</strong> di pojok kanan atas.</li><li>Pada kolom <strong>Alamat web</strong> (<em>Web address</em>), ketik nama singkat tanpa spasi (contoh: <strong>garasi-budi</strong>) sehingga alamat menjadi <code>sites.google.com/view/garasi-budi</code>.</li><li>Pada bagian <strong>Siapa yang dapat melihat situs saya</strong>, pilih <strong>Siapa saja</strong> (<em>Anyone</em>) agar mudah dibuka dari berbagai perangkat, atau batasi ke email Google tertentu bila hanya untuk orang dalam.</li><li>Klik <strong>Publikasikan</strong> sekali lagi. Situs Anda kini aktif dan siap dibuka.</li></ol>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [],
                        'key_values' => [],
                        'callouts' => [
                            [
                                'variant' => 'tip',
                                'title' => 'Opsional: Menghubungkan Domain Sendiri',
                                'body_html' => '<p>Jika Anda sudah memiliki domain pribadi (contoh: <code>app.usahaanda.com</code>), buka <strong>Setelan (Settings) → Domain kustom (Custom domains)</strong> lalu ikuti panduan verifikasi yang ditampilkan Google Sites.</p>',
                                'dialog_steps' => [],
                            ],
                            [
                                'variant' => 'warning',
                                'title' => 'Penting soal keamanan data',
                                'body_html' => '<p>Google Sites hanya memperpendek alamat web — <strong>tidak menambahkan fitur login baru</strong>. Jika aplikasi Anda diatur ke akses <em>Anyone</em>, pastikan Anda sudah mengaktifkan <strong>PIN Akses</strong> (jika tersedia pada aplikasi) dan bagikan tautan hanya kepada orang tepercaya.</p>',
                                'dialog_steps' => [],
                            ],
                        ],
                    ],
                    [
                        'id' => 'pintasan-hp-custom-url',
                        'title' => 'Tambahkan Pintasan ke Layar Utama HP',
                        'body_html' => '<p>Agar {product_title} mudah dibuka dengan <strong>sekali ketuk dari beranda HP</strong> tanpa mengetik ulang alamat web, simpan tautan Google Sites Anda sebagai pintasan layar utama:</p><ul><li><strong>Android (Google Chrome):</strong> Buka alamat Google Sites Anda → ketuk ikon titik tiga (<strong>⋮</strong>) di pojok kanan atas → pilih <strong>Tambahkan ke layar utama</strong> (<em>Add to Home screen</em>).</li><li><strong>iPhone (Safari):</strong> Buka alamat Google Sites Anda → ketuk tombol <strong>Bagikan</strong> (kotak dengan panah ke atas) → pilih <strong>Tambah ke Layar Utama</strong> (<em>Add to Home Screen</em>).</li></ul><p>Jika sebelumnya Anda sudah menyimpan pintasan dari tautan lama (<code>/exec</code>), hapus pintasan lama tersebut agar tidak membingungkan.</p>',
                        'image_path' => '',
                        'image_alt' => '',
                        'code_blocks' => [],
                        'key_values' => [],
                        'callouts' => [],
                    ],
                ],
                'faqs' => [
                    [
                        'question' => 'Apakah butuh biaya tambahan atau akun baru?',
                        'answer_html' => '<p>Tidak. Google Sites gratis digunakan dengan akun Google yang sama (kecuali Anda ingin membeli domain pribadi sendiri).</p>',
                    ],
                    [
                        'question' => 'Apakah data aplikasi berpindah ke Google Sites?',
                        'answer_html' => '<p>Tidak. Google Sites hanya menjadi pintu masuk alamat pendek. Seluruh data tetap tersimpan di Google Sheets pribadi Anda.</p>',
                    ],
                    [
                        'question' => 'Bagaimana jika tautan /exec suatu saat berubah?',
                        'answer_html' => '<p>Buka kembali editor Google Sites Anda, pilih halaman aplikasi, ganti tautan pada sematan dengan URL baru, lalu klik <strong>Publikasikan</strong>.</p>',
                    ],
                    [
                        'question' => 'Bagaimana jika ingin tampilan polos tanpa Google Sites?',
                        'answer_html' => '<p>Untuk pengguna yang sudah akrab dengan GitHub, tersedia opsi berkas pembungkus HTML statis yang bisa dipasang lewat GitHub Pages (repository publik) jika disediakan pada paket Anda.</p>',
                    ],
                ],
            ]
        );
    }
}
