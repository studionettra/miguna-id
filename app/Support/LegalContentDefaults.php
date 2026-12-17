<?php

namespace App\Support;

use App\Models\SiteSetting;
use Carbon\CarbonImmutable;

class LegalContentDefaults
{
    /**
     * Allowed highlight tones for section callout boxes.
     *
     * @var array<int, string>
     */
    public const HIGHLIGHT_TONES = [
        'neutral',
        'info',
        'warning',
    ];

    /**
     * Supported dynamic placeholders that are replaced at render time.
     *
     * @var array<string, string>
     */
    public const PLACEHOLDERS = [
        '{site_name}' => 'Nama toko dari Pengaturan Toko',
        '{site_domain}' => 'Domain utama aplikasi',
        '{support_email}' => 'Alamat email bantuan resmi',
        '{contact_phone}' => 'Nomor telepon atau WhatsApp resmi',
        '{address}' => 'Alamat operasional toko',
    ];

    /**
     * Mapping from legal page slug to SiteSetting key and group.
     *
     * @var array<string, array{key: string, group: string, route_name: string}>
     */
    public const PAGE_MAP = [
        'terms' => [
            'key' => 'legal_terms',
            'group' => 'legal',
            'route_name' => 'legal.terms',
        ],
        'privacy' => [
            'key' => 'legal_privacy',
            'group' => 'legal',
            'route_name' => 'legal.privacy',
        ],
        'refund' => [
            'key' => 'legal_refund',
            'group' => 'legal',
            'route_name' => 'legal.refund',
        ],
    ];

