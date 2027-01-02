import { useState, FormEvent } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import {
    ArrowRight,
    CheckCircle2,
    ChevronDown,
    ExternalLink,
    Gift,
    Heart,
    HelpCircle,
    Layers,
    Search,
    ShieldCheck,
    ShoppingBag,
    Star,
    UserCheck,
} from 'lucide-react';
import { useWishlist } from '@/hooks/use-wishlist';
import { getRegisteredIcon } from '@/lib/icon-registry';
import { formatDateLong } from '@/lib/date';
import { pushDataLayerEvent } from '@/lib/analytics';
import { trackMetaEvent } from '@/lib/meta-pixel';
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
    compare_at_price?: number | null;
};

type Product = {
    id: number;
    title: string;
    slug: string;
    description: string;
    cover_image: string | null;
    demo_url?: string | null;
    category: {
        id?: number;
        name: string;
        slug?: string;
    };
    variations: ProductVariation[];
    reviews_avg_rating?: number | null;
    reviews_count?: number;
};

type Category = {
    id: number;
    name: string;
    slug: string;
    icon?: string | null;
    plain_description?: string;
    products_count?: number;
};

type BundleProduct = {
    id: number;
    title: string;
    slug: string;
    cover_image: string | null;
    category?: { name: string } | null;
    variations?: Array<{ id: number; name: string; price: number }>;
};

type HomeBundle = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    discount_percentage: number;
    regular_price: number;
    discounted_price: number;
    savings_amount: number;
    products: BundleProduct[];
};

type HomeReview = {
    id: number;
    customer_name: string;
    rating: number;
    comment: string;
    is_verified_buyer: boolean;
    created_at: string;
    product?: {
        id: number;
        title: string;
        slug: string;
    } | null;
};

type HomeArticle = {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    cover_image: string | null;
    published_at: string | null;
    category?: {
        id: number;
        name: string;
        slug: string;
    } | null;
};

type HeroTag = {
    id: number;
    name: string;
    slug: string;
    products_count?: number;
};

type Props = {
    featuredProducts: Product[];
    featuredProductsByCategory?: Record<string, Product[]>;
    freeProducts?: Product[];
    categories?: Category[];
    heroTags?: HeroTag[];
    homeBundles?: HomeBundle[];
    hasAvailableBundles?: boolean;
    homeReviews?: HomeReview[];
    homeArticles?: HomeArticle[];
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
            'Produk Digital Siap Pakai: Worksheet PDF, Template Google Sheet, Canva & Web App | Miguna',
        meta_description:
            'Temukan worksheet PDF anak siap cetak, template Google Sheet UMKM, template desain Canva, dan aplikasi web siap pakai dari Miguna.',
        page_title: 'Worksheet PDF, Template Google Sheet, Canva & Web App',
    },
    hero: {
        badge_text: 'Bayar Sekali · Langsung Pakai',
        title_prefix: 'Produk digital siap pakai untuk',
        title_highlight: 'keluarga, UMKM, dan kreator.',
        typing_enabled: true,
        typing_phrases_by_mode: {
            interactive: [
                'keluarga, UMKM, dan kreator.',
                'belajar anak lebih terarah.',
                'pencatatan usaha lebih rapi.',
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
            'Worksheet PDF siap cetak, template Google Sheet untuk usaha, template Canva, hingga aplikasi web. Bayar sekali tanpa langganan bulanan, link langsung terbuka setelah lunas.',
        search_bar_visibility: 'mobile_only',
        search_placeholder: 'Cari worksheet, Google Sheet, Canva, web app...',
        show_category_chips: true,
        chip_source: 'categories',
        max_category_chips: 4,
        primary_cta: { label: 'Lihat Katalog', href: '/products' },
        secondary_cta: { label: 'Lihat Bundle', href: '/bundles' },
        mockup: {
            enabled: true,
            mode: 'interactive',
            browser_url: 'miguna.id/katalog',
            live_label: 'Aktif',
            eyebrow: 'Produk Digital',
            title: 'Worksheet, Sheet & Web App',
            status_badge: 'Langsung Pakai',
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
                    label: 'Desain & Aplikasi',
                    value: 'Canva & Web App',
                    tone: 'emerald',
                },
            ],
            terminal_title: 'Alur Akses Produk',
            terminal_badge: 'OTOMATIS',
            terminal_lines: [
                '> Pilih produk & selesaikan bayar lewat DOKU',
                '> Link Google Drive, Sheet, atau Canva terbuka',
                '✓ Riwayat & invoice tersimpan rapi di Dashboard',
            ],
            badge_top: { icon: 'shield', text: 'Diperiksa Sebelum Rilis' },
            badge_bottom: { icon: 'zap', text: 'Akses Langsung Terbuka' },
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
                demo_label: 'Lihat Demo',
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
                title: 'Akses Langsung',
                description: 'Link produk terbuka begitu pembayaran lunas',
            },
            {
                icon: 'shield',
                color_theme: 'emerald',
                title: 'File Siap Pakai',
                description: 'Setiap produk diperiksa manual sebelum tayang',
            },
            {
                icon: 'refresh-cw',
                color_theme: 'purple',
                title: 'Gratis Pembaruan',
                description: 'Dapat versi terbaru bila ada perbaikan file',
            },
            {
                icon: 'code-2',
                color_theme: 'amber',
                title: 'Mudah Disalin & Diedit',
                description:
                    'Bisa disesuaikan untuk keperluan pribadi atau usaha',
            },
        ],
    },
    categories_section: {
        enabled: true,
        eyebrow: 'Kategori',
        title: 'Pilih Sesuai Kebutuhan Anda',
        subtitle:
            'Temukan produk digital yang pas untuk aktivitas belajar anak, pencatatan usaha, maupun pekerjaan harian.',
        view_all_label: 'Lihat Semua Katalog',
        limit: 6,
        sort_by: 'products_count_desc',
        show_description: true,
        show_product_count: true,
    },
    bento: {
        enabled: true,
        layout_mode: 'steps',
        eyebrow: 'Cara Membeli',
        title: 'Beli sekali, langsung pakai dalam 3 langkah.',
        subtitle:
            'Bisa langsung beli tanpa daftar akun dan tanpa kirim bukti transfer. Pembayaran diproses lewat DOKU dan link produk langsung terbuka.',
        show_payment_methods: true,
        payment_methods_label:
            'QRIS, Virtual Account Bank, e-Wallet, Alfamart & Indomaret',
        member_benefit_note:
            'Daftar akun gratis dengan email yang sama kapan saja agar riwayat pesanan, invoice PDF, dan pembaruan file tersimpan rapi di Dashboard.',
        cards: [
            {
                icon: 'compass',
                title: 'Pilih Produk & Varian',
                description:
                    'Tentukan worksheet PDF, template Google Sheet, Canva, atau aplikasi web yang dibutuhkan. Anda bisa beli Tanpa Akun atau masuk akun.',
                col_span: 1,
            },
            {
                icon: 'shield',
                title: 'Bayar Lewat DOKU',
                description:
                    'Selesaikan pembayaran lewat QRIS, Virtual Account bank, e-Wallet, atau gerai retail. Status pesanan terkonfirmasi tanpa perlu kirim bukti transfer.',
                col_span: 1,
            },
            {
                icon: 'download',
                title: 'Buka Akses & Unduh',
                description:
                    'Link Google Drive, salinan Google Sheet, Canva, atau aplikasi web langsung terbuka di halaman status pesanan, email, WhatsApp, dan Dashboard Member.',
                col_span: 1,
            },
        ],
        cta_banner: {
            enabled: true,
            icon: 'layers',
            title: 'Butuh lebih dari satu produk? Ambil bundle lebih hemat.',
            description:
                'Gabungkan beberapa produk pilihan dalam satu transaksi dengan potongan harga langsung, tanpa biaya langganan.',
            button_label: 'Lihat Bundle',
            button_href: '/bundles',
        },
    },
    featured_section: {
        enabled: true,
        eyebrow: '',
        title: 'Produk Pilihan',
        subtitle:
            'Koleksi produk digital pilihan yang langsung bisa dipakai setelah pembelian.',
        view_all_label: 'Lihat Semua Katalog',
        selection_mode: 'featured_first',
        limit: 6,
        show_category_tabs: true,
        show_free_tab: true,
        max_category_tabs: 5,
        show_compare_price: true,
        show_free_badge: true,
        show_demo_badge: true,
    },
    bundles_section: {
        enabled: true,
        eyebrow: 'Bundle Hemat',
        title: 'Bundle Pilihan',
        subtitle:
            'Dapatkan beberapa produk digital sekaligus dengan potongan harga langsung dalam satu transaksi.',
        view_all_label: 'Lihat Semua Bundle',
        limit: 3,
    },
    reviews_section: {
        enabled: true,
        eyebrow: '',
        title: 'Kata Pembeli',
        subtitle:
            'Ulasan asli dari pembeli yang sudah menggunakan produk digital Miguna.',
        limit: 3,
        min_rating: 4,
        verified_only: true,
    },
    articles_section: {
        enabled: true,
        eyebrow: 'Panduan',
        title: 'Panduan & Tips Terbaru',
        subtitle:
            'Panduan praktis seputar penggunaan worksheet PDF, template Google Sheet, Canva, dan aplikasi web.',
        view_all_label: 'Lihat Semua Artikel',
        limit: 3,
    },
    faq: {
        enabled: true,
        badge_text: '',
        title: 'Pertanyaan Umum',
        subtitle:
            'Jawaban singkat seputar cara beli, pembayaran, dan akses file.',
        items: [],
    },
};

