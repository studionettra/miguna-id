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
     * Supported display layout modes for the Home Bento / Buying Guide section.
     *
     * @var array<int, string>
     */
    public const BENTO_LAYOUT_MODES = [
        'steps',
        'bento',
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
     * Supported visibility modes for the Hero search bar.
     *
     * @var array<int, string>
     */
    public const HERO_SEARCH_VISIBILITY_MODES = [
        'mobile_only',
        'always',
        'hidden',
    ];

    /**
     * Supported sources for Hero quick shortcut chips.
     *
     * @var array<int, string>
     */
    public const HERO_CHIP_SOURCES = [
        'categories',
        'tags',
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
                'meta_title' => 'Produk Digital Siap Pakai: Worksheet PDF, Template Google Sheet, Canva & Web App | '.$siteName,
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
                'badge_text' => 'Bayar Sekali · Langsung Pakai',
                'title_prefix' => 'Produk digital siap pakai untuk',
                'title_highlight' => 'keluarga, UMKM, dan kreator.',
                'typing_enabled' => true,
                'typing_phrases_by_mode' => [
                    'interactive' => [
                        'keluarga, UMKM, dan kreator.',
                        'belajar anak lebih terarah.',
                        'pencatatan usaha lebih rapi.',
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
                'subtitle' => 'Worksheet PDF siap cetak, template Google Sheet untuk usaha, template Canva, hingga aplikasi web. Bayar sekali tanpa langganan bulanan, tautan langsung terbuka setelah lunas.',
                'search_bar_visibility' => 'mobile_only',
                'search_placeholder' => 'Cari worksheet, Google Sheet, Canva, web app...',
                'show_category_chips' => true,
                'chip_source' => 'categories',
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
                    'browser_url' => 'miguna.id/katalog',
                    'live_label' => 'Aktif',
                    'eyebrow' => 'Produk Digital',
                    'title' => 'Worksheet, Sheet & Web App',
                    'status_badge' => 'Langsung Pakai',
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
                            'label' => 'Desain & Aplikasi',
                            'value' => 'Canva & Web App',
                            'tone' => 'emerald',
                        ],
                    ],
                    'terminal_title' => 'Alur Akses Produk',
                    'terminal_badge' => 'OTOMATIS',
                    'terminal_lines' => [
                        '> Pilih produk & selesaikan bayar lewat DOKU',
                        '> Tautan Google Drive, Sheet, atau Canva terbuka',
                        '✓ Riwayat & faktur tersimpan rapi di Dasbor',
                    ],
                    'badge_top' => [
                        'icon' => 'shield',
                        'text' => 'Diperiksa Sebelum Rilis',
                    ],
                    'badge_bottom' => [
                        'icon' => 'zap',
                        'text' => 'Akses Langsung Terbuka',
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
                        'title' => 'Akses Langsung',
                        'description' => 'Tautan produk terbuka begitu pembayaran lunas',
                    ],
                    [
                        'icon' => 'shield',
                        'color_theme' => 'emerald',
                        'title' => 'File Siap Pakai',
                        'description' => 'Setiap produk diperiksa manual sebelum tayang',
                    ],
                    [
                        'icon' => 'refresh-cw',
                        'color_theme' => 'purple',
                        'title' => 'Gratis Pembaruan',
                        'description' => 'Dapat versi terbaru bila ada perbaikan file',
                    ],
                    [
                        'icon' => 'code-2',
                        'color_theme' => 'amber',
                        'title' => 'Mudah Disalin & Diedit',
                        'description' => 'Bisa disesuaikan untuk keperluan pribadi atau usaha',
                    ],
                ],
            ],
            'categories_section' => [
                'enabled' => true,
                'eyebrow' => 'Kategori',
                'title' => 'Pilih Sesuai Kebutuhan Anda',
                'subtitle' => 'Temukan produk digital yang pas untuk aktivitas belajar anak, pencatatan usaha, maupun pekerjaan harian.',
                'view_all_label' => 'Lihat Semua Katalog',
                'limit' => 6,
                'sort_by' => 'products_count_desc',
                'show_description' => true,
                'show_product_count' => true,
            ],
            'bento' => [
                'enabled' => true,
                'layout_mode' => 'steps',
                'eyebrow' => 'Cara Membeli',
                'title' => 'Beli sekali, langsung pakai dalam 3 langkah.',
                'subtitle' => 'Bisa langsung beli tanpa daftar akun dan tanpa kirim bukti transfer. Pembayaran diproses lewat DOKU dan tautan produk langsung terbuka.',
                'show_payment_methods' => true,
                'payment_methods_label' => 'QRIS, Virtual Account Bank, e-Wallet, Alfamart & Indomaret',
                'member_benefit_note' => 'Bisa langsung checkout sebagai Tamu. Buat akun gratis dengan email yang sama kapan saja agar riwayat pesanan, faktur PDF, dan pembaruan file tersimpan rapi di Dasbor.',
                'cards' => [
                    [
                        'icon' => 'compass',
                        'title' => 'Pilih Produk & Varian',
                        'description' => 'Tentukan worksheet PDF, template Google Sheet, Canva, atau aplikasi web yang dibutuhkan. Anda bisa langsung checkout sebagai Tamu atau masuk akun.',
                        'col_span' => 1,
                    ],
                    [
                        'icon' => 'shield',
                        'title' => 'Bayar Lewat DOKU',
                        'description' => 'Selesaikan pembayaran lewat QRIS, Virtual Account bank, e-Wallet, atau gerai retail. Status pesanan terkonfirmasi tanpa perlu kirim bukti transfer.',
                        'col_span' => 1,
                    ],
                    [
                        'icon' => 'download',
                        'title' => 'Buka Akses & Unduh',
                        'description' => 'Tautan Google Drive, salinan Google Sheet, Canva, atau aplikasi web langsung terbuka di halaman status pesanan, email, WhatsApp, dan Dasbor Member.',
                        'col_span' => 1,
                    ],
                ],
                'cta_banner' => [
                    'enabled' => true,
                    'icon' => 'layers',
                    'title' => 'Butuh lebih dari satu produk? Ambil paket lebih hemat.',
                    'description' => 'Gabungkan beberapa produk pilihan dalam satu transaksi dengan potongan harga langsung, tanpa biaya langganan.',
                    'button_label' => 'Lihat Paket Bundle',
                    'button_href' => '/bundles',
                ],
            ],
            'featured_section' => [
                'enabled' => true,
                'eyebrow' => '',
                'title' => 'Produk Pilihan',
                'subtitle' => 'Koleksi produk digital siap pakai yang bisa langsung digunakan setelah pembelian.',
                'view_all_label' => 'Lihat Semua Katalog',
                'selection_mode' => 'featured_first',
                'limit' => 6,
                'show_category_tabs' => true,
                'show_free_tab' => true,
                'max_category_tabs' => 5,
                'show_compare_price' => true,
                'show_free_badge' => true,
                'show_demo_badge' => true,
            ],
            'bundles_section' => [
                'enabled' => true,
                'eyebrow' => 'Paket Hemat',
                'title' => 'Paket Bundle Pilihan',
                'subtitle' => 'Dapatkan beberapa produk digital sekaligus dengan potongan harga langsung dalam satu transaksi.',
                'view_all_label' => 'Lihat Semua Bundle',
                'limit' => 3,
            ],
            'reviews_section' => [
                'enabled' => true,
                'eyebrow' => '',
                'title' => 'Kata Pembeli',
                'subtitle' => 'Ulasan asli dari pembeli yang sudah menggunakan produk digital Miguna.',
                'limit' => 3,
                'min_rating' => 4,
                'verified_only' => true,
            ],
            'articles_section' => [
                'enabled' => true,
                'eyebrow' => 'Panduan',
                'title' => 'Panduan & Tips Terbaru',
                'subtitle' => 'Panduan praktis seputar penggunaan worksheet PDF, template Google Sheet, Canva, dan aplikasi web.',
                'view_all_label' => 'Lihat Semua Artikel',
                'limit' => 3,
            ],
            'faq' => [
                'enabled' => true,
                'badge_text' => '',
                'title' => 'Pertanyaan yang Sering Diajukan',
                'subtitle' => 'Jawaban singkat seputar cara beli, pembayaran, dan akses file.',
                'items' => [
                    [
                        'question' => 'Bagaimana cara menerima dan mengakses produk setelah bayar?',
                        'answer' => 'Begitu pembayaran lunas melalui DOKU, halaman status pesanan langsung menampilkan tombol Buka Akses. Tautan Google Drive, salinan Google Sheet, template Canva, atau aplikasi web serta kunci lisensi (bila ada) juga dikirim ke email dan WhatsApp Anda.',
                    ],
                    [
                        'question' => 'Produk digital apa saja yang tersedia di Miguna?',
                        'answer' => 'Kami menyediakan worksheet PDF edukasi anak siap cetak, template Google Sheet untuk operasional UMKM, template desain Canva siap edit, serta aplikasi web siap pakai.',
                    ],
                    [
                        'question' => 'Apakah produk boleh dipakai untuk keperluan usaha atau komersial?',
                        'answer' => 'Boleh. Pilih varian lisensi yang sesuai kebutuhan (personal, bisnis UMKM, atau komersial) pada halaman detail produk sebelum menambahkan ke keranjang.',
                    ],
                    [
                        'question' => 'Metode pembayaran apa saja yang didukung?',
                        'answer' => 'Anda bisa membayar menggunakan QRIS, Virtual Account berbagai bank di Indonesia (BRI, BNI, Permata, CIMB Niaga, Danamon, BSI, dan lainnya), e-Wallet, serta gerai retail (Indomaret dan Alfamart) melalui DOKU.',
                    ],
                    [
                        'question' => 'Bagaimana jika tautan produk atau izin Google Drive mengalami kendala?',
                        'answer' => 'Jika Anda menemui kendala saat menyalin template Google Sheet, membuka template Canva, atau mengakses folder Google Drive, hubungi kami melalui WhatsApp atau email resmi dengan menyertakan nomor pesanan Anda.',
                    ],
                ],
            ],
            'footer' => [
                'description' => 'Toko produk digital Indonesia yang menyediakan worksheet PDF edukasi anak, template Google Sheet UMKM, template desain Canva, dan aplikasi web siap pakai. Bayar sekali tanpa langganan bulanan, tautan file langsung terbuka setelah pembayaran lunas.',
                'trust_badge' => 'Pembayaran Terenkripsi DOKU',
                'copyright_text' => 'Hak cipta dilindungi undang-undang.',
                'subfooter_note' => 'Pembayaran otomatis via DOKU · Tautan produk langsung terbuka setelah lunas',
                'whatsapp_cta_enabled' => true,
                'whatsapp_cta_message' => 'Halo Tim {site_name}, saya ingin bertanya seputar produk digital.',
                'products_column' => [
                    'title' => 'Produk',
                    'links' => [
                        ['label' => 'Katalog Produk', 'href' => '/products', 'is_external' => false],
                        ['label' => 'Paket Bundle', 'href' => '/bundles', 'is_external' => false],
                        ['label' => 'Keranjang Belanja', 'href' => '/cart', 'is_external' => false],
                        ['label' => 'Panduan & Artikel', 'href' => '/articles', 'is_external' => false],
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