    /**
     * Return all default legal page contents aligned with current backend behavior.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function defaults(): array
    {
        return [
            'terms' => [
                'badge_text' => 'Perjanjian Penggunaan Layanan',
                'title' => 'Syarat & Ketentuan Layanan',
                'intro' => 'Harap baca dokumen ini secara saksama sebelum menggunakan situs, mendaftar akun, maupun membeli produk digital di {site_name}.',
                'updated_at' => '17 Desember 2026',
                'meta_title' => 'Syarat & Ketentuan - {site_name}',
                'meta_description' => 'Syarat dan ketentuan pembelian, akses unduhan, serta lisensi produk digital di {site_name}.',
                'sections' => [
                    [
                        'title' => 'Penerimaan Ketentuan',
                        'body' => '<p>Selamat datang di <strong>{site_name}</strong> (<code>{site_domain}</code>). Dengan mengakses situs, mendaftar akun anggota, maupun melakukan transaksi pembelian sebagai tamu (<em>guest checkout</em>), Anda menyatakan bahwa Anda telah membaca, memahami, dan menyetujui untuk terikat dengan seluruh Syarat &amp; Ketentuan ini.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Akun Anggota & Pembelian Tamu',
                        'body' => '<p>Anda dapat menelusuri katalog dan melakukan transaksi berbayar sebagai tamu tanpa mendaftar akun terlebih dahulu. Untuk transaksi produk gratis, Anda wajib masuk ke akun anggota terverifikasi.</p><ul><li>Pembeli tamu wajib mencantumkan nama, alamat email aktif, dan nomor WhatsApp yang valid saat <em>checkout</em>.</li><li>Khusus variasi produk dengan akses Google Drive Terbatas, Anda wajib mengisi alamat email Google aktif yang akan diberikan izin akses berkas.</li><li>Apabila Anda mendaftar akun anggota menggunakan alamat email yang sama dengan transaksi tamu sebelumnya, riwayat pesanan, hak akses produk (<em>entitlements</em>), serta kunci lisensi terkait akan otomatis terhubung ke Dasbor Member Anda.</li><li>Anda bertanggung jawab penuh menjaga kerahasiaan kata sandi, tautan akses tamu, dan keamanan akun Anda.</li></ul>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Lisensi, Hak Cipta & Aktivasi Perangkat',
                        'body' => '<p>Seluruh hak cipta, merek dagang, dan hak kekayaan intelektual atas materi produk yang tersedia di {site_name} tetap menjadi milik pembuat produk dan {site_name}. Pada variasi produk yang menyertakan kunci lisensi (<em>license key</em>), sistem menerapkan batas jumlah aktivasi instans (perangkat atau domain) sesuai paket variasi yang Anda pilih, serta menyediakan fitur pelepasan instans melalui Dasbor Member atau halaman status pesanan.</p>',
                        'highlight_title' => 'Hak yang Diberikan & Larangan Penggunaan',
                        'highlight_body' => '<p><strong>Hak yang diberikan:</strong> Anda memperoleh lisensi non-eksklusif dan tidak dapat dipindahtangankan untuk menggunakan, memodifikasi, dan mengintegrasikan berkas produk pada proyek pribadi maupun proyek komersial klien Anda sesuai batas aktivasi variasi produk.</p><p><strong>Larangan:</strong> Dilarang menjual kembali (<em>resell</em>), menyewakan, mendistribusikan ulang berkas sumber mentah secara gratis maupun berbayar, membagikan kunci lisensi ke pihak lain, atau mengklaim kepemilikan hak cipta atas aset tersebut.</p>',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Harga, Kupon, Paket Bundle & Pembayaran',
                        'body' => '<p>Seluruh harga produk di {site_name} tercantum dalam mata uang Rupiah (IDR). Potongan harga dari kupon promo atau paket bundle dihitung otomatis oleh sistem sebelum transaksi diteruskan ke gerbang pembayaran resmi <strong>DOKU</strong>. Kami tidak menyimpan nomor kartu kredit, kredensial perbankan, maupun PIN pembayaran Anda di server kami. Bukti transaksi beserta faktur resmi PDF dikirimkan ke alamat email pembeli setelah pembayaran berstatus Lunas.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Ketentuan Akses Berkas & Pengamanan Distribusi',
                        'body' => '<p>Pengiriman produk dilakukan secara otomatis setelah pembayaran terverifikasi berstatus Lunas, baik melalui unduhan berkas langsung, tautan eksternal, maupun pemberian izin Google Drive Terbatas sesuai tipe variasi produk.</p><ul><li><strong>Akses Pembeli Tamu:</strong> Tautan unduhan dan halaman akses pesanan tamu berlaku selama <strong>24 jam</strong> sejak waktu pembayaran terverifikasi. Setelah melewati 24 jam, Anda tetap dapat mengakses produk dengan mendaftar atau masuk ke akun menggunakan alamat email yang sama.</li><li><strong>Akses Anggota Terdaftar:</strong> Selama akun dan status hak akses (<em>entitlement</em>) Anda aktif, Anda dapat mengunduh berkas produk serta pembaruan versi (<em>changelog</em>) melalui Dasbor Member tanpa pembatasan jumlah klik unduhan.</li><li><strong>Pemantauan Keamanan:</strong> Sistem mencatat riwayat unduhan dan memantau lonjakan akses dari banyak alamat IP berbeda dalam 24 jam. {site_name} berhak menangguhkan akses atau mencabut lisensi apabila ditemukan indikasi penyalahgunaan maupun distribusi tidak sah.</li></ul>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'info',
                    ],
                    [
                        'title' => 'Pembatasan Tanggung Jawab',
                        'body' => '<p>Produk digital disediakan sebagaimana adanya (<em>as-is</em>) sesuai deskripsi, spesifikasi teknologi, pratinjau PDF, atau demo yang dicantumkan pada halaman produk. {site_name} tidak bertanggung jawab atas kerugian langsung maupun tidak langsung yang timbul akibat kesalahan konfigurasi lingkungan pengguna atau penggunaan berkas di luar ketentuan lisensi.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Hukum yang Berlaku & Perubahan Ketentuan',
                        'body' => '<p>Syarat dan ketentuan ini diatur dan ditafsirkan sesuai dengan hukum Negara Kesatuan Republik Indonesia. {site_name} dapat memperbarui dokumen ini sewaktu-waktu sesuai perkembangan layanan, dengan mencantumkan tanggal pembaruan terbaru di bagian atas halaman.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                ],
            ],
            'privacy' => [
                'badge_text' => 'Perlindungan Data & Privasi',
                'title' => 'Kebijakan Privasi',
                'intro' => 'Menjelaskan bagaimana {site_name} mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi Anda saat mengakses situs dan bertransaksi.',
                'updated_at' => '17 Desember 2026',
                'meta_title' => 'Kebijakan Privasi - {site_name}',
                'meta_description' => 'Kebijakan privasi, penggunaan cookie, serta perlindungan data pelanggan di {site_name}.',
                'sections' => [
                    [
                        'title' => 'Informasi yang Kami Kumpulkan',
                        'body' => '<p>Untuk memproses pesanan, mengirimkan akses produk digital, dan menjaga keamanan lisensi, kami mengumpulkan data berikut:</p><ul><li><strong>Data Pelanggan &amp; Pemesanan:</strong> Nama lengkap, alamat email utama, nomor WhatsApp, serta alamat email Google (khusus apabila Anda membeli variasi produk dengan akses Google Drive Terbatas).</li><li><strong>Data Teknis, Unduhan &amp; Lisensi:</strong> Alamat IP, informasi peramban (<em>user-agent</em>), catatan waktu pengunduhan berkas, serta pengenal instans (<em>instance ID</em>) perangkat atau domain saat verifikasi kunci lisensi dijalankan.</li><li><strong>Data Akun Anggota:</strong> Kata sandi terenkripsi, preferensi tampilan, dan riwayat pesanan jika Anda mendaftar sebagai anggota.</li></ul>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Tujuan Penggunaan Informasi',
                        'body' => '<p>Data yang dikumpulkan digunakan secara terbatas untuk kebutuhan operasional layanan berikut:</p><ul><li>Memproses pembayaran melalui gerbang pembayaran dan mengirimkan bukti transaksi, faktur PDF, serta tautan akses produk melalui alamat email.</li><li>Mengirimkan notifikasi status pesanan dan pengingat pembayaran melalui WhatsApp apabila layanan notifikasi WhatsApp diaktifkan pada sistem toko.</li><li>Memberikan izin akses Google Drive Terbatas ke alamat email Google yang Anda cantumkan saat transaksi.</li><li>Menghubungkan riwayat pesanan tamu ke Dasbor Member ketika Anda mendaftar atau masuk dengan alamat email yang sama, serta mengirim informasi pembaruan versi produk.</li><li>Mendeteksi anomali aktivitas IP, mencegah penyalahgunaan tautan unduhan, dan memvalidasi batas aktivasi kunci lisensi.</li></ul>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Keamanan Data & Pihak Ketiga Terkait',
                        'body' => '<p>Seluruh transaksi pembayaran diproses secara terenkripsi oleh <strong>DOKU</strong>. Kami tidak menyimpan nomor kartu kredit atau PIN perbankan Anda di server kami. Untuk kebutuhan teknis tertentu (seperti gerbang pembayaran DOKU, penyimpanan berkas Google Drive, perlindungan formulir Cloudflare Turnstile, serta penyedia gateway WhatsApp jika diaktifkan), data relevan diteruskan secara terbatas sesuai fungsi operasionalnya.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Penggunaan Cookie, Penyimpanan Lokal & Analitik',
                        'body' => '<p>Kami menggunakan cookie esensial untuk mengelola sesi keranjang belanja, keamanan CSRF, preferensi tema tampilan, status panel navigasi, dan status masuk akun Anda. Selain cookie esensial, peramban Anda menyimpan data lokal (<em>localStorage</em>) untuk mencatat status persetujuan cookie serta daftar <em>Wishlist</em> saat Anda belum masuk akun.</p>',
                        'highlight_title' => 'Persetujuan Cookie, Google Tag Manager & Meta Pixel / CAPI',
                        'highlight_body' => '<p>Apabila pengukuran trafik melalui <strong>Google Tag Manager (GTM)</strong> atau <strong>Meta (Facebook) Pixel</strong> diaktifkan pada situs, izin pelacakan analitik dan pemasaran (termasuk cookie pihak ketiga seperti <code>_fbp</code> dan <code>_fbc</code> serta pencatatan konversi melalui <strong>Meta Conversions API</strong>) secara bawaan berada dalam status nonaktif (<em>denied</em>). Pelacakan baru diaktifkan apabila Anda menekan tombol <strong>Terima Semua</strong> pada dialog <em>Pemberitahuan Cookie</em>. Jika Anda menekan <strong>Tolak</strong> atau tidak menyetujuinya, skrip Meta Pixel tidak dimuat dan data konversi tidak dikirim ke Meta. Anda dapat meninjau atau mengubah pilihan persetujuan kapan saja melalui tautan <em>Pengaturan Cookie</em> di bagian bawah halaman.</p>',
                        'highlight_tone' => 'info',
                    ],
                    [
                        'title' => 'Hak Pengguna & Penyimpanan Data',
                        'body' => '<p>Anda berhak mengakses informasi profil Anda, memperbarui data akun dari menu pengaturan profil, melepaskan ikatan instans lisensi yang tidak lagi dipakai, maupun mengajukan permintaan koreksi atau penghapusan akun anggota dengan menghubungi tim dukungan {site_name} melalui kanal kontak resmi yang tercantum di bawah dokumen ini.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                ],
            ],
            'refund' => [
                'badge_text' => 'Jaminan & Kebijakan Transaksi',
                'title' => 'Kebijakan Pengembalian Dana',
                'intro' => 'Harap baca ketentuan pengembalian dana untuk produk digital di {site_name} sebelum menyelesaikan transaksi pembelian.',
                'updated_at' => '17 Desember 2026',
                'meta_title' => 'Kebijakan Pengembalian Dana - {site_name}',
                'meta_description' => 'Syarat dan prosedur pengajuan pengembalian dana (refund) produk digital di {site_name}.',
                'sections' => [
                    [
                        'title' => 'Sifat Produk Digital',
                        'body' => '<p>Seluruh produk yang dijual di <strong>{site_name}</strong> merupakan produk digital non-fisik (seperti <em>template</em> antarmuka, <em>source code</em>, aset grafis, dokumen digital, dan <em>starter kit</em>). Setelah transaksi terverifikasi Lunas melalui gerbang pembayaran DOKU, akses unduhan atau izin akses produk langsung tersedia secara otomatis pada sistem kami.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Ketentuan Pembelian Final',
                        'body' => '<p>Mengingat produk digital tidak dapat dikembalikan secara fisik setelah berkas diunduh atau akses diberikan, <strong>seluruh transaksi yang telah berstatus Lunas bersifat final dan tidak dapat dibatalkan secara sepihak</strong>, kecuali memenuhi syarat khusus yang tercantum pada Bagian 3 di bawah ini.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                    [
                        'title' => 'Kondisi yang Memenuhi Syarat Pengembalian Dana',
                        'body' => '<p>Pengajuan pengembalian dana (<em>refund</em>) dapat diproses apabila salah satu kondisi berikut terbukti terjadi dan telah diverifikasi oleh tim kami:</p>',
                        'highlight_title' => 'Kriteria Pengajuan yang Diterima',
                        'highlight_body' => '<ul><li><strong>Berkas Rusak atau Akses Gagal Teknis:</strong> Berkas yang diunduh terbukti rusak (<em>corrupt</em>), tidak lengkap, atau tautan unduhan maupun akses Google Drive Terbatas tidak dapat diakses karena kendala di sisi kami, dan tim dukungan tidak dapat menyediakan berkas atau akses pengganti dalam waktu 3x24 jam kerja.</li><li><strong>Transaksi Ganda (<em>Double Charge</em>):</strong> Terjadi pemotongan saldo lebih dari satu kali untuk nomor pesanan dan item yang sama akibat gangguan teknis pada sistem pembayaran.</li></ul>',
                        'highlight_tone' => 'info',
                    ],
                    [
                        'title' => 'Kondisi yang Tidak Memenuhi Syarat',
                        'body' => '<p>Pengajuan pengembalian dana tidak dapat disetujui dalam kondisi berikut:</p><ul><li>Berubah pikiran setelah pembayaran terverifikasi Lunas atau setelah berkas berhasil diunduh dan diakses.</li><li>Keterbatasan keahlian teknis, ketidaksesuaian versi perangkat lunak, atau perangkat pengguna yang tidak memenuhi spesifikasi teknologi yang telah dicantumkan pada deskripsi produk.</li><li>Kesalahan pengisian alamat email Google pada transaksi tanpa menghubungi tim dukungan untuk perbaikan izin akses, atau pengajuan klaim yang melewati <strong>7 (tujuh) hari kalender</strong> sejak tanggal transaksi.</li></ul>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'warning',
                    ],
                    [
                        'title' => 'Tata Cara Pengajuan Pengembalian Dana',
                        'body' => '<p>Untuk mengajukan peninjauan pengembalian dana, hubungi tim dukungan {site_name} melalui email resmi atau WhatsApp dukungan yang tercantum di bawah dengan melampirkan bukti lengkap berikut:</p><ul><li>Nomor Pesanan (contoh: <code>ORD-xxxxxx</code>).</li><li>Alamat email dan nomor WhatsApp yang digunakan saat <em>checkout</em>.</li><li>Bukti kendala berupa tangkapan layar (<em>screenshot</em>), rekaman kendala yang dialami, atau bukti mutasi transaksi ganda.</li></ul><p>Tim kami akan meninjau pengajuan dalam waktu 1–3 hari kerja. Apabila disetujui, pengembalian dana diproses ke rekening atau metode pembayaran terkait sesuai ketentuan perbankan dan gerbang pembayaran DOKU.</p>',
                        'highlight_title' => '',
                        'highlight_body' => '',
                        'highlight_tone' => 'neutral',
                    ],
                ],
            ],
        ];
    }

    /**
     * Retrieve a single legal page merged with defaults (raw placeholders preserved for admin editor).
     *
     * @return array<string, mixed>
     */
    public static function getPage(string $slug): array
    {
        $defaults = self::defaults();
        if (! isset(self::PAGE_MAP[$slug], $defaults[$slug])) {
            return [];
        }

        $stored = SiteSetting::getJson(self::PAGE_MAP[$slug]['key'], []);

        return self::mergeWithDefaults($defaults[$slug], $stored);
    }

