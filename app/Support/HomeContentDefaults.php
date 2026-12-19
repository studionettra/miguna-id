<?php

namespace App\Support;

use App\Models\SiteSetting;

class HomeContentDefaults
{
    /**
     * Curated Lucide icon keys supported by the frontend icon registry.
     *
     * @var array<int, string>
     */
    public const ICON_WHITELIST = [
        'zap',
        'shield',
        'refresh-cw',
        'code-2',
        'box',
        'layers',
        'check-circle',
        'star',
        'download',
        'lock',
        'help-circle',
        'clock',
        'award',
        'file-text',
        'compass',
        'sliders',
        'file-spreadsheet',
        'palette',
        'book-open',
        'globe',
        'folder-open',
        'layout-grid',
    ];

    /**
     * Supported category sort modes for the Home categories showcase section.
     *
     * @var array<int, string>
     */
    public const CATEGORY_SORT_MODES = [
        'products_count_desc',
        'name_asc',
        'latest',
    ];

    /**
     * Curated color theme keys for Trust Bar metric cards.
     *
     * @var array<int, string>
     */
    public const COLOR_THEME_WHITELIST = [
        'rose',
        'emerald',
        'purple',
        'amber',
        'zinc',
    ];

    /**
     * Supported product selection modes for the Home featured section.
     *
     * @var array<int, string>
     */
    public const SELECTION_MODES = [
        'featured_first',
        'featured_only',
        'latest',
    ];

    /**
     * Supported display modes for the Hero right-column mockup card.
     *
     * @var array<int, string>
     */
    public const MOCKUP_MODES = [
        'interactive',
        'image',
        'featured_products',
    ];

    /**
     * Supported image sources when the Hero mockup is in image mode.
     *
     * @var array<int, string>
     */
    public const MOCKUP_IMAGE_SOURCES = [
        'product',
        'upload',
    ];

    /**
     * Mapping from section slug to SiteSetting key and group.
     *
     * @var array<string, array{key: string, group: string}>
     */
    public const SECTION_MAP = [
        'seo' => ['key' => 'home_seo', 'group' => 'home'],
        'header_nav' => ['key' => 'home_header_nav', 'group' => 'home'],
        'hero' => ['key' => 'home_hero', 'group' => 'home'],
        'trust_bar' => ['key' => 'home_trust_bar', 'group' => 'home'],
        'categories_section' => ['key' => 'home_categories_section', 'group' => 'home'],
        'bento' => ['key' => 'home_bento_features', 'group' => 'home'],
        'featured_section' => ['key' => 'home_featured_section', 'group' => 'home'],
        'bundles_section' => ['key' => 'home_bundles_section', 'group' => 'home'],
        'reviews_section' => ['key' => 'home_reviews_section', 'group' => 'home'],
        'articles_section' => ['key' => 'home_articles_section', 'group' => 'home'],
        'faq' => ['key' => 'home_faq', 'group' => 'home'],
        'footer' => ['key' => 'footer_content', 'group' => 'footer'],
    ];

