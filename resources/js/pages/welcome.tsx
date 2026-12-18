import { useState, FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import {
    ArrowRight,
    Layers,
    Search,
    ChevronDown,
    HelpCircle,
    Heart,
    Star,
} from 'lucide-react';
import { useWishlist } from '@/hooks/use-wishlist';
import { getRegisteredIcon } from '@/lib/icon-registry';
import { HeroTypingText } from '@/components/HeroTypingText';
import { HeroFeaturedProductsCard } from '@/components/HeroFeaturedProductsCard';
import type {
    HomeContentPayload,
    ResolvedHeroMockupMedia,
} from '@/types/home-content';

type ProductVariation = {
    id: number;
    name: string;
    price: number;
};

type Product = {
    id: number;
    title: string;
    slug: string;
    description: string;
    cover_image: string | null;
    category: {
        name: string;
    };
    variations: ProductVariation[];
    reviews_avg_rating?: number | null;
    reviews_count?: number;
};

type Category = {
    id: number;
    name: string;
    slug: string;
    products_count?: number;
};

type Props = {
    featuredProducts: Product[];
    categories?: Category[];
    homeContent?: HomeContentPayload;
    heroMockupMedia?: ResolvedHeroMockupMedia;
};

const TRUST_BAR_THEMES: Record<string, string> = {
    rose: 'bg-rose-50 text-[#ED2144] dark:bg-[#ED2144]/15 dark:text-[#F85A89]',
    emerald:
        'bg-green-50 text-green-600 dark:border dark:border-emerald-500/20 dark:bg-emerald-950/50 dark:text-emerald-300',
    purple: 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300',
    zinc: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200',
};

const MOCKUP_STAT_TONES: Record<string, string> = {
    neutral: 'text-zinc-900 dark:text-[#f4f7f3]',
    rose: 'text-[#ED2144] dark:text-[#F85A89]',
    emerald: 'text-green-600 dark:text-emerald-300',
};

const BENTO_COL_SPANS: Record<number, string> = {
    1: 'col-span-1',
    2: 'col-span-1 md:col-span-2',
    3: 'col-span-1 md:col-span-3',
};

const FALLBACK_HOME_CONTENT: HomeContentPayload = {
    seo: {
        meta_title:
            'Produk Digital Siap Pakai — Worksheet PDF, Template Google Sheet, Canva & Web App | Miguna',
        meta_description:
            'Temukan worksheet PDF anak siap cetak, template Google Sheet UMKM, template desain Canva, dan aplikasi web siap pakai dari Miguna.',
        page_title: 'Worksheet PDF, Template Google Sheet, Canva & Web App',
    },
    hero: {
        badge_text: 'Katalog Produk Digital 2026',
        title_prefix: 'Produk digital siap pakai untuk',
        title_highlight: 'keluarga, UMKM, dan kreator.',
        typing_enabled: true,
        typing_phrases_by_mode: {
            interactive: [
                'keluarga, UMKM, dan kreator.',
                'akses otomatis setelah bayar.',
                'template dan web app siap pakai.',
            ],
            image: [
                'produk pilihan siap pakai.',
                'keluarga, UMKM, dan kreator.',
                'alur kerja yang lebih rapi.',
            ],
            featured_products: [
                'kebutuhan harian yang lebih teratur.',
                'pencatatan keuangan dan usaha.',
                'aktivitas belajar dan kerja kreatif.',
            ],
        },
        subtitle:
            'Dapatkan worksheet PDF anak, template Google Sheet UMKM, template desain Canva, dan web app. Akses instan tersedia otomatis setelah pembayaran terverifikasi.',
        search_placeholder: 'Cari template, script, tema...',
        show_category_chips: true,
        max_category_chips: 4,
        primary_cta: { label: 'Lihat Katalog', href: '/products' },
        secondary_cta: { label: 'Panduan & Artikel', href: '/articles' },
        mockup: {
            enabled: true,
            mode: 'interactive',
            browser_url: 'miguna.id/demo/starter-kit',
            live_label: 'Live',
            eyebrow: 'Produk Digital',
            title: 'Worksheet, Sheet & Web App',
            status_badge: 'Akses Instan',
            stat_cards: [
                {
                    label: 'Edukasi Anak',
                    value: 'Worksheet PDF',
                    tone: 'neutral',
                },
                {
                    label: 'Operasional UMKM',
                    value: 'Google Sheet',
                    tone: 'rose',
                },
                {
                    label: 'Desain & Kode',
                    value: 'Canva & Web App',
                    tone: 'emerald',
                },
            ],
            terminal_title: 'akses-otomatis',
            terminal_badge: 'SIAP',
            terminal_lines: [
                '> Verifikasi pembayaran DOKU',
                '> Tautan Drive / Sheet / Canva terbuka',
                '✓ Akses tersimpan di Dasbor Member',
            ],
            badge_top: { icon: 'shield', text: 'Berkas Terkurasi' },
            badge_bottom: { icon: 'zap', text: 'Tautan Akses Instan' },
            image: {
                source_type: 'product',
                product_id: null,
                uploaded_path: null,
                alt_text: '',
                show_browser_frame: true,
                use_product_link: true,
                link_href: '',
            },
            featured_products: {
                card_title: '3 Produk Pilihan',
                card_subtitle: 'Pilih kebutuhan yang paling sesuai saat ini',
                card_badge: 'Siap Pakai',
                cta_label: 'Lihat Produk',
                demo_label: 'Live Demo',
                items: [],
            },
        },
    },
    trust_bar: {
        enabled: true,
        items: [
            {
                icon: 'zap',
                color_theme: 'rose',
                title: 'Akses Otomatis',
                description:
                    'Tersedia langsung setelah pembayaran terverifikasi',
            },
            {
                icon: 'shield',
                color_theme: 'emerald',
                title: 'Berkas Terverifikasi',
                description: 'Diperiksa manual sebelum dipublikasikan',
            },
            {
                icon: 'refresh-cw',
                color_theme: 'purple',
                title: 'Pembaruan Gratis',
                description: 'Akses pembaruan minor berkelanjutan',
            },
            {
                icon: 'code-2',
                color_theme: 'amber',
                title: 'Siap Duplikasi & Edit',
                description:
                    'Mudah disesuaikan untuk kebutuhan pribadi maupun usaha',
            },
        ],
    },
    bento: {
        enabled: true,
        eyebrow: 'Kelebihan Utama',
        title: 'Praktis digunakan dan terstruktur rapi.',
        subtitle:
            'Setiap produk disusun agar langsung dapat dipakai, baik untuk aktivitas belajar anak, pencatatan usaha UMKM, materi desain, maupun pengembangan web app.',
        cards: [
            {
                icon: 'zap',
                title: 'Akses Otomatis Tanpa Antre',
                description:
                    'Begitu pembayaran berhasil diverifikasi oleh DOKU, tautan akses langsung terbuka tanpa perlu menunggu konfirmasi manual dari admin.',
                col_span: 2,
            },
            {
                icon: 'box',
                title: 'Format Populer',
                description:
                    'Tersedia dalam format PDF siap cetak, Google Sheet, template Canva, serta web app Laravel dan React.',
                col_span: 1,
            },
        ],
        cta_banner: {
            enabled: true,
            icon: 'shield',
            title: 'Lisensi Jelas & Garansi Pembaruan',
            description:
                'Setiap pembelian mencakup hak unduh pembaruan minor di masa depan tanpa biaya langganan bulanan.',
            button_label: 'Daftar Akun Sekarang',
            button_href: '/register',
        },
    },
    featured_section: {
        eyebrow: 'Rilis Terbaru',
        title: 'Produk Terbaru',
        subtitle: 'Produk digital terbaru yang tersedia di katalog Miguna.',
        view_all_label: 'Lihat Semua Katalog',
        selection_mode: 'featured_first',
        limit: 6,
    },
    faq: {
        enabled: true,
        badge_text: 'Pertanyaan Umum',
        title: 'Seputar Pembelian Produk Digital',
        subtitle: 'Hal-hal yang sering ditanyakan sebelum melakukan transaksi.',
        items: [],
    },
};

function isExternalHref(href: string): boolean {
    return /^https?:\/\//i.test(href);
}

export default function Welcome({
    featuredProducts,
    categories,
    homeContent,
    heroMockupMedia,
}: Props) {
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [heroSearch, setHeroSearch] = useState('');
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const content = homeContent ?? FALLBACK_HOME_CONTENT;
    const { seo, hero, trust_bar, bento, featured_section, faq } = content;
    const featuredMockupItems = heroMockupMedia?.featured_products_items ?? [];
    const showFeaturedProductsMockup = Boolean(
        hero.mockup.enabled &&
        heroMockupMedia?.active_mode === 'featured_products' &&
        featuredMockupItems.length > 0,
    );
    const showImageMockup = Boolean(
        hero.mockup.enabled &&
        heroMockupMedia?.active_mode === 'image' &&
        heroMockupMedia.image_url,
    );
    const showBrowserHeader =
        !showFeaturedProductsMockup &&
        (!showImageMockup || Boolean(heroMockupMedia?.show_browser_frame));
    const effectiveMockupMode = showFeaturedProductsMockup
        ? 'featured_products'
        : showImageMockup
          ? 'image'
          : 'interactive';
    const activeTypingPhrases =
        hero.typing_phrases_by_mode?.[effectiveMockupMode] ?? [
            hero.title_highlight,
        ];

    const handleHeroSearch = (e: FormEvent) => {
        e.preventDefault();
        if (heroSearch.trim()) {
            router.get('/products', { search: heroSearch.trim() });
        } else {
            router.get('/products');
        }
    };

    const TopBadgeIcon = getRegisteredIcon(hero.mockup.badge_top.icon);
    const BottomBadgeIcon = getRegisteredIcon(hero.mockup.badge_bottom.icon);
    const BentoBannerIcon = getRegisteredIcon(bento.cta_banner.icon);

    return (
        <GuestLayout>
            <Head title={seo.page_title} />

            {/* Hero Section */}
            <section className="relative overflow-hidden border-b border-zinc-200/60 bg-gradient-to-b from-rose-50/50 via-zinc-50 to-white pt-16 pb-24 sm:pt-24 md:pb-32 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#081007] dark:via-[#162015] dark:to-[#313A2E]">
                {/* Ambient Radial Glows (Dark Olive Mode) */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -left-24 hidden h-80 w-80 rounded-full bg-[#ED2144]/15 blur-3xl dark:block"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 -bottom-24 hidden h-96 w-96 rounded-full bg-[#F85A89]/12 blur-3xl dark:block"
                />

                <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="items-center lg:grid lg:grid-cols-12 lg:gap-12">
                        {/* Hero Left Column: Copy & Search */}
                        <div
                            className={`sm:text-center md:mx-auto lg:text-left ${hero.mockup.enabled ? 'lg:col-span-6' : 'lg:col-span-8'}`}
                        >
                            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-rose-100/70 px-3.5 py-1 text-xs font-semibold text-[#ED2144] ring-1 ring-[#ED2144]/20 ring-inset dark:bg-[#273425]/90 dark:text-[#F85A89] dark:ring-[#F85A89]/25">
                                <Layers className="h-3.5 w-3.5" />
                                <span>{hero.badge_text}</span>
                            </div>

                            <h1 className="text-4xl leading-[1.12] font-extrabold tracking-tight text-[#313A2E] sm:text-5xl md:text-6xl dark:text-[#f4f7f3]">
                                <span className="block">
                                    {hero.title_prefix}
                                </span>
                                <HeroTypingText
                                    phrases={activeTypingPhrases}
                                    enabled={Boolean(hero.typing_enabled)}
                                    fallback={hero.title_highlight}
                                    className="mt-1"
                                />
                            </h1>

                            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:mx-auto sm:text-lg lg:mx-0 dark:text-[#b2beb0]">
                                {hero.subtitle}
                            </p>

                            {/* Hero Search Box */}
                            <form
                                onSubmit={handleHeroSearch}
                                className="mt-8 max-w-md sm:mx-auto lg:mx-0"
                            >
                                <div className="relative flex items-center rounded-full border border-zinc-200 bg-white p-1.5 shadow-md transition-all focus-within:ring-2 focus-within:ring-[#ED2144] dark:border-white/15 dark:bg-[#141c13]/95">
                                    <Search className="ml-3.5 h-5 w-5 shrink-0 text-zinc-400 dark:text-[#a1ae9e]" />
                                    <input
                                        type="text"
                                        value={heroSearch}
                                        onChange={(e) =>
                                            setHeroSearch(e.target.value)
                                        }
                                        placeholder={hero.search_placeholder}
                                        className="w-full bg-transparent px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                                    />
                                    <button
                                        type="submit"
                                        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ED2144] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#d4193b]"
                                    >
                                        Cari
                                    </button>
                                </div>
                            </form>

                            {/* Category Quick Chips */}
                            {hero.show_category_chips &&
                                (categories?.length ?? 0) > 0 && (
                                    <div className="mt-4 flex flex-wrap items-center gap-1.5 sm:justify-center lg:justify-start">
                                        <span className="mr-1 text-xs font-medium text-zinc-400 dark:text-[#8e9b8b]">
                                            Populer:
                                        </span>
                                        {(categories ?? [])
                                            .slice(
                                                0,
                                                hero.max_category_chips || 4,
                                            )
                                            .map((cat) => (
                                                <Link
                                                    key={cat.id}
                                                    href={`/products?category=${cat.slug}`}
                                                    className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-200 dark:border dark:border-white/10 dark:bg-[#1e281d]/90 dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                                >
                                                    {cat.name}
                                                </Link>
                                            ))}
                                    </div>
                                )}

                            {/* Actions CTAs */}
                            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4 lg:justify-start">
                                {isExternalHref(hero.primary_cta.href) ? (
                                    <a
                                        href={hero.primary_cta.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group inline-flex w-full items-center justify-center rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.98] sm:w-auto dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                    >
                                        {hero.primary_cta.label}
                                        <ArrowRight className="ml-2 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                                    </a>
                                ) : (
                                    <Link
                                        href={hero.primary_cta.href}
                                        className="group inline-flex w-full items-center justify-center rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.98] sm:w-auto dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                    >
                                        {hero.primary_cta.label}
                                        <ArrowRight className="ml-2 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                                    </Link>
                                )}

                                {isExternalHref(hero.secondary_cta.href) ? (
                                    <a
                                        href={hero.secondary_cta.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap text-zinc-800 ring-1 ring-zinc-300 transition-all ring-inset hover:bg-zinc-100 active:scale-[0.98] sm:w-auto dark:bg-[#1e281d]/60 dark:text-[#dce6d4] dark:ring-white/15 dark:hover:bg-[#273425]"
                                    >
                                        {hero.secondary_cta.label}
                                    </a>
                                ) : (
                                    <Link
                                        href={hero.secondary_cta.href}
                                        className="inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap text-zinc-800 ring-1 ring-zinc-300 transition-all ring-inset hover:bg-zinc-100 active:scale-[0.98] sm:w-auto dark:bg-[#1e281d]/60 dark:text-[#dce6d4] dark:ring-white/15 dark:hover:bg-[#273425]"
                                    >
                                        {hero.secondary_cta.label}
                                    </Link>
                                )}
                            </div>
                        </div>

                        {/* Hero Right Column: Interactive or Image Digital Product Mockup Frame */}
                        {hero.mockup.enabled && (
                            <div className="relative mt-14 lg:col-span-6 lg:mt-0">
                                <div className="relative mx-auto w-full max-w-lg rounded-3xl border border-zinc-200/80 bg-gradient-to-tr from-[#ED2144]/10 via-zinc-900/5 to-[#F85A89]/10 p-2 shadow-xl backdrop-blur-xl sm:p-3 lg:max-w-none dark:border-white/10 dark:from-[#ED2144]/15 dark:via-[#1e281d]/70 dark:to-[#F85A89]/15">
                                    {/* Simulated Browser Window or Clean Image Card */}
                                    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-inner dark:border-white/10 dark:bg-[#141c13]">
                                        {showBrowserHeader && (
                                            <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 bg-zinc-100/80 px-3 py-2.5 text-xs sm:px-4 sm:py-3 dark:border-white/10 dark:bg-[#1e281d]">
                                                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                                                    <div className="h-2.5 w-2.5 rounded-full bg-red-400 sm:h-3 sm:w-3" />
                                                    <div className="h-2.5 w-2.5 rounded-full bg-amber-400 sm:h-3 sm:w-3" />
                                                    <div className="h-2.5 w-2.5 rounded-full bg-green-400 sm:h-3 sm:w-3" />
                                                </div>
                                                <span className="min-w-0 truncate rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:px-3 sm:text-[11px] dark:border-white/10 dark:bg-[#0d150b] dark:text-[#a1ae9e]">
                                                    {hero.mockup.browser_url}
                                                </span>
                                                <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold text-green-600 dark:text-emerald-300">
                                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500 dark:bg-emerald-400" />{' '}
                                                    {hero.mockup.live_label}
                                                </span>
                                            </div>
                                        )}

                                        {showFeaturedProductsMockup ? (
                                            <HeroFeaturedProductsCard
                                                config={
                                                    hero.mockup
                                                        .featured_products
                                                }
                                                items={featuredMockupItems}
                                            />
                                        ) : showImageMockup &&
                                        heroMockupMedia?.image_url ? (
                                            heroMockupMedia.href ? (
                                                heroMockupMedia.is_external ? (
                                                    <a
                                                        href={
                                                            heroMockupMedia.href
                                                        }
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label={
                                                            heroMockupMedia.alt
                                                        }
                                                        className="group block aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-[#0d150b]"
                                                    >
                                                        <img
                                                            src={
                                                                heroMockupMedia.image_url
                                                            }
                                                            alt={
                                                                heroMockupMedia.alt
                                                            }
                                                            fetchPriority="high"
                                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                                                        />
                                                    </a>
                                                ) : (
                                                    <Link
                                                        href={
                                                            heroMockupMedia.href
                                                        }
                                                        aria-label={
                                                            heroMockupMedia.alt
                                                        }
                                                        className="group block aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-[#0d150b]"
                                                    >
                                                        <img
                                                            src={
                                                                heroMockupMedia.image_url
                                                            }
                                                            alt={
                                                                heroMockupMedia.alt
                                                            }
                                                            fetchPriority="high"
                                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                                                        />
                                                    </Link>
                                                )
                                            ) : (
                                                <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-[#0d150b]">
                                                    <img
                                                        src={
                                                            heroMockupMedia.image_url
                                                        }
                                                        alt={
                                                            heroMockupMedia.alt
                                                        }
                                                        fetchPriority="high"
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            )
                                        ) : (
                                            /* Mockup Dashboard Content */
                                            <div className="space-y-4 bg-gradient-to-br from-zinc-50 to-white p-4 sm:space-y-5 sm:p-6 dark:from-[#141c13] dark:to-[#0d150b]">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <span className="block truncate text-[10px] font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                                            {
                                                                hero.mockup
                                                                    .eyebrow
                                                            }
                                                        </span>
                                                        <h4 className="truncate text-base font-bold text-zinc-900 sm:text-lg dark:text-[#f4f7f3]">
                                                            {hero.mockup.title}
                                                        </h4>
                                                    </div>
                                                    <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-700 sm:text-xs dark:border dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                        {
                                                            hero.mockup
                                                                .status_badge
                                                        }
                                                    </span>
                                                </div>

                                                {/* Mock Stat Cards */}
                                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
                                                    {hero.mockup.stat_cards.map(
                                                        (stat, idx) => (
                                                            <div
                                                                key={idx}
                                                                className="min-w-0 rounded-xl border border-zinc-200/80 bg-white p-3 shadow-xs dark:border-white/10 dark:bg-[#1e281d]"
                                                            >
                                                                <span className="block truncate text-[10px] text-zinc-400 dark:text-[#a1ae9e]">
                                                                    {stat.label}
                                                                </span>
                                                                <span
                                                                    className={`block truncate text-sm font-bold ${MOCKUP_STAT_TONES[stat.tone] || MOCKUP_STAT_TONES.neutral}`}
                                                                >
                                                                    {stat.value}
                                                                </span>
                                                            </div>
                                                        ),
                                                    )}
                                                </div>

                                                {/* Mock Access Overview */}
                                                <div className="space-y-1 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900 p-3 font-mono text-[11px] text-zinc-300 sm:text-xs dark:border-white/10 dark:bg-[#081007]">
                                                    <div className="mb-1 flex items-center justify-between border-b border-zinc-800 pb-1 text-[10px] text-zinc-500 dark:border-white/10 dark:text-[#8e9b8b]">
                                                        <span>
                                                            {
                                                                hero.mockup
                                                                    .terminal_title
                                                            }
                                                        </span>
                                                        <span>
                                                            {
                                                                hero.mockup
                                                                    .terminal_badge
                                                            }
                                                        </span>
                                                    </div>
                                                    {hero.mockup.terminal_lines.map(
                                                        (line, idx) => (
                                                            <p
                                                                key={idx}
                                                                className={
                                                                    idx === 0
                                                                        ? 'text-emerald-400'
                                                                        : idx ===
                                                                            hero
                                                                                .mockup
                                                                                .terminal_lines
                                                                                .length -
                                                                                1
                                                                          ? 'text-[#F85A89]'
                                                                          : 'text-zinc-400'
                                                                }
                                                            >
                                                                {line}
                                                            </p>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Floating Micro Trust Badges (inline below card on mobile to avoid overlapping content; floating on sm+) */}
                                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:mt-0 sm:block">
                                        <div className="pointer-events-none flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm sm:absolute sm:-bottom-5 sm:-left-5 sm:px-3.5 sm:py-2 sm:shadow-lg dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3]">
                                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#ED2144] sm:h-7 sm:w-7 dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                                <BottomBadgeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                            </div>
                                            <span className="whitespace-nowrap">
                                                {hero.mockup.badge_bottom.text}
                                            </span>
                                        </div>

                                        <div className="pointer-events-none flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm sm:absolute sm:-top-5 sm:-right-5 sm:px-3.5 sm:py-2 sm:shadow-lg dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3]">
                                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600 sm:h-7 sm:w-7 dark:border dark:border-emerald-500/30 dark:bg-emerald-950/70 dark:text-emerald-300">
                                                <TopBadgeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                            </div>
                                            <span className="whitespace-nowrap">
                                                {hero.mockup.badge_top.text}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Value Metrics / Trust Bar */}
            {trust_bar.enabled && trust_bar.items.length > 0 && (
                <section className="border-b border-zinc-200/80 bg-white py-12 dark:border-white/10 dark:bg-[#141c13]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
                            {trust_bar.items.map((item, idx) => {
                                const Icon = getRegisteredIcon(item.icon);
                                const themeClass =
                                    TRUST_BAR_THEMES[item.color_theme] ||
                                    TRUST_BAR_THEMES.rose;
                                return (
                                    <div key={idx} className="space-y-1">
                                        <div
                                            className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl ${themeClass}`}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <h4 className="text-base font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                            {item.title}
                                        </h4>
                                        <p className="text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                            {item.description}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {/* Bento Grid Features */}
            {bento.enabled && (
                <section className="border-b border-zinc-200 bg-zinc-50 py-20 dark:border-white/10 dark:bg-gradient-to-b dark:from-[#081007] dark:to-[#0d150b]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-14 max-w-2xl">
                            <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                {bento.eyebrow}
                            </span>
                            <h2 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-[#f4f7f3]">
                                {bento.title}
                            </h2>
                            <p className="mt-3 text-base text-zinc-600 dark:text-[#a1ae9e]">
                                {bento.subtitle}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {bento.cards.map((card, idx) => {
                                const CardIcon = getRegisteredIcon(card.icon);
                                const spanClass =
                                    BENTO_COL_SPANS[card.col_span] ||
                                    'col-span-1';
                                return (
                                    <div
                                        key={idx}
                                        className={`${spanClass} rounded-3xl border border-zinc-200/80 bg-white p-8 shadow-xs dark:border-white/10 dark:bg-[#141c13]`}
                                    >
                                        <CardIcon className="mb-5 h-8 w-8 text-[#ED2144] dark:text-[#F85A89]" />
                                        <h3 className="text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                            {card.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                            {card.description}
                                        </p>
                                    </div>
                                );
                            })}

                            {bento.cta_banner.enabled && (
                                <div className="relative col-span-1 overflow-hidden rounded-3xl bg-gradient-to-r from-[#ED2144] to-[#F85A89] shadow-lg md:col-span-3">
                                    <div className="relative z-10 flex flex-col items-center justify-between p-8 text-white md:flex-row md:p-12">
                                        <div className="max-w-xl">
                                            <BentoBannerIcon className="mb-4 h-8 w-8 text-white/80" />
                                            <h3 className="text-2xl font-bold">
                                                {bento.cta_banner.title}
                                            </h3>
                                            <p className="mt-2 text-sm leading-relaxed text-white/90">
                                                {bento.cta_banner.description}
                                            </p>
                                        </div>
                                        <div className="mt-6 md:mt-0">
                                            {isExternalHref(
                                                bento.cta_banner.button_href,
                                            ) ? (
                                                <a
                                                    href={
                                                        bento.cta_banner
                                                            .button_href
                                                    }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#ED2144] shadow-sm transition-colors hover:bg-zinc-50"
                                                >
                                                    {
                                                        bento.cta_banner
                                                            .button_label
                                                    }
                                                </a>
                                            ) : (
                                                <Link
                                                    href={
                                                        bento.cta_banner
                                                            .button_href
                                                    }
                                                    className="inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#ED2144] shadow-sm transition-colors hover:bg-zinc-50"
                                                >
                                                    {
                                                        bento.cta_banner
                                                            .button_label
                                                    }
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* Featured Products */}
            <section className="border-b border-zinc-200 bg-white py-20 dark:border-white/10 dark:bg-[#141c13]">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
                        <div>
                            <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                {featured_section.eyebrow}
                            </span>
                            <h2 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-[#f4f7f3]">
                                {featured_section.title}
                            </h2>
                            <p className="mt-1 text-base text-zinc-600 dark:text-[#a1ae9e]">
                                {featured_section.subtitle}
                            </p>
                        </div>
                        <Link
                            href="/products"
                            className="group inline-flex items-center text-sm font-semibold text-[#ED2144] transition-opacity hover:opacity-80 dark:text-[#F85A89]"
                        >
                            {featured_section.view_all_label}{' '}
                            <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                    </div>

                    {featuredProducts && featuredProducts.length > 0 ? (
                        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {featuredProducts.map((product) => {
                                const lowestPrice =
                                    product.variations?.length > 0
                                        ? Math.min(
                                              ...product.variations.map(
                                                  (v) => v.price,
                                              ),
                                          )
                                        : 0;

                                return (
                                    <Link
                                        key={product.id}
                                        href={`/products/${product.slug}`}
                                        className="group flex flex-col rounded-3xl border border-zinc-200/80 bg-zinc-50 p-4 transition-all duration-300 hover:border-zinc-300 hover:shadow-md dark:border-white/10 dark:bg-[#1e281d] dark:hover:border-[#F85A89]/40"
                                    >
                                        <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl border border-zinc-200/40 bg-zinc-200 dark:border-white/10 dark:bg-[#141c13]">
                                            {product.cover_image ? (
                                                <img
                                                    src={`/storage/${product.cover_image}`}
                                                    alt={product.title}
                                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-400">
                                                    Tidak ada gambar
                                                </div>
                                            )}

                                            {/* Wishlist Button */}
                                            <div className="absolute top-3 right-3 z-10">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        void toggleWishlist(
                                                            product.id,
                                                            product.title,
                                                        );
                                                    }}
                                                    className={`cursor-pointer rounded-full p-2 shadow-xs backdrop-blur-md transition-all hover:scale-110 active:scale-95 ${
                                                        isWishlisted(product.id)
                                                            ? 'bg-rose-50/90 text-rose-500 ring-1 ring-rose-200 dark:bg-rose-950/90 dark:ring-rose-800'
                                                            : 'bg-white/80 text-zinc-400 hover:text-rose-500 dark:bg-[#0d150b]/85'
                                                    }`}
                                                    title={
                                                        isWishlisted(product.id)
                                                            ? 'Hapus dari Wishlist'
                                                            : 'Simpan ke Wishlist'
                                                    }
                                                    aria-label="Wishlist"
                                                >
                                                    <Heart
                                                        className={`h-3.5 w-3.5 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-1 flex-col px-1">
                                            {product.reviews_count &&
                                            product.reviews_count > 0 ? (
                                                <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                                    <span>
                                                        {Number(
                                                            product.reviews_avg_rating ||
                                                                0,
                                                        ).toFixed(1)}
                                                    </span>
                                                    <span className="font-normal text-zinc-400 dark:text-[#8e9b8b]">
                                                        ({product.reviews_count}
                                                        )
                                                    </span>
                                                </div>
                                            ) : null}
                                            <span className="mb-1.5 text-[11px] font-semibold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                                {product.category?.name ||
                                                    'Aset Digital'}
                                            </span>
                                            <h3 className="mb-2 line-clamp-2 text-base leading-snug font-bold text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-[#f4f7f3] dark:group-hover:text-[#F85A89]">
                                                {product.title}
                                            </h3>
                                            <div className="mt-auto flex items-center justify-between border-t border-zinc-200/60 pt-3 dark:border-white/10">
                                                <div>
                                                    <span className="block text-[10px] text-zinc-400 dark:text-[#8e9b8b]">
                                                        Mulai dari
                                                    </span>
                                                    <span className="text-sm font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                                        Rp{' '}
                                                        {new Intl.NumberFormat(
                                                            'id-ID',
                                                        ).format(lowestPrice)}
                                                    </span>
                                                </div>
                                                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white transition-colors group-hover:bg-[#ED2144] group-hover:text-white dark:bg-[#273425] dark:text-[#dce6d4]">
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-3xl border border-dashed border-zinc-300 bg-zinc-50 py-20 text-center dark:border-white/15 dark:bg-[#0d150b]">
                            <p className="text-zinc-500 dark:text-[#a1ae9e]">
                                Belum ada produk yang tersedia saat ini.
                            </p>
                        </div>
                    )}
                </div>
            </section>

            {/* Digital Product FAQ Section */}
            {faq.enabled && faq.items.length > 0 && (
                <section className="border-b border-zinc-200 bg-zinc-50 py-20 dark:border-white/10 dark:bg-[#081007]">
                    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto mb-12 max-w-2xl text-center">
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-200/60 bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] dark:border-[#F85A89]/25 dark:bg-[#273425] dark:text-[#F85A89]">
                                <HelpCircle className="h-3.5 w-3.5" />
                                <span>{faq.badge_text}</span>
                            </div>
                            <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-[#f4f7f3]">
                                {faq.title}
                            </h2>
                            <p className="mt-2 text-sm text-zinc-600 dark:text-[#a1ae9e]">
                                {faq.subtitle}
                            </p>
                        </div>

                        <div className="space-y-3">
                            {faq.items.map((item, idx) => {
                                const isOpen = openFaq === idx;
                                return (
                                    <div
                                        key={idx}
                                        className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-white/10 dark:bg-[#141c13]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setOpenFaq(isOpen ? null : idx)
                                            }
                                            className="flex w-full items-center justify-between p-5 text-left text-sm font-semibold text-zinc-900 transition-colors hover:text-[#ED2144] sm:text-base dark:text-[#f4f7f3] dark:hover:text-[#F85A89]"
                                        >
                                            <span>{item.question}</span>
                                            <ChevronDown
                                                className={`ml-4 h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#ED2144] dark:text-[#F85A89]' : ''}`}
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className="border-t border-zinc-100 px-5 pt-3 pb-5 text-xs leading-relaxed text-zinc-600 sm:text-sm dark:border-white/10 dark:text-[#a1ae9e]">
                                                {item.answer}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}
        </GuestLayout>
    );
}