    /**
     * Retrieve all legal pages merged with defaults (for admin editor).
     *
     * @return array<string, array<string, mixed>>
     */
    public static function getAllPages(): array
    {
        return [
            'terms' => self::getPage('terms'),
            'privacy' => self::getPage('privacy'),
            'refund' => self::getPage('refund'),
        ];
    }

    /**
     * Retrieve a legal page with dynamic store placeholders interpolated safely for public rendering.
     *
     * @return array<string, mixed>
     */
    public static function renderPage(string $slug): array
    {
        $page = self::getPage($slug);
        if ($page === []) {
            return [];
        }

        $replacements = self::buildReplacements();

        $page['badge_text'] = self::replaceText($page['badge_text'] ?? '', $replacements, false);
        $page['title'] = self::replaceText($page['title'] ?? '', $replacements, false);
        $page['intro'] = self::replaceText($page['intro'] ?? '', $replacements, false);
        $page['updated_at'] = self::replaceText($page['updated_at'] ?? '', $replacements, false);
        $page['meta_title'] = self::replaceText($page['meta_title'] ?? '', $replacements, false);
        $page['meta_description'] = self::replaceText($page['meta_description'] ?? '', $replacements, false);

        $sections = is_array($page['sections'] ?? null) ? $page['sections'] : [];
        $page['sections'] = array_values(array_map(function (array $section) use ($replacements): array {
            $tone = (string) ($section['highlight_tone'] ?? 'neutral');

            return [
                'title' => self::replaceText((string) ($section['title'] ?? ''), $replacements, false),
                'body' => self::replaceText((string) ($section['body'] ?? ''), $replacements, true),
                'highlight_title' => self::replaceText((string) ($section['highlight_title'] ?? ''), $replacements, false),
                'highlight_body' => self::replaceText((string) ($section['highlight_body'] ?? ''), $replacements, true),
                'highlight_tone' => in_array($tone, self::HIGHLIGHT_TONES, true) ? $tone : 'neutral',
            ];
        }, $sections));

        return $page;
    }