    /**
     * Return all default section configurations.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function defaults(): array
    {
        $siteName = config('app.name', 'Miguna');

        return [
            'seo' => [
                'meta_title' => 'Produk Digital Siap Pakai — Worksheet PDF, Template Google Sheet, Canva & Web App | '.$siteName,
                'meta_description' => 'Temukan worksheet PDF anak siap cetak, template Google Sheet UMKM, template desain Canva, dan aplikasi web siap pakai dari '.$siteName.'.',
                'page_title' => 'Worksheet PDF, Template Google Sheet, Canva & Web App',
            ],
            'header_nav' => [
                'show_category_dropdown' => true,
                'category_dropdown_label' => 'Kategori',
                'max_dropdown_categories' => 6,
                'show_track_order_link' => true,
                'show_mobile_drawer_categories' => true,
                'show_mobile_bottom_bundle_tab' => true,
            ],
            'hero' => [
                'badge_text' => 'Katalog Produk Digital 2026',
                'title_prefix' => 'Produk digital siap pakai untuk',
                'title_highlight' => 'keluarga, UMKM, dan kreator.',
                'typing_enabled' => true,
                'typing_phrases_by_mode' => [
                    'interactive' => [
                        'keluarga, UMKM, dan kreator.',
                        'akses otomatis setelah bayar.',
                        'template dan web app siap pakai.',
                    ],
                    'image' => [
                        'produk pilihan siap pakai.',
                        'keluarga, UMKM, dan kreator.',
                        'alur kerja yang lebih rapi.',
                    ],
                    'featured_products' => [
                        'kebutuhan harian yang lebih teratur.',
                        'pencatatan keuangan dan usaha.',
                        'aktivitas belajar dan kerja kreatif.',
                    ],
                ],
                'subtitle' => 'Dapatkan worksheet PDF anak, template Google Sheet UMKM, template desain Canva, dan web app. Akses instan tersedia otomatis setelah pembayaran terverifikasi.',
                'search_placeholder' => 'Cari template, script, tema...',
                'show_category_chips' => true,
                'max_category_chips' => 4,
                'primary_cta' => [
                    'label' => 'Lihat Katalog',
                    'href' => '/products',
                ],
                'secondary_cta' => [
                    'label' => 'Lihat Paket Bundle',
                    'href' => '/bundles',
                ],
                'mockup' => [
                    'enabled' => true,
                    'mode' => 'interactive',
                    'browser_url' => 'miguna.id/demo/starter-kit',
                    'live_label' => 'Live',
                    'eyebrow' => 'Produk Digital',
                    'title' => 'Worksheet, Sheet & Web App',
                    'status_badge' => 'Akses Instan',
                    'stat_cards' => [
                        [
                            'label' => 'Edukasi Anak',
                            'value' => 'Worksheet PDF',
                            'tone' => 'neutral',
                        ],
                        [
                            'label' => 'Operasional UMKM',
                            'value' => 'Google Sheet',
                            'tone' => 'rose',
                        ],
                        [
                            'label' => 'Desain & Kode',
                            'value' => 'Canva & Web App',
                            'tone' => 'emerald',
                        ],
                    ],
                    'terminal_title' => 'akses-otomatis',
                    'terminal_badge' => 'SIAP',
                    'terminal_lines' => [
                        '> Verifikasi pembayaran DOKU',
                        '> Tautan Drive / Sheet / Canva terbuka',
                        '✓ Akses tersimpan di Dasbor Member',
                    ],
                    'badge_top' => [
                        'icon' => 'shield',
                        'text' => 'Berkas Terkurasi',
                    ],
                    'badge_bottom' => [
                        'icon' => 'zap',
                        'text' => 'Tautan Akses Instan',
                    ],
                    'image' => [
                        'source_type' => 'product',
                        'product_id' => null,
                        'uploaded_path' => null,
                        'alt_text' => '',
                        'show_browser_frame' => true,
                        'use_product_link' => true,
                        'link_href' => '',
                    ],
                    'featured_products' => [
                        'card_title' => '3 Produk Pilihan',
                        'card_subtitle' => 'Pilih kebutuhan yang paling sesuai saat ini',
                        'card_badge' => 'Siap Pakai',
                        'cta_label' => 'Lihat Produk',
                        'demo_label' => 'Live Demo',
                        'items' => [],
                    ],
                ],
            ],
            'trust_bar' => [
                'enabled' => true,
                'items' => [
                    [
                        'icon' => 'zap',
                        'color_theme' => 'rose',
                        'title' => 'Akses Otomatis',
                        'description' => 'Tersedia langsung setelah pembayaran terverifikasi',
                    ],
                    [
                        'icon' => 'shield',
                        'color_theme' => 'emerald',
                        'title' => 'Berkas Terverifikasi',
                        'description' => 'Diperiksa manual sebelum dipublikasikan',
                    ],
                    [
                        'icon' => 'refresh-cw',
                        'color_theme' => 'purple',
                        'title' => 'Pembaruan Gratis',
                        'description' => 'Akses pembaruan minor berkelanjutan',
                    ],
                    [
                        'icon' => 'code-2',
                        'color_theme' => 'amber',
                        'title' => 'Siap Duplikasi & Edit',
                        'description' => 'Mudah disesuaikan untuk kebutuhan pribadi maupun usaha',
                    ],
                ],
            ],
            'categories_section' => [
                'enabled' => true,
                'eyebrow' => 'Kategori Produk',
                'title' => 'Jelajahi Berdasarkan Kebutuhan',
                'subtitle' => 'Pilih jenis produk digital yang paling sesuai dengan aktivitas belajar, pencatatan usaha, maupun pekerjaan harian Anda.',
                'view_all_label' => 'Lihat Semua Katalog',
                'limit' => 6,
                'sort_by' => 'products_count_desc',
                'show_description' => true,
                'show_product_count' => true,
            ],
            'bento' => [
                'enabled' => true,
                'eyebrow' => 'Kelebihan Utama',
                'title' => 'Praktis digunakan dan terstruktur rapi.',
                'subtitle' => 'Setiap produk disusun agar langsung dapat dipakai, baik untuk aktivitas belajar anak, pencatatan usaha UMKM, materi desain, maupun pengembangan web app.',
                'cards' => [
                    [
                        'icon' => 'zap',
                        'title' => 'Akses Otomatis Tanpa Antre',
                        'description' => 'Begitu pembayaran berhasil diverifikasi oleh DOKU, tautan akses langsung terbuka tanpa perlu menunggu konfirmasi manual dari admin.',
                        'col_span' => 2,
                    ],
                    [
                        'icon' => 'box',
                        'title' => 'Format Populer',
                        'description' => 'Tersedia dalam format PDF siap cetak, Google Sheet, template Canva, serta web app Laravel dan React.',
                        'col_span' => 1,
                    ],
                ],
                'cta_banner' => [
                    'enabled' => true,
                    'icon' => 'shield',
                    'title' => 'Lisensi Jelas & Pembaruan Berkelanjutan',
                    'description' => 'Gabungkan beberapa produk pilihan dalam satu transaksi lebih hemat dengan hak akses pembaruan minor tanpa biaya langganan.',
                    'button_label' => 'Lihat Paket Bundle',
                    'button_href' => '/bundles',
                ],
            ],
            'featured_section' => [
                'enabled' => true,
                'eyebrow' => 'Rilis Terbaru',
                'title' => 'Produk Terbaru',
                'subtitle' => 'Produk digital terbaru yang tersedia di katalog Miguna.',
                'view_all_label' => 'Lihat Semua Katalog',
                'selection_mode' => 'featured_first',
                'limit' => 6,
                'show_category_tabs' => true,
                'max_category_tabs' => 5,
                'show_compare_price' => true,
                'show_free_badge' => true,
                'show_demo_badge' => true,
            ],
            'bundles_section' => [
                'enabled' => true,
                'eyebrow' => 'Paket Hemat',
                'title' => 'Paket Bundle Pilihan',
                'subtitle' => 'Dapatkan beberapa produk digital sekaligus dengan potongan harga otomatis dalam satu transaksi.',
                'view_all_label' => 'Lihat Semua Bundle',
                'limit' => 3,
            ],
            'reviews_section' => [
                'enabled' => true,
                'eyebrow' => 'Ulasan Pembeli',
                'title' => 'Pengalaman Pengguna Miguna',
                'subtitle' => 'Ulasan dari pembeli yang telah menggunakan produk digital kami.',
                'limit' => 3,
                'min_rating' => 4,
                'verified_only' => true,
            ],
            'articles_section' => [
                'enabled' => true,
                'eyebrow' => 'Panduan & Artikel',
                'title' => 'Tips & Panduan Terbaru',
                'subtitle' => 'Panduan praktis seputar penggunaan template, worksheet, Google Sheet, dan web app.',
                'view_all_label' => 'Lihat Semua Artikel',
                'limit' => 3,
            ],
            'faq' => [
                'enabled' => true,
                'badge_text' => 'Pertanyaan Umum',
                'title' => 'Seputar Pembelian Produk Digital',
                'subtitle' => 'Hal-hal yang sering ditanyakan sebelum melakukan transaksi.',
                'items' => [
                    [
                        'question' => 'Bagaimana cara menerima dan mengakses produk setelah pembayaran?',
                        'answer' => 'Begitu pembayaran Anda terverifikasi oleh DOKU, halaman status langsung menampilkan tombol Buka Akses secara otomatis. Tautan Google Drive, salinan Google Sheet, template Canva, atau web app serta kunci lisensi (bila ada) juga dikirim melalui email dan WhatsApp.',
                    ],
                    [
                        'question' => 'Produk digital apa saja yang tersedia di Miguna?',
                        'answer' => 'Kami menyediakan worksheet PDF edukasi anak siap cetak, template Google Sheet untuk operasional UMKM, template desain Canva siap sunting, serta web app atau starter kit.',
                    ],
                    [
                        'question' => 'Bolehkah produk ini digunakan untuk kebutuhan bisnis atau proyek komersial?',
                        'answer' => 'Bisa. Pilih variasi lisensi yang sesuai kebutuhan (personal, bisnis UMKM, atau komersial) pada halaman detail produk sebelum melanjutkan ke keranjang.',
                    ],
                    [
                        'question' => 'Metode pembayaran apa saja yang didukung?',
                        'answer' => 'Kami mendukung pembayaran Virtual Account berbagai bank di Indonesia (BRI, BNI, Permata, CIMB Niaga, Danamon, BSI, dan lainnya), QRIS, e-Wallet, serta gerai retail (Indomaret dan Alfamart) melalui payment gateway resmi DOKU.',
                    ],
                    [
                        'question' => 'Bagaimana jika tautan produk atau izin Google Drive mengalami kendala?',
                        'answer' => 'Jika Anda menemui kendala saat menyalin template Google Sheet, membuka template Canva, atau mengakses folder Google Drive terbatas, hubungi kami melalui WhatsApp atau email resmi dengan menyertakan nomor pesanan Anda.',
                    ],
                ],
            ],
            'footer' => [
                'description' => 'Toko produk digital Indonesia yang menyediakan worksheet PDF edukasi anak, template Google Sheet UMKM, template desain Canva, serta web app dengan akses instan setelah pembayaran terverifikasi.',
                'trust_badge' => 'Pembayaran Terenkripsi DOKU',
                'copyright_text' => 'Hak cipta dilindungi undang-undang.',
                'subfooter_note' => 'Akses Unduhan Otomatis & Lisensi Resmi',
                'whatsapp_cta_enabled' => true,
                'whatsapp_cta_message' => 'Halo Tim {site_name}, saya ingin bertanya seputar produk digital.',
                'products_column' => [
                    'title' => 'Produk',
                    'links' => [
                        ['label' => 'Katalog Produk', 'href' => '/products', 'is_external' => false],
                        ['label' => 'Paket Bundle', 'href' => '/bundles', 'is_external' => false],
                        ['label' => 'Keranjang Belanja', 'href' => '/cart', 'is_external' => false],
                        ['label' => 'Artikel & Berita', 'href' => '/articles', 'is_external' => false],
                    ],
                ],
                'account_column_title' => 'Akun & Layanan',
                'legal_column' => [
                    'title' => 'Legalitas',
                    'links' => [
                        ['label' => 'Syarat & Ketentuan', 'href' => '/terms', 'is_external' => false],
                        ['label' => 'Kebijakan Privasi', 'href' => '/privacy-policy', 'is_external' => false],
                        ['label' => 'Kebijakan Pengembalian Dana', 'href' => '/refund-policy', 'is_external' => false],
                    ],
                ],
            ],
        ];
    }

    /**
     * Retrieve a single merged section by its slug.
     *
     * @return array<string, mixed>
     */
    public static function getSection(string $section): array
    {
        $defaults = self::defaults();
        if (! isset(self::SECTION_MAP[$section], $defaults[$section])) {
            return [];
        }

        $key = self::SECTION_MAP[$section]['key'];
        $stored = SiteSetting::getJson($key, []);

        return self::mergeWithDefaults($defaults[$section], $stored);
    }

    /**
     * Retrieve all Home-specific sections merged with defaults.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function getHomeSections(): array
    {
        return [
            'seo' => self::getSection('seo'),
            'hero' => self::getSection('hero'),
            'trust_bar' => self::getSection('trust_bar'),
            'categories_section' => self::getSection('categories_section'),
            'bento' => self::getSection('bento'),
            'featured_section' => self::getSection('featured_section'),
            'bundles_section' => self::getSection('bundles_section'),
            'reviews_section' => self::getSection('reviews_section'),
            'articles_section' => self::getSection('articles_section'),
            'faq' => self::getSection('faq'),
        ];
    }

    /**
     * Retrieve all sections (Home + Header Nav + Footer) merged with defaults.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function getAllSections(): array
    {
        return [
            ...self::getHomeSections(),
            'header_nav' => self::getSection('header_nav'),
            'footer' => self::getSection('footer'),
        ];
    }

    /**
     * Recursively merge associative arrays while replacing list arrays directly when stored.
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
}