function isExternalHref(href: string): boolean {
    return /^https?:\/\//i.test(href);
}

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(amount || 0)}`;
}

export default function Welcome({
    featuredProducts,
    featuredProductsByCategory = {},
    freeProducts = [],
    categories = [],
    heroTags = [],
    homeBundles = [],
    hasAvailableBundles,
    homeReviews = [],
    homeArticles = [],
    homeContent,
    heroMockupMedia,
}: Props) {
    const page = usePage<any>();
    const referral = page.props?.site_settings?.referral;
    const isAuthenticated = Boolean(page.props?.auth?.user);
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [heroSearch, setHeroSearch] = useState('');
    const [activeCategoryTab, setActiveCategoryTab] = useState<string>('all');
    const [addingBundleId, setAddingBundleId] = useState<number | null>(null);
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const content = homeContent ?? FALLBACK_HOME_CONTENT;
    const seo = content.seo ?? FALLBACK_HOME_CONTENT.seo;
    const hero = {
        ...FALLBACK_HOME_CONTENT.hero,
        ...content.hero,
    };
    const trust_bar = content.trust_bar ?? FALLBACK_HOME_CONTENT.trust_bar;
    const categories_section =
        content.categories_section ?? FALLBACK_HOME_CONTENT.categories_section;
    const bento = {
        ...FALLBACK_HOME_CONTENT.bento,
        ...content.bento,
        cta_banner: {
            ...FALLBACK_HOME_CONTENT.bento.cta_banner,
            ...content.bento?.cta_banner,
        },
    };
    const isBentoStepsMode = (bento.layout_mode || 'steps') === 'steps';
    const bentoPaymentMethods = (bento.payment_methods_label || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    const bentoStepsGridClass =
        bento.cards.length === 1
            ? 'md:grid-cols-1'
            : bento.cards.length === 2
              ? 'md:grid-cols-2'
              : bento.cards.length === 4
                ? 'md:grid-cols-2 lg:grid-cols-4'
                : 'md:grid-cols-3';
    const featured_section = {
        ...FALLBACK_HOME_CONTENT.featured_section,
        ...content.featured_section,
    };
    const bundles_section =
        content.bundles_section ?? FALLBACK_HOME_CONTENT.bundles_section;
    const reviews_section =
        content.reviews_section ?? FALLBACK_HOME_CONTENT.reviews_section;
    const articles_section =
        content.articles_section ?? FALLBACK_HOME_CONTENT.articles_section;
    const faq = content.faq ?? FALLBACK_HOME_CONTENT.faq;

    const bundlesAvailable =
        typeof hasAvailableBundles === 'boolean'
            ? hasAvailableBundles
            : homeBundles.length > 0;

    const heroSearchVisibility = hero.search_bar_visibility || 'mobile_only';
    const useTagChips =
        (hero.chip_source || 'categories') === 'tags' && heroTags.length > 0;

    const shouldFallbackHeroSecondary =
        !bundlesAvailable && hero.secondary_cta.href.trim() === '/bundles';
    const effectiveHeroSecondaryCta = shouldFallbackHeroSecondary
        ? { label: 'Cara Membeli', href: '#cara-membeli' }
        : hero.secondary_cta;

    const shouldFallbackBentoCta =
        !bundlesAvailable && bento.cta_banner.button_href.trim() === '/bundles';
    const bentoCtaUsesBundleCopy = /bundle|paket/i.test(bento.cta_banner.title);
    const effectiveBentoCta = shouldFallbackBentoCta
        ? {
              title: bentoCtaUsesBundleCopy
                  ? 'Siap pilih produk digital yang Anda butuhkan?'
                  : bento.cta_banner.title,
              description: bentoCtaUsesBundleCopy
                  ? 'Jelajahi koleksi worksheet PDF, template Google Sheet, Canva, dan aplikasi web siap pakai tanpa biaya langganan.'
                  : bento.cta_banner.description,
              button_label: 'Lihat Katalog Produk',
              button_href: '/products',
          }
        : bento.cta_banner;

    const displayedCategories = categories.slice(
        0,
        categories_section.limit || 6,
    );

    const categoryTabs = featured_section.show_category_tabs
        ? categories
              .filter(
                  (cat) =>
                      (featuredProductsByCategory[cat.slug]?.length ?? 0) > 0,
              )
              .slice(0, featured_section.max_category_tabs || 5)
        : [];

    const showFreeProductsTab =
        (featured_section.show_free_tab ?? true) && freeProducts.length > 0;

    const activeProducts =
        activeCategoryTab === 'all'
            ? featuredProducts
            : activeCategoryTab === 'free'
              ? freeProducts
              : (featuredProductsByCategory[activeCategoryTab] ??
                featuredProducts);

    const handleAddBundle = (bundle: HomeBundle) => {
        setAddingBundleId(bundle.id);
        router.post(
            '/cart/bundle',
            { bundle_id: bundle.id },
            {
                preserveScroll: true,
                onSuccess: () => {
                    const bundlePrice = Number(bundle.discounted_price || 0);
                    pushDataLayerEvent({
                        event: 'add_to_cart',
                        ecommerce: {
                            currency: 'IDR',
                            value: bundlePrice,
                            items: bundle.products.map((p) => ({
                                item_id: p.slug,
                                item_name: p.title,
                                price: Number(p.variations?.[0]?.price || 0),
                                quantity: 1,
                            })),
                        },
                    });
                    trackMetaEvent('AddToCart', {
                        content_ids: bundle.products.map((p) => p.slug),
                        content_name: bundle.name,
                        content_type: 'product',
                        value: bundlePrice,
                        currency: 'IDR',
                    });
                },
                onFinish: () => setAddingBundleId(null),
            },
        );
    };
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
    const activeTypingPhrases = hero.typing_phrases_by_mode?.[
        effectiveMockupMode
    ] ?? [hero.title_highlight];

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
            <Head title={seo.page_title}>
                {seo.meta_description && (
                    <meta
                        head-key="description"
                        name="description"
                        content={seo.meta_description}
                    />
                )}
            </Head>

            {/* Hero Section */}
            <section className="relative overflow-hidden border-b border-zinc-200/60 bg-gradient-to-b from-rose-50/50 via-zinc-50 to-white pt-12 pb-16 sm:pt-16 sm:pb-24 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#081007] dark:via-[#162015] dark:to-[#313A2E]">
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
                            {heroSearchVisibility !== 'hidden' && (
                                <form
                                    onSubmit={handleHeroSearch}
                                    className={`mt-7 max-w-md sm:mx-auto lg:mx-0 ${heroSearchVisibility === 'mobile_only' ? 'lg:hidden' : ''}`}
                                >
                                    <div className="relative flex items-center rounded-full border border-zinc-200 bg-white p-1.5 shadow-md transition-all focus-within:ring-2 focus-within:ring-[#ED2144] dark:border-white/15 dark:bg-[#141c13]/95">
                                        <Search className="ml-3.5 h-5 w-5 shrink-0 text-zinc-400 dark:text-[#a1ae9e]" />
                                        <input
                                            type="text"
                                            value={heroSearch}
                                            onChange={(e) =>
                                                setHeroSearch(e.target.value)
                                            }
                                            placeholder={
                                                hero.search_placeholder
                                            }
                                            aria-label={
                                                hero.search_placeholder ||
                                                'Cari produk digital'
                                            }
                                            className="w-full bg-transparent px-3 py-2 text-base text-zinc-900 placeholder-zinc-400 focus:outline-none sm:text-sm dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                                        />
                                        <button
                                            type="submit"
                                            className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ED2144] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#d4193b]"
                                        >
                                            Cari
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* Category or Tag Quick Chips */}
                            {hero.show_category_chips &&
                                (useTagChips ||
                                    (categories?.length ?? 0) > 0) && (
                                    <div
                                        className={`flex flex-wrap items-center gap-1.5 sm:justify-center lg:justify-start ${heroSearchVisibility === 'hidden' ? 'mt-6' : heroSearchVisibility === 'mobile_only' ? 'mt-4 lg:mt-6' : 'mt-4'}`}
                                    >
                                        <span className="mr-1 text-xs font-medium text-zinc-400 dark:text-[#8e9b8b]">
                                            {useTagChips
                                                ? 'Topik:'
                                                : categories_section.sort_by ===
                                                    'latest'
                                                  ? 'Terbaru:'
                                                  : categories_section.sort_by ===
                                                      'name_asc'
                                                    ? 'Kategori:'
                                                    : 'Populer:'}
                                        </span>
                                        {useTagChips
                                            ? heroTags
                                                  .slice(
                                                      0,
                                                      hero.max_category_chips ||
                                                          4,
                                                  )
                                                  .map((tag) => (
                                                      <Link
                                                          key={tag.id}
                                                          href={`/products?tag=${tag.slug}`}
                                                          className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-200 dark:border dark:border-white/10 dark:bg-[#1e281d]/90 dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                                      >
                                                          {tag.name}
                                                      </Link>
                                                  ))
                                            : (categories ?? [])
                                                  .slice(
                                                      0,
                                                      hero.max_category_chips ||
                                                          4,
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
                            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4 lg:justify-start">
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

                                {isExternalHref(
                                    effectiveHeroSecondaryCta.href,
                                ) ? (
                                    <a
                                        href={effectiveHeroSecondaryCta.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap text-zinc-800 ring-1 ring-zinc-300 transition-all ring-inset hover:bg-zinc-100 active:scale-[0.98] sm:w-auto dark:bg-[#1e281d]/60 dark:text-[#dce6d4] dark:ring-white/15 dark:hover:bg-[#273425]"
                                    >
                                        {effectiveHeroSecondaryCta.label}
                                    </a>
                                ) : effectiveHeroSecondaryCta.href.startsWith(
                                      '#',
                                  ) ? (
                                    <a
                                        href={effectiveHeroSecondaryCta.href}
                                        className="inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap text-zinc-800 ring-1 ring-zinc-300 transition-all ring-inset hover:bg-zinc-100 active:scale-[0.98] sm:w-auto dark:bg-[#1e281d]/60 dark:text-[#dce6d4] dark:ring-white/15 dark:hover:bg-[#273425]"
                                    >
                                        {effectiveHeroSecondaryCta.label}
                                    </a>
                                ) : (
                                    <Link
                                        href={effectiveHeroSecondaryCta.href}
                                        className="inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap text-zinc-800 ring-1 ring-zinc-300 transition-all ring-inset hover:bg-zinc-100 active:scale-[0.98] sm:w-auto dark:bg-[#1e281d]/60 dark:text-[#dce6d4] dark:ring-white/15 dark:hover:bg-[#273425]"
                                    >
                                        {effectiveHeroSecondaryCta.label}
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

                                    {/* Floating Micro Trust Badges (inline below card on mobile/tablet to avoid overlapping content; floating on xl+) */}
                                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 xl:mt-0 xl:block">
                                        <div className="pointer-events-none flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm xl:absolute xl:-bottom-6 xl:-left-5 xl:px-3.5 xl:py-2 xl:shadow-lg dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3]">
                                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#ED2144] sm:h-7 sm:w-7 dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                                <BottomBadgeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                            </div>
                                            <span className="whitespace-nowrap">
                                                {hero.mockup.badge_bottom.text}
                                            </span>
                                        </div>

                                        <div className="pointer-events-none flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm xl:absolute xl:-top-6 xl:-right-5 xl:px-3.5 xl:py-2 xl:shadow-lg dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3]">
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

            {/* Browse by Category Section */}
            {categories_section.enabled && displayedCategories.length > 0 && (
                <section className="border-b border-zinc-200/80 bg-zinc-50 py-14 sm:py-16 lg:py-20 dark:border-white/10 dark:bg-[#081007]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end">
                            <div className="max-w-2xl">
                                {categories_section.eyebrow?.trim() && (
                                    <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                        {categories_section.eyebrow}
                                    </span>
                                )}
                                <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-[#f4f7f3]">
                                    {categories_section.title}
                                </h2>
                                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                    {categories_section.subtitle}
                                </p>
                            </div>
                            <Link
                                href="/products"
                                className="group inline-flex shrink-0 items-center text-sm font-semibold text-[#ED2144] transition-opacity hover:opacity-80 dark:text-[#F85A89]"
                            >
                                {categories_section.view_all_label}{' '}
                                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:gap-6">
                            {displayedCategories.map((cat) => {
                                const CatIcon = getRegisteredIcon(
                                    cat.icon || 'folder-open',
                                );
                                return (
                                    <Link
                                        key={cat.id}
                                        href={`/products?category=${cat.slug}`}
                                        className="group flex flex-col rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs transition-all duration-300 hover:border-[#ED2144]/35 hover:shadow-md sm:rounded-3xl sm:p-6 dark:border-white/10 dark:bg-[#141c13] dark:hover:border-[#F85A89]/40"
                                    >
                                        <div className="mb-3 flex items-start justify-between gap-2 sm:mb-4">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#ED2144] transition-colors group-hover:bg-[#ED2144] group-hover:text-white sm:h-11 sm:w-11 sm:rounded-2xl dark:bg-[#ED2144]/15 dark:text-[#F85A89] dark:group-hover:bg-[#ED2144] dark:group-hover:text-white">
                                                <CatIcon className="h-5 w-5" />
                                            </div>
                                            {categories_section.show_product_count &&
                                                typeof cat.products_count ===
                                                    'number' && (
                                                    <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-zinc-600 dark:bg-[#1e281d] dark:text-[#b2beb0]">
                                                        {cat.products_count}{' '}
                                                        produk
                                                    </span>
                                                )}
                                        </div>

                                        <h3 className="line-clamp-2 text-sm font-bold text-zinc-900 transition-colors group-hover:text-[#ED2144] sm:text-base dark:text-[#f4f7f3] dark:group-hover:text-[#F85A89]">
                                            {cat.name}
                                        </h3>

                                        {categories_section.show_description &&
                                            cat.plain_description && (
                                                <p className="mt-1.5 hidden text-xs leading-relaxed text-zinc-500 sm:line-clamp-2 dark:text-[#a1ae9e]">
                                                    {cat.plain_description}
                                                </p>
                                            )}

                                        <div className="mt-auto flex items-center pt-3 text-xs font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                            <span>Lihat produk</span>
                                            <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {/* Featured Products */}
            {featured_section.enabled !== false && (
                <section className="border-b border-zinc-200 bg-white py-16 sm:py-20 dark:border-white/10 dark:bg-[#141c13]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end">
                            <div>
                                {featured_section.eyebrow?.trim() && (
                                    <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                        {featured_section.eyebrow}
                                    </span>
                                )}
                                <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-[#f4f7f3]">
                                    {featured_section.title}
                                </h2>
                                <p className="mt-1.5 text-sm text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                    {featured_section.subtitle}
                                </p>
                            </div>
                            <Link
                                href={
                                    activeCategoryTab === 'free'
                                        ? '/products?max_price=0'
                                        : activeCategoryTab !== 'all'
                                          ? `/products?category=${activeCategoryTab}`
                                          : '/products'
                                }
                                className="group inline-flex shrink-0 items-center text-sm font-semibold text-[#ED2144] transition-opacity hover:opacity-80 dark:text-[#F85A89]"
                            >
                                {activeCategoryTab === 'free'
                                    ? 'Lihat Semua Produk Gratis'
                                    : featured_section.view_all_label}{' '}
                                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Link>
                        </div>

                        {/* Category & Free Products Filter Tabs (horizontal scroll on mobile, wrapped on sm+) */}
                        {(categoryTabs.length > 0 || showFreeProductsTab) && (
                            <div
                                role="tablist"
                                aria-label="Filter kategori produk beranda"
                                className="no-scrollbar -mx-4 mb-8 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeCategoryTab === 'all'}
                                    onClick={() => setActiveCategoryTab('all')}
                                    className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                        activeCategoryTab === 'all'
                                            ? 'bg-[#ED2144] text-white shadow-xs'
                                            : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]'
                                    }`}
                                >
                                    Semua
                                </button>
                                {showFreeProductsTab && (
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={
                                            activeCategoryTab === 'free'
                                        }
                                        onClick={() =>
                                            setActiveCategoryTab('free')
                                        }
                                        className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                            activeCategoryTab === 'free'
                                                ? 'bg-emerald-600 text-white shadow-xs'
                                                : 'border border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100/70 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                                        }`}
                                    >
                                        Gratis
                                    </button>
                                )}
                                {categoryTabs.map((cat) => {
                                    const isActive =
                                        activeCategoryTab === cat.slug;
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            role="tab"
                                            aria-selected={isActive}
                                            onClick={() =>
                                                setActiveCategoryTab(cat.slug)
                                            }
                                            className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                                isActive
                                                    ? 'bg-[#ED2144] text-white shadow-xs'
                                                    : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]'
                                            }`}
                                        >
                                            {cat.name}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {activeProducts && activeProducts.length > 0 ? (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8">
                                {activeProducts.map((product) => {
                                    const hasVariations =
                                        (product.variations?.length ?? 0) > 0;
                                    const lowestPrice = hasVariations
                                        ? Math.min(
                                              ...product.variations.map(
                                                  (v) => v.price,
                                              ),
                                          )
                                        : 0;
                                    const lowestVariation =
                                        product.variations?.find(
                                            (v) =>
                                                Number(v.price) === lowestPrice,
                                        );
                                    const lowestComparePrice =
                                        featured_section.show_compare_price &&
                                        lowestVariation?.compare_at_price &&
                                        Number(
                                            lowestVariation.compare_at_price,
                                        ) > lowestPrice
                                            ? Number(
                                                  lowestVariation.compare_at_price,
                                              )
                                            : null;
                                    const isFree =
                                        hasVariations && lowestPrice <= 0;
                                    const showFreeBadge =
                                        isFree &&
                                        featured_section.show_free_badge;
                                    const hasDemo =
                                        featured_section.show_demo_badge &&
                                        Boolean(product.demo_url) &&
                                        isExternalHref(product.demo_url || '');

                                    return (
                                        <div
                                            key={product.id}
                                            className="group relative flex flex-col rounded-3xl border border-zinc-200/80 bg-zinc-50 p-4 transition-all duration-300 hover:border-zinc-300 hover:shadow-md dark:border-white/10 dark:bg-[#1e281d] dark:hover:border-[#F85A89]/40"
                                        >
                                            {/* Wishlist Button (sibling, not nested inside Link) */}
                                            <div className="absolute top-7 right-7 z-20">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        void toggleWishlist(
                                                            product.id,
                                                            product.title,
                                                            product.slug,
                                                            Number(lowestPrice),
                                                        );
                                                    }}
                                                    className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full shadow-xs backdrop-blur-md transition-all hover:scale-110 active:scale-95 ${
                                                        isWishlisted(product.id)
                                                            ? 'bg-rose-50/90 text-rose-500 ring-1 ring-rose-200 dark:bg-rose-950/90 dark:ring-rose-800'
                                                            : 'bg-white/85 text-zinc-400 hover:text-rose-500 dark:bg-[#0d150b]/85'
                                                    }`}
                                                    title={
                                                        isWishlisted(product.id)
                                                            ? 'Hapus dari Wishlist'
                                                            : 'Simpan ke Wishlist'
                                                    }
                                                    aria-label={
                                                        isWishlisted(product.id)
                                                            ? 'Hapus dari Wishlist'
                                                            : 'Simpan ke Wishlist'
                                                    }
                                                >
                                                    <Heart
                                                        className={`h-4 w-4 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                                                    />
                                                </button>
                                            </div>

                                            <Link
                                                href={`/products/${product.slug}`}
                                                className="flex flex-1 flex-col"
                                            >
                                                <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl border border-zinc-200/40 bg-zinc-200 dark:border-white/10 dark:bg-[#141c13]">
                                                    {product.cover_image ? (
                                                        <img
                                                            src={`/storage/${product.cover_image}`}
                                                            alt={product.title}
                                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                                            Tidak ada gambar
                                                        </div>
                                                    )}

                                                    {/* Top-Left Category / Free Badges */}
                                                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pr-12">
                                                        <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 shadow-xs backdrop-blur-md dark:bg-[#141c13]/90 dark:text-[#dce6d4]">
                                                            {product.category
                                                                ?.name ||
                                                                'Produk Digital'}
                                                        </span>
                                                        {showFreeBadge && (
                                                            <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                                                                Gratis
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Bottom-Left Lihat Demo Badge */}
                                                    {hasDemo && (
                                                        <div className="absolute bottom-3 left-3">
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900/85 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md dark:bg-[#081007]/90">
                                                                <ExternalLink className="h-3 w-3 text-[#F85A89]" />
                                                                <span>
                                                                    Lihat Demo
                                                                </span>
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex flex-1 flex-col px-1">
                                                    {product.reviews_count &&
                                                    product.reviews_count >
                                                        0 ? (
                                                        <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                                                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                                            <span>
                                                                {Number(
                                                                    product.reviews_avg_rating ||
                                                                        0,
                                                                ).toFixed(1)}
                                                            </span>
                                                            <span className="font-normal text-zinc-400 dark:text-[#8e9b8b]">
                                                                (
                                                                {
                                                                    product.reviews_count
                                                                }
                                                                )
                                                            </span>
                                                        </div>
                                                    ) : null}

                                                    <h3 className="mb-2 line-clamp-2 text-base leading-snug font-bold text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-[#f4f7f3] dark:group-hover:text-[#F85A89]">
                                                        {product.title}
                                                    </h3>

                                                    <div className="mt-auto flex items-center justify-between border-t border-zinc-200/60 pt-3 dark:border-white/10">
                                                        <div>
                                                            <span className="block text-xs text-zinc-500 dark:text-[#8e9b8b]">
                                                                {isFree
                                                                    ? 'Akses penuh'
                                                                    : 'Mulai dari'}
                                                            </span>
                                                            <div className="flex flex-wrap items-baseline gap-1.5">
                                                                {isFree ? (
                                                                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                                                        Gratis
                                                                    </span>
                                                                ) : (
                                                                    <>
                                                                        <span className="text-sm font-bold text-zinc-900 tabular-nums dark:text-[#f4f7f3]">
                                                                            {formatRupiah(
                                                                                lowestPrice,
                                                                            )}
                                                                        </span>
                                                                        {lowestComparePrice !==
                                                                            null && (
                                                                            <span className="text-xs text-zinc-400 tabular-nums line-through dark:text-[#8e9b8b]">
                                                                                {formatRupiah(
                                                                                    lowestComparePrice,
                                                                                )}
                                                                            </span>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white transition-colors group-hover:bg-[#ED2144] group-hover:text-white dark:bg-[#273425] dark:text-[#dce6d4]">
                                                            <ArrowRight className="h-3.5 w-3.5" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="rounded-3xl border border-dashed border-zinc-300 bg-zinc-50 py-16 text-center dark:border-white/15 dark:bg-[#0d150b]">
                                <p className="text-sm text-zinc-500 dark:text-[#a1ae9e]">
                                    Belum ada produk yang tersedia saat ini.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Bundles Showcase Section */}
            {bundles_section.enabled && homeBundles.length > 0 && (
                <section className="border-b border-zinc-200/80 bg-zinc-50 py-16 sm:py-20 dark:border-white/10 dark:bg-[#081007]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                            <div className="max-w-2xl">
                                {bundles_section.eyebrow?.trim() && (
                                    <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                        {bundles_section.eyebrow}
                                    </span>
                                )}
                                <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-[#f4f7f3]">
                                    {bundles_section.title}
                                </h2>
                                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                    {bundles_section.subtitle}
                                </p>
                            </div>
                            <Link
                                href="/bundles"
                                className="group inline-flex shrink-0 items-center text-sm font-semibold text-[#ED2144] transition-opacity hover:opacity-80 dark:text-[#F85A89]"
                            >
                                {bundles_section.view_all_label}{' '}
                                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Link>
                        </div>

                        <div
                            className={`grid grid-cols-1 gap-5 sm:gap-6 ${
                                homeBundles.length === 1
                                    ? 'max-w-2xl'
                                    : homeBundles.length === 2
                                      ? 'md:grid-cols-2'
                                      : 'md:grid-cols-2 lg:grid-cols-3'
                            }`}
                        >
                            {homeBundles.map((bundle) => {
                                const visibleProducts = bundle.products.slice(
                                    0,
                                    3,
                                );
                                const extraCount = Math.max(
                                    0,
                                    bundle.products.length - 3,
                                );
                                const isAdding = addingBundleId === bundle.id;

                                return (
                                    <div
                                        key={bundle.id}
                                        className="flex flex-col rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50/50 via-white to-white p-6 shadow-xs transition-all duration-300 hover:border-[#ED2144]/40 hover:shadow-md dark:border-rose-900/40 dark:from-rose-950/25 dark:via-[#141c13] dark:to-[#141c13]"
                                    >
                                        <div className="mb-3 flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center rounded-full bg-[#ED2144] px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase">
                                                Diskon{' '}
                                                {bundle.discount_percentage}%
                                            </span>
                                            <span className="text-xs font-semibold text-zinc-500 dark:text-[#a1ae9e]">
                                                {bundle.products.length} produk
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-bold text-zinc-900 sm:text-xl dark:text-[#f4f7f3]">
                                            {bundle.name}
                                        </h3>

                                        {bundle.description && (
                                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-[#a1ae9e]">
                                                {bundle.description}
                                            </p>
                                        )}

                                        {/* Included Products Summary */}
                                        <ul className="mt-4 space-y-2 border-t border-zinc-200/70 pt-4 dark:border-white/10">
                                            {visibleProducts.map((item) => (
                                                <li
                                                    key={item.id}
                                                    className="flex items-center gap-2 text-xs text-zinc-700 dark:text-[#dce6d4]"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                                    <Link
                                                        href={`/products/${item.slug}`}
                                                        className="truncate font-medium transition-colors hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                                                    >
                                                        {item.title}
                                                    </Link>
                                                </li>
                                            ))}
                                            {extraCount > 0 && (
                                                <li className="pl-5 text-xs font-medium text-zinc-500 dark:text-[#8e9b8b]">
                                                    +{extraCount} produk lainnya
                                                </li>
                                            )}
                                        </ul>

                                        {/* Pricing & CTA */}
                                        <div className="mt-auto pt-6">
                                            <div className="mb-4 flex items-end justify-between gap-2 border-t border-zinc-200/70 pt-4 dark:border-white/10">
                                                <div>
                                                    <span className="block text-xs text-zinc-400 tabular-nums line-through dark:text-[#8e9b8b]">
                                                        {formatRupiah(
                                                            bundle.regular_price,
                                                        )}
                                                    </span>
                                                    <span className="text-xl font-extrabold text-zinc-900 tabular-nums dark:text-[#f4f7f3]">
                                                        {formatRupiah(
                                                            bundle.discounted_price,
                                                        )}
                                                    </span>
                                                </div>
                                                {bundle.savings_amount > 0 && (
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                        Hemat{' '}
                                                        {formatRupiah(
                                                            bundle.savings_amount,
                                                        )}
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                disabled={isAdding}
                                                onClick={() =>
                                                    handleAddBundle(bundle)
                                                }
                                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ED2144] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#d4193b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                                            >
                                                <ShoppingBag className="h-4 w-4 shrink-0" />
                                                <span>
                                                    {isAdding
                                                        ? 'Menambahkan...'
                                                        : 'Tambah Bundle ke Keranjang'}
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {/* Buying Guide / Bento Section */}
            {bento.enabled && (
                <section
                    id="cara-membeli"
                    className="scroll-mt-20 border-b border-zinc-200 bg-white py-16 sm:py-20 dark:border-white/10 dark:bg-[#141c13]"
                >
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-10 max-w-2xl sm:mb-12">
                            {bento.eyebrow && (
                                <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                    {bento.eyebrow}
                                </span>
                            )}
                            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#313A2E] sm:text-3xl dark:text-[#f4f7f3]">
                                {bento.title}
                            </h2>
                            <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                {bento.subtitle}
                            </p>
                        </div>

                        {isBentoStepsMode ? (
                            <>
                                {/* Mobile (< md): Explicit Vertical Timeline */}
                                <ol className="space-y-4 md:hidden">
                                    {bento.cards.map((card, idx) => {
                                        const CardIcon = getRegisteredIcon(
                                            card.icon,
                                        );
                                        const isLast =
                                            idx === bento.cards.length - 1;
                                        const isPayoffCard =
                                            isLast && bento.cards.length > 1;
                                        const stepNumber = String(
                                            idx + 1,
                                        ).padStart(2, '0');

                                        return (
                                            <li
                                                key={idx}
                                                className="flex items-stretch gap-3.5"
                                            >
                                                <div className="flex shrink-0 flex-col items-center">
                                                    <span
                                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums ${
                                                            isPayoffCard
                                                                ? 'bg-[#ED2144] text-white shadow-xs'
                                                                : 'border border-zinc-200 bg-zinc-50 text-[#313A2E] dark:border-white/15 dark:bg-[#1e281d] dark:text-[#f4f7f3]'
                                                        }`}
                                                    >
                                                        {stepNumber}
                                                    </span>
                                                    {!isLast && (
                                                        <span
                                                            aria-hidden="true"
                                                            className="mt-2 w-px flex-1 bg-zinc-200 dark:bg-white/10"
                                                        />
                                                    )}
                                                </div>

                                                <div
                                                    className={`flex-1 rounded-2xl border p-4 transition-colors ${
                                                        isPayoffCard
                                                            ? 'border-rose-200/80 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/25'
                                                            : 'border-zinc-200/80 bg-zinc-50 dark:border-white/10 dark:bg-[#1e281d]'
                                                    }`}
                                                >
                                                    <div className="mb-2 flex items-center gap-2.5">
                                                        <div
                                                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                                                isPayoffCard
                                                                    ? 'bg-[#ED2144]/15 text-[#ED2144] dark:bg-[#ED2144]/20 dark:text-[#F85A89]'
                                                                    : 'bg-white text-[#ED2144] shadow-2xs dark:bg-[#141c13] dark:text-[#F85A89]'
                                                            }`}
                                                        >
                                                            <CardIcon className="h-4 w-4" />
                                                        </div>
                                                        <h3 className="text-base leading-snug font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                                            {card.title}
                                                        </h3>
                                                    </div>
                                                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                                        {card.description}
                                                    </p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>

                                {/* Tablet & Desktop (md+): Exact-Cell-Count Step Grid */}
                                <ol
                                    className={`hidden gap-6 md:grid ${bentoStepsGridClass}`}
                                >
                                    {bento.cards.map((card, idx) => {
                                        const CardIcon = getRegisteredIcon(
                                            card.icon,
                                        );
                                        const isLast =
                                            idx === bento.cards.length - 1;
                                        const isPayoffCard =
                                            isLast && bento.cards.length > 1;
                                        const stepNumber = String(
                                            idx + 1,
                                        ).padStart(2, '0');

                                        return (
                                            <li
                                                key={idx}
                                                className={`flex flex-col rounded-3xl border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm lg:p-7 ${
                                                    isPayoffCard
                                                        ? 'border-rose-200/80 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/25'
                                                        : 'border-zinc-200/80 bg-zinc-50 dark:border-white/10 dark:bg-[#1e281d]'
                                                }`}
                                            >
                                                <div className="mb-6 flex items-center gap-3">
                                                    <span
                                                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums ${
                                                            isPayoffCard
                                                                ? 'bg-[#ED2144] text-white shadow-xs'
                                                                : 'border border-zinc-200/90 bg-white text-[#313A2E] dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3]'
                                                        }`}
                                                    >
                                                        {stepNumber}
                                                    </span>
                                                    <span
                                                        aria-hidden="true"
                                                        className={`h-px flex-1 ${
                                                            isPayoffCard
                                                                ? 'bg-rose-200 dark:bg-rose-900/60'
                                                                : 'bg-zinc-200 dark:bg-white/10'
                                                        }`}
                                                    />
                                                    <div
                                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                                                            isPayoffCard
                                                                ? 'bg-[#ED2144]/15 text-[#ED2144] dark:bg-[#ED2144]/20 dark:text-[#F85A89]'
                                                                : 'bg-white text-[#ED2144] shadow-2xs dark:bg-[#141c13] dark:text-[#F85A89]'
                                                        }`}
                                                    >
                                                        <CardIcon className="h-5 w-5" />
                                                    </div>
                                                </div>

                                                <h3 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-[#f4f7f3]">
                                                    {card.title}
                                                </h3>
                                                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                                    {card.description}
                                                </p>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </>
                        ) : (
                            /* Classic Asymmetric Bento Grid Mode */
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                                {bento.cards.map((card, idx) => {
                                    const CardIcon = getRegisteredIcon(
                                        card.icon,
                                    );
                                    const spanClass =
                                        BENTO_COL_SPANS[card.col_span] ||
                                        'col-span-1';
                                    const isHighlighted = card.col_span >= 2;

                                    return (
                                        <div
                                            key={idx}
                                            className={`${spanClass} rounded-3xl border p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 sm:p-8 ${
                                                isHighlighted
                                                    ? 'border-rose-200/80 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/25'
                                                    : 'border-zinc-200/80 bg-zinc-50 dark:border-white/10 dark:bg-[#1e281d]'
                                            }`}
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
                            </div>
                        )}

                        {/* Integrated DOKU Payment Methods Strip */}
                        {bento.show_payment_methods &&
                            bentoPaymentMethods.length > 0 && (
                                <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/90 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#1e281d]/75">
                                    <div className="flex items-center gap-2.5 text-xs font-semibold text-zinc-700 sm:text-sm dark:text-[#dce6d4]">
                                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                        <span>
                                            Pembayaran diproses otomatis lewat
                                            DOKU
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {bentoPaymentMethods.map(
                                            (method, idx) => (
                                                <span
                                                    key={idx}
                                                    className="inline-flex items-center rounded-full border border-zinc-200/80 bg-white px-3 py-1 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4]"
                                                >
                                                    {method}
                                                </span>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}

                        {/* Member Benefit & Conditional Referral Note */}
                        {(bento.member_benefit_note?.trim() ||
                            Boolean(referral?.enabled)) && (
                            <div className="mt-4 space-y-2.5">
                                {bento.member_benefit_note?.trim() && (
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-zinc-200/70 bg-white px-4 py-3 text-xs leading-relaxed text-zinc-600 sm:items-center sm:px-5 dark:border-white/10 dark:bg-[#141c13] dark:text-[#a1ae9e]">
                                        <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#313A2E] sm:mt-0 dark:text-[#dce6d4]" />
                                        <p>{bento.member_benefit_note}</p>
                                    </div>
                                )}

                                {Boolean(referral?.enabled) && (
                                    <div className="flex flex-col gap-2 rounded-2xl border border-rose-200/70 bg-rose-50/50 px-4 py-3 text-xs leading-relaxed text-zinc-700 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-[#dce6d4]">
                                        <div className="flex items-start gap-2.5 sm:items-center">
                                            <Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#ED2144] sm:mt-0 dark:text-[#F85A89]" />
                                            <p>
                                                Program Referral aktif: bagikan
                                                kode dari Dashboard Member untuk
                                                potongan{' '}
                                                <strong className="font-semibold text-zinc-900 dark:text-white">
                                                    {
                                                        referral.friend_discount_percentage
                                                    }
                                                    %
                                                </strong>{' '}
                                                bagi teman dan{' '}
                                                <strong className="font-semibold text-zinc-900 dark:text-white">
                                                    {
                                                        referral.referrer_discount_percentage
                                                    }
                                                    %
                                                </strong>{' '}
                                                untuk belanja berikutnya.
                                            </p>
                                        </div>
                                        <Link
                                            href={
                                                isAuthenticated
                                                    ? '/member/dashboard'
                                                    : '/register'
                                            }
                                            className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                        >
                                            <span>
                                                {isAuthenticated
                                                    ? 'Buka Dashboard'
                                                    : 'Daftar Akun'}
                                            </span>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Bottom CTA Banner (Deep Charcoal Olive #313A2E per Opsi A) */}
                        {bento.cta_banner.enabled && (
                            <div className="relative mt-6 overflow-hidden rounded-3xl border border-[#313A2E] bg-[#313A2E] shadow-md dark:border-white/10 dark:bg-[#1e281d]">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#ED2144]/20 blur-3xl"
                                />
                                <div className="relative z-10 flex flex-col items-start justify-between gap-6 p-6 text-white sm:p-8 md:flex-row md:items-center lg:p-10">
                                    <div className="flex items-start gap-4">
                                        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-[#F85A89] sm:flex">
                                            <BentoBannerIcon className="h-6 w-6" />
                                        </div>
                                        <div className="max-w-xl">
                                            <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                                                {effectiveBentoCta.title}
                                            </h3>
                                            <p className="mt-1.5 text-sm leading-relaxed text-zinc-200 dark:text-[#b2beb0]">
                                                {effectiveBentoCta.description}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="w-full shrink-0 md:w-auto">
                                        {isExternalHref(
                                            effectiveBentoCta.button_href,
                                        ) ? (
                                            <a
                                                href={
                                                    effectiveBentoCta.button_href
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ED2144] px-6 py-3 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-[0.98] md:w-auto"
                                            >
                                                <span>
                                                    {
                                                        effectiveBentoCta.button_label
                                                    }
                                                </span>
                                                <ArrowRight className="h-4 w-4 shrink-0" />
                                            </a>
                                        ) : (
                                            <Link
                                                href={
                                                    effectiveBentoCta.button_href
                                                }
                                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ED2144] px-6 py-3 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-[0.98] md:w-auto"
                                            >
                                                <span>
                                                    {
                                                        effectiveBentoCta.button_label
                                                    }
                                                </span>
                                                <ArrowRight className="h-4 w-4 shrink-0" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Verified Customer Reviews Section */}
            {reviews_section.enabled && homeReviews.length > 0 && (
                <section className="border-b border-zinc-200/80 bg-zinc-50 py-16 sm:py-20 dark:border-white/10 dark:bg-[#081007]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-10 max-w-2xl">
                            {reviews_section.eyebrow?.trim() && (
                                <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                    {reviews_section.eyebrow}
                                </span>
                            )}
                            <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-[#f4f7f3]">
                                {reviews_section.title}
                            </h2>
                            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                {reviews_section.subtitle}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                            {homeReviews.map((review) => (
                                <article
                                    key={review.id}
                                    className="flex flex-col rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xs dark:border-white/10 dark:bg-[#141c13]"
                                >
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <div
                                            className="flex items-center gap-0.5 text-amber-400"
                                            aria-label={`Rating ${review.rating} dari 5`}
                                        >
                                            {Array.from({ length: 5 }).map(
                                                (_, starIdx) => (
                                                    <Star
                                                        key={starIdx}
                                                        className={`h-4 w-4 ${
                                                            starIdx <
                                                            review.rating
                                                                ? 'fill-amber-400 text-amber-400'
                                                                : 'text-zinc-200 dark:text-zinc-700'
                                                        }`}
                                                    />
                                                ),
                                            )}
                                        </div>
                                        {review.is_verified_buyer && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                <CheckCircle2 className="h-3 w-3" />
                                                <span>Terverifikasi</span>
                                            </span>
                                        )}
                                    </div>

                                    <p className="line-clamp-4 flex-1 text-sm leading-relaxed text-zinc-700 dark:text-[#dce6d4]">
                                        &ldquo;{review.comment}&rdquo;
                                    </p>

                                    <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-white/10">
                                        <p className="text-sm font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                            {review.customer_name}
                                        </p>
                                        {review.product && (
                                            <Link
                                                href={`/products/${review.product.slug}`}
                                                className="mt-0.5 block truncate text-xs font-medium text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                            >
                                                {review.product.title}
                                            </Link>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Value Metrics / Trust Bar (Positioned after Reviews for faster product discovery) */}
            {trust_bar.enabled && trust_bar.items.length > 0 && (
                <section className="border-b border-zinc-200/80 bg-white py-12 dark:border-white/10 dark:bg-[#141c13]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div
                            className={`grid gap-6 text-center ${
                                trust_bar.items.length === 1
                                    ? 'mx-auto max-w-md grid-cols-1'
                                    : trust_bar.items.length === 2
                                      ? 'mx-auto max-w-2xl grid-cols-2'
                                      : trust_bar.items.length === 3
                                        ? 'grid-cols-1 sm:grid-cols-3'
                                        : trust_bar.items.length === 5
                                          ? 'grid-cols-2 md:grid-cols-5'
                                          : trust_bar.items.length >= 6
                                            ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6'
                                            : 'grid-cols-2 md:grid-cols-4'
                            }`}
                        >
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

            {/* Latest Articles & Guides Section */}
            {articles_section.enabled && homeArticles.length > 0 && (
                <section className="border-b border-zinc-200/80 bg-zinc-50 py-16 sm:py-20 dark:border-white/10 dark:bg-[#081007]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                            <div className="max-w-2xl">
                                {articles_section.eyebrow?.trim() && (
                                    <span className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                        {articles_section.eyebrow}
                                    </span>
                                )}
                                <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-[#f4f7f3]">
                                    {articles_section.title}
                                </h2>
                                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                    {articles_section.subtitle}
                                </p>
                            </div>
                            <Link
                                href="/articles"
                                className="group inline-flex shrink-0 items-center text-sm font-semibold text-[#ED2144] transition-opacity hover:opacity-80 dark:text-[#F85A89]"
                            >
                                {articles_section.view_all_label}{' '}
                                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8">
                            {homeArticles.map((article) => (
                                <Link
                                    key={article.id}
                                    href={`/articles/${article.slug}`}
                                    className="group flex flex-col overflow-hidden rounded-3xl border border-zinc-200/80 bg-white p-4 transition-all duration-300 hover:border-zinc-300 hover:shadow-md dark:border-white/10 dark:bg-[#141c13] dark:hover:border-[#F85A89]/40"
                                >
                                    <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl border border-zinc-200/40 bg-zinc-200 dark:border-white/10 dark:bg-[#141c13]">
                                        {article.cover_image ? (
                                            <img
                                                src={`/storage/${article.cover_image}`}
                                                alt={article.title}
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                                Tidak ada gambar
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-1 flex-col px-1">
                                        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] font-medium text-zinc-500 dark:text-[#8e9b8b]">
                                            {article.category && (
                                                <span className="font-semibold text-[#ED2144] uppercase dark:text-[#F85A89]">
                                                    {article.category.name}
                                                </span>
                                            )}
                                            {article.category &&
                                                article.published_at && (
                                                    <span aria-hidden="true">
                                                        &bull;
                                                    </span>
                                                )}
                                            {article.published_at && (
                                                <span>
                                                    {formatDateLong(
                                                        article.published_at,
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="mb-2 line-clamp-2 text-base leading-snug font-bold text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-[#f4f7f3] dark:group-hover:text-[#F85A89]">
                                            {article.title}
                                        </h3>

                                        {article.excerpt && (
                                            <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                                {article.excerpt}
                                            </p>
                                        )}

                                        <div className="mt-auto inline-flex items-center text-xs font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                            <span>Baca selengkapnya</span>
                                            <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Digital Product FAQ Section */}
            {faq.enabled && faq.items.length > 0 && (
                <section className="bg-white py-16 md:py-20 dark:bg-[#141c13]">
                    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto mb-12 max-w-2xl text-center">
                            {faq.badge_text?.trim() && (
                                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-200/60 bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] dark:border-[#F85A89]/25 dark:bg-[#273425] dark:text-[#F85A89]">
                                    <HelpCircle className="h-3.5 w-3.5" />
                                    <span>{faq.badge_text}</span>
                                </div>
                            )}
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
                                        className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50 shadow-xs dark:border-white/10 dark:bg-[#1e281d]"
                                    >
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() =>
                                                setOpenFaq(isOpen ? null : idx)
                                            }
                                            className="flex w-full cursor-pointer items-center justify-between p-5 text-left text-sm font-semibold text-zinc-900 transition-colors hover:text-[#ED2144] sm:text-base dark:text-[#f4f7f3] dark:hover:text-[#F85A89]"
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