    /**
     * Return ISO-8601 last modified timestamp for sitemap generation.
     */
    public static function lastModifiedIso(string $slug): ?string
    {
        if (! isset(self::PAGE_MAP[$slug])) {
            return null;
        }

        $setting = SiteSetting::query()
            ->where('key', self::PAGE_MAP[$slug]['key'])
            ->first(['updated_at']);

        if ($setting?->updated_at !== null) {
            return $setting->updated_at->tz('UTC')->toAtomString();
        }

        return CarbonImmutable::create(2026, 12, 17, 0, 0, 0, 'UTC')->toAtomString();
    }

    /**
     * Recursively merge associative defaults with stored payload while replacing list arrays.
     *
     * @param  array<string, mixed>  $defaults
     * @param  array<string, mixed>  $stored
     * @return array<string, mixed>
     */
    public static function mergeWithDefaults(array $defaults, array $stored): array
    {
        $result = $defaults;

        foreach ($stored as $key => $value) {
            if (! array_key_exists($key, $defaults)) {
                continue;
            }

            if (is_array($defaults[$key]) && is_array($value)) {
                if (array_is_list($defaults[$key])) {
                    $result[$key] = array_values($value);
                } else {
                    $result[$key] = self::mergeWithDefaults($defaults[$key], $value);
                }
            } else {
                $result[$key] = $value;
            }
        }

        return $result;
    }

    /**
     * Build dynamic store placeholder replacement values.
     *
     * @return array<string, string>
     */
    private static function buildReplacements(): array
    {
        $siteName = trim((string) SiteSetting::get('site_name', config('app.name', 'Miguna'))) ?: 'Miguna';
        $siteDomain = parse_url((string) config('app.url'), PHP_URL_HOST) ?: request()->getHost() ?: 'miguna.id';
        $supportEmail = trim((string) SiteSetting::get('support_email', 'support@miguna.id')) ?: 'support@miguna.id';
        $contactPhone = trim((string) SiteSetting::get('contact_phone', ''));
        $address = trim((string) SiteSetting::get('address', ''));

        return [
            '{site_name}' => $siteName,
            '{site_domain}' => $siteDomain,
            '{support_email}' => $supportEmail,
            '{contact_phone}' => $contactPhone !== '' ? $contactPhone : '-',
            '{address}' => $address !== '' ? $address : '-',
        ];
    }

    /**
     * Replace placeholders in plain text or HTML strings.
     *
     * @param  array<string, string>  $replacements
     */
    private static function replaceText(string $value, array $replacements, bool $escapeForHtml): string
    {
        if ($value === '') {
            return '';
        }

        $mapped = $escapeForHtml
            ? array_map(static fn (string $val): string => e($val), $replacements)
            : $replacements;

        return strtr($value, $mapped);
    }
}
