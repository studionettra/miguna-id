import { useState, useEffect, useRef } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import { CookieConsent } from '@/components/CookieConsent';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { MobileSearchSheet } from '@/components/MobileSearchSheet';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { useAppearance } from '@/hooks/use-appearance';
import {
    ShoppingBag,
    Moon,
    Sun,
    ShieldCheck,
    Menu,
    X,
    Home,
    Package,
    FileText,
    LogIn,
    UserPlus,
    LayoutDashboard,
    Zap,
    Heart,
    Search,
    MapPin,
    Mail,
    Phone,
    Layers,
    ChevronDown,
    ArrowRight,
} from 'lucide-react';
import { getRegisteredIcon } from '@/lib/icon-registry';
import { useWishlist } from '@/hooks/use-wishlist';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import CountdownTimer from '@/components/CountdownTimer';
import BrandLogo from '@/components/brand-logo';
import type {
    FooterContent,
    HeaderNavContent,
    NavCategoryItem,
} from '@/types/home-content';

export default function GuestLayout({
    children,
    hideMobileBottomNav: hideMobileBottomNavProp = false,
    hasCustomMobileBottomBar = false,
    minimalFooter = false,
}: {
    children: React.ReactNode;
    hideMobileBottomNav?: boolean;
    hasCustomMobileBottomBar?: boolean;
    minimalFooter?: boolean;
}) {
    const page = usePage<any>();
    const {
        auth,
        cartItemCount,
        site_settings,
        nav_categories,
        maintenance_banner,
    } = page.props;
    const navCategories: NavCategoryItem[] = Array.isArray(nav_categories)
        ? nav_categories
        : [];
    const headerNav: HeaderNavContent = {
        show_category_dropdown:
            site_settings?.header_nav?.show_category_dropdown ?? true,
        category_dropdown_label:
            site_settings?.header_nav?.category_dropdown_label || 'Kategori',
        max_dropdown_categories:
            site_settings?.header_nav?.max_dropdown_categories || 6,
        show_track_order_link:
            site_settings?.header_nav?.show_track_order_link ?? true,
        show_mobile_drawer_categories:
            site_settings?.header_nav?.show_mobile_drawer_categories ?? true,
        show_mobile_bottom_bundle_tab:
            site_settings?.header_nav?.show_mobile_bottom_bundle_tab ?? true,
    };
    const visibleDropdownCategories = navCategories.slice(
        0,
        headerNav.max_dropdown_categories,
    );
    const currentUrl = page.url || '/';
    const hideMobileBottomNav =
        hideMobileBottomNavProp || currentUrl.startsWith('/checkout');
    const hasAnyMobileBottomBar =
        !hideMobileBottomNav || hasCustomMobileBottomBar;
    const { wishlistCount } = useWishlist();
    useFlashToast();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const [cookieBannerOpen, setCookieBannerOpen] = useState(false);
    const [promoDismissed, setPromoDismissed] = useState(false);
    const [flashSaleExpired, setFlashSaleExpired] = useState(false);
    const [navSearch, setNavSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchResults, setSearchResults] = useState<{
        products: Array<{
            id: number;
            title: string;
            slug: string;
            cover_image: string | null;
            category_name: string | null;
            min_price: number | null;
        }>;
        articles: Array<{ id: number; title: string; slug: string }>;
    }>({ products: [], articles: [] });
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const categoryMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target as Node)
            ) {
                setSearchOpen(false);
            }
            if (
                categoryMenuRef.current &&
                !categoryMenuRef.current.contains(event.target as Node)
            ) {
                setCategoryMenuOpen(false);
            }
        };
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setCategoryMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    useEffect(() => {
        const trimmed = navSearch.trim();
        if (trimmed.length < 2) {
            setSearchResults({ products: [], articles: [] });
            return;
        }

        const timer = window.setTimeout(async () => {
            setSearchLoading(true);
            try {
                const res = await axios.get('/search/suggestions', {
                    params: { q: trimmed },
                });
                setSearchResults({
                    products: res.data?.products || [],
                    articles: res.data?.articles || [],
                });
                setSearchOpen(true);
            } catch {
                // ignore transient search lookup failures
            } finally {
                setSearchLoading(false);
            }
        }, 250);

        return () => window.clearTimeout(timer);
    }, [navSearch]);

    const rememberPromoCoupon = (code?: string) => {
        const normalized = code?.trim().toUpperCase();
        if (normalized && typeof window !== 'undefined') {
            window.sessionStorage.setItem('miguna_promo_coupon_v1', normalized);
        }
    };

    const flashSaleSignature = `${site_settings?.flash_sale?.ends_at_iso || site_settings?.flash_sale?.ends_at || ''}:${site_settings?.flash_sale?.coupon_code || ''}`;

    useEffect(() => {
        setFlashSaleExpired(false);
    }, [
        site_settings?.flash_sale?.ends_at_iso,
        site_settings?.flash_sale?.ends_at,
    ]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const dismissedSignature = localStorage.getItem(
                'miguna_promo_dismissed_sig_v1',
            );
            setPromoDismissed(
                Boolean(
                    flashSaleSignature &&
                    dismissedSignature === flashSaleSignature,
                ),
            );
        }
    }, [flashSaleSignature]);

    const dismissPromo = () => {
        setPromoDismissed(true);
        if (typeof window !== 'undefined' && flashSaleSignature) {
            localStorage.setItem(
                'miguna_promo_dismissed_sig_v1',
                flashSaleSignature,
            );
        }
    };

    const rawPhone = site_settings?.contact_phone || '';
    const digitsOnly = String(rawPhone).replace(/\D/g, '');
    const waNumber = digitsOnly.startsWith('0')
        ? '62' + digitsOnly.slice(1)
        : digitsOnly;
    const siteName = site_settings?.site_name || 'Miguna';
    const footer: FooterContent = {
        description:
            site_settings?.footer?.description ||
            'Toko produk digital Indonesia yang menyediakan worksheet PDF edukasi anak, template Google Sheet UMKM, template desain Canva, dan aplikasi web siap pakai. Bayar sekali tanpa langganan bulanan, link produk langsung terbuka setelah pembayaran lunas.',
        trust_badge: site_settings?.footer?.trust_badge || 'Pembayaran Aman',
        copyright_text:
            site_settings?.footer?.copyright_text ||
            'Hak cipta dilindungi undang-undang.',
        subfooter_note:
            site_settings?.footer?.subfooter_note ||
            'Pembayaran otomatis · Link produk langsung terbuka setelah lunas',
        whatsapp_cta_enabled:
            site_settings?.footer?.whatsapp_cta_enabled ?? true,
        whatsapp_cta_message:
            site_settings?.footer?.whatsapp_cta_message ||
            'Halo Tim {site_name}, saya ingin bertanya seputar produk digital.',
        products_column: site_settings?.footer?.products_column || {
            title: 'Produk',
            links: [
                {
                    label: 'Katalog Produk',
                    href: '/products',
                    is_external: false,
                },
                { label: 'Bundle', href: '/bundles', is_external: false },
                {
                    label: 'Keranjang Belanja',
                    href: '/cart',
                    is_external: false,
                },
                {
                    label: 'Panduan & Artikel',
                    href: '/articles',
                    is_external: false,
                },
            ],
        },
        account_column_title:
            site_settings?.footer?.account_column_title || 'Akun & Layanan',
        legal_column: site_settings?.footer?.legal_column || {
            title: 'Legalitas',
            links: [
                {
                    label: 'Syarat & Ketentuan',
                    href: '/terms',
                    is_external: false,
                },
                {
                    label: 'Kebijakan Privasi',
                    href: '/privacy-policy',
                    is_external: false,
                },
                {
                    label: 'Kebijakan Refund',
                    href: '/refund-policy',
                    is_external: false,
                },
            ],
        },
    };
    const showFloatingWhatsApp =
        Boolean(footer.whatsapp_cta_enabled) && waNumber.length > 0;
    const waMessage = encodeURIComponent(
        footer.whatsapp_cta_message.replace(/\{site_name\}/g, siteName),
    );
    const waUrl = `https://wa.me/${waNumber}?text=${waMessage}`;

    return (
        <div className="flex min-h-[100dvh] flex-col bg-zinc-50 font-sans text-zinc-900 antialiased selection:bg-[#ED2144]/15 selection:text-[#ED2144] dark:bg-[#081007] dark:text-[#f4f7f3] dark:selection:bg-[#ED2144]/30 dark:selection:text-rose-200">
            {/* Persistent Maintenance Mode Bypass Banner (Staff / Preview Token Only) */}
            {Boolean(maintenance_banner?.active) && (
                <div className="relative z-50 border-b border-amber-500/30 bg-amber-950 px-4 py-2 text-xs text-amber-100">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-950 uppercase">
                                {maintenance_banner.mode === 'preview'
                                    ? 'Mode Preview'
                                    : 'Toko Ditutup Sementara'}
                            </span>
                            <span className="font-medium">
                                {maintenance_banner.mode === 'preview'
                                    ? 'Anda sedang melihat preview toko. Pengunjung umum melihat halaman Segera Hadir.'
                                    : 'Halaman toko sedang ditutup sementara untuk pengunjung umum. Hanya tim pengelola yang dapat melihat halaman ini.'}
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            {maintenance_banner.settings_url && (
                                <Link
                                    href={maintenance_banner.settings_url}
                                    className="font-semibold text-amber-300 underline underline-offset-4 transition-colors hover:text-white"
                                >
                                    Kelola Status Toko
                                </Link>
                            )}
                            {maintenance_banner.exit_preview_url && (
                                <a
                                    href={maintenance_banner.exit_preview_url}
                                    className="font-semibold text-amber-300 underline underline-offset-4 transition-colors hover:text-white"
                                >
                                    Keluar Preview
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Top Promo Announcement Bar */}
            {Boolean(site_settings?.flash_sale?.is_active) &&
                !promoDismissed &&
                !flashSaleExpired && (
                    <div className="relative z-50 bg-gradient-to-r from-[#ED2144] to-[#F85A89] px-4 py-2 text-xs text-white shadow-xs transition-all">
                        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                            <div className="flex flex-1 flex-wrap items-center justify-center gap-2.5 text-center">
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-950 uppercase shadow-xs">
                                    <Zap className="h-3 w-3 fill-zinc-950 text-zinc-950" />
                                    {site_settings?.flash_sale?.badge_label ||
                                        'Promo Terbatas'}
                                </span>
                                <span className="hidden text-xs font-medium text-white sm:inline">
                                    {site_settings?.flash_sale?.title ||
                                        'Promo Terbatas Miguna!'}
                                </span>
                                {(site_settings?.flash_sale?.ends_at_iso ||
                                    site_settings?.flash_sale?.ends_at) && (
                                    <CountdownTimer
                                        targetDate={
                                            site_settings.flash_sale
                                                .ends_at_iso ||
                                            site_settings.flash_sale.ends_at
                                        }
                                        variant="banner"
                                        onExpire={() =>
                                            setFlashSaleExpired(true)
                                        }
                                    />
                                )}
                                {site_settings?.flash_sale?.coupon_code && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const code =
                                                site_settings.flash_sale
                                                    .coupon_code;
                                            rememberPromoCoupon(code);
                                            if (
                                                typeof navigator !==
                                                    'undefined' &&
                                                navigator.clipboard?.writeText
                                            ) {
                                                navigator.clipboard
                                                    .writeText(code)
                                                    .then(() =>
                                                        toast.success(
                                                            `Kode kupon ${code} disalin dan akan diterapkan otomatis di keranjang.`,
                                                        ),
                                                    )
                                                    .catch(() => {});
                                            }
                                        }}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white transition-colors hover:bg-white/25"
                                        title="Klik untuk menyalin kode kupon"
                                    >
                                        Kode:{' '}
                                        {site_settings.flash_sale.coupon_code}
                                    </button>
                                )}
                                <Link
                                    href={
                                        site_settings?.flash_sale?.coupon_code
                                            ? cartItemCount > 0
                                                ? `/cart?coupon=${encodeURIComponent(site_settings.flash_sale.coupon_code)}`
                                                : `/products?coupon=${encodeURIComponent(site_settings.flash_sale.coupon_code)}`
                                            : '/products'
                                    }
                                    onClick={() =>
                                        rememberPromoCoupon(
                                            site_settings?.flash_sale
                                                ?.coupon_code,
                                        )
                                    }
                                    className="ml-1 inline-flex items-center gap-1 text-xs font-semibold underline transition-colors hover:text-amber-200"
                                >
                                    {site_settings?.flash_sale?.coupon_code &&
                                    cartItemCount > 0
                                        ? 'Terapkan Kupon di Keranjang →'
                                        : 'Pakai Promo & Belanja →'}
                                </Link>
                            </div>
                            <button
                                type="button"
                                onClick={dismissPromo}
                                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                                aria-label="Tutup banner promo"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}

            {/* Premium Glassmorphism Header */}
            <header className="sticky top-0 z-40 w-full border-b border-zinc-200/60 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0a1209]/85">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-16 lg:px-8">
                    {/* Brand Logo & Desktop Nav */}
                    <div className="flex shrink-0 items-center gap-4 lg:gap-6 xl:gap-8">
                        <Link
                            href="/"
                            className="group flex shrink-0 items-center gap-2.5"
                        >
                            <BrandLogo
                                logoUrl={site_settings?.logo_url}
                                siteName={site_settings?.site_name || 'Miguna'}
                                className="h-7 w-auto transition-transform group-hover:scale-105 sm:h-8"
                            />
                            <span className="sr-only">
                                {site_settings?.site_name || 'Miguna'}
                            </span>
                        </Link>

                        {/* Main Navigation (Desktop) */}
                        <nav className="hidden items-center gap-4 lg:flex xl:gap-5">
                            <Link
                                href="/products"
                                className="text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                            >
                                Katalog Produk
                            </Link>

                            {headerNav.show_category_dropdown &&
                                visibleDropdownCategories.length > 0 && (
                                    <div
                                        ref={categoryMenuRef}
                                        className="relative"
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCategoryMenuOpen(
                                                    (prev) => !prev,
                                                )
                                            }
                                            aria-expanded={categoryMenuOpen}
                                            aria-haspopup="true"
                                            className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                                        >
                                            <span>
                                                {
                                                    headerNav.category_dropdown_label
                                                }
                                            </span>
                                            <ChevronDown
                                                className={`h-3.5 w-3.5 transition-transform duration-200 ${categoryMenuOpen ? 'rotate-180 text-[#ED2144] dark:text-[#F85A89]' : ''}`}
                                            />
                                        </button>

                                        {categoryMenuOpen && (
                                            <div className="absolute top-full left-0 z-50 mt-3 w-72 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#141c13]">
                                                <div className="space-y-0.5">
                                                    {visibleDropdownCategories.map(
                                                        (cat) => {
                                                            const CatIcon =
                                                                getRegisteredIcon(
                                                                    cat.icon ||
                                                                        'folder-open',
                                                                );
                                                            return (
                                                                <Link
                                                                    key={cat.id}
                                                                    href={`/products?category=${cat.slug}`}
                                                                    onClick={() =>
                                                                        setCategoryMenuOpen(
                                                                            false,
                                                                        )
                                                                    }
                                                                    className="group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors hover:bg-zinc-100 dark:hover:bg-[#1e281d]"
                                                                >
                                                                    <span className="flex min-w-0 items-center gap-2.5">
                                                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-[#ED2144] dark:bg-[#ED2144]/15 dark:text-[#F85A89]">
                                                                            <CatIcon className="h-3.5 w-3.5" />
                                                                        </span>
                                                                        <span className="truncate font-semibold text-zinc-800 group-hover:text-[#ED2144] dark:text-[#f4f7f3] dark:group-hover:text-[#F85A89]">
                                                                            {
                                                                                cat.name
                                                                            }
                                                                        </span>
                                                                    </span>
                                                                    <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-[#273425] dark:text-[#a1ae9e]">
                                                                        {
                                                                            cat.products_count
                                                                        }
                                                                    </span>
                                                                </Link>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                                <div className="mt-1.5 border-t border-zinc-100 pt-1.5 dark:border-white/10">
                                                    <Link
                                                        href="/products"
                                                        onClick={() =>
                                                            setCategoryMenuOpen(
                                                                false,
                                                            )
                                                        }
                                                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-rose-50/70 dark:text-[#F85A89] dark:hover:bg-[#1e281d]"
                                                    >
                                                        <span>
                                                            Lihat Semua Katalog
                                                        </span>
                                                        <ArrowRight className="h-3.5 w-3.5" />
                                                    </Link>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                            <Link
                                href="/bundles"
                                className="text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                            >
                                Bundle
                            </Link>
                            <Link
                                href="/articles"
                                className="text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                            >
                                Panduan &amp; Artikel
                            </Link>
                            {headerNav.show_track_order_link && (
                                <Link
                                    href="/track-order"
                                    className="hidden text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 lg:inline-flex dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                                >
                                    Lacak Pesanan
                                </Link>
                            )}
                        </nav>
                    </div>

                    {/* Live Search Bar (Desktop XL+) */}
                    <div
                        ref={searchContainerRef}
                        className="relative hidden max-w-xs min-w-0 flex-1 xl:block"
                    >
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                setSearchOpen(false);
                                router.get('/products', {
                                    search: navSearch.trim() || undefined,
                                });
                            }}
                            className="relative"
                        >
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                            <input
                                type="search"
                                value={navSearch}
                                onFocus={() => {
                                    if (navSearch.trim().length >= 2) {
                                        setSearchOpen(true);
                                    }
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                        setSearchOpen(false);
                                    }
                                }}
                                onChange={(e) => setNavSearch(e.target.value)}
                                placeholder="Cari produk atau artikel..."
                                aria-label="Cari produk atau artikel"
                                className="w-full rounded-full border border-zinc-200/80 bg-zinc-100/70 py-1.5 pr-3 pl-8 text-xs text-zinc-900 transition-colors placeholder:text-zinc-400 focus:border-[#ED2144] focus:bg-white focus:outline-hidden dark:border-white/10 dark:bg-[#141c13]/85 dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c] dark:focus:bg-[#141c13]"
                            />
                        </form>

                        {searchOpen && navSearch.trim().length >= 2 && (
                            <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-white/10 dark:bg-[#141c13]">
                                {searchLoading ? (
                                    <p className="p-4 text-center text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                        Mencari...
                                    </p>
                                ) : searchResults.products.length === 0 &&
                                  searchResults.articles.length === 0 ? (
                                    <p className="p-4 text-center text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                        Tidak ada hasil untuk &ldquo;
                                        {navSearch.trim()}&rdquo;.
                                    </p>
                                ) : (
                                    <div className="max-h-80 divide-y divide-zinc-100 overflow-y-auto dark:divide-white/10">
                                        {searchResults.products.length > 0 && (
                                            <div className="p-2">
                                                <p className="px-2 py-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase dark:text-[#8e9b8b]">
                                                    Produk
                                                </p>
                                                {searchResults.products.map(
                                                    (item) => (
                                                        <Link
                                                            key={item.id}
                                                            href={`/products/${item.slug}`}
                                                            onClick={() =>
                                                                setSearchOpen(
                                                                    false,
                                                                )
                                                            }
                                                            className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors hover:bg-zinc-100 dark:hover:bg-[#1e281d]"
                                                        >
                                                            <span className="truncate font-medium text-zinc-900 dark:text-[#f4f7f3]">
                                                                {item.title}
                                                            </span>
                                                            {item.min_price !==
                                                                null && (
                                                                <span className="shrink-0 font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                                                    Rp{' '}
                                                                    {new Intl.NumberFormat(
                                                                        'id-ID',
                                                                    ).format(
                                                                        item.min_price,
                                                                    )}
                                                                </span>
                                                            )}
                                                        </Link>
                                                    ),
                                                )}
                                            </div>
                                        )}

                                        {searchResults.articles.length > 0 && (
                                            <div className="p-2">
                                                <p className="px-2 py-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                                                    Artikel
                                                </p>
                                                {searchResults.articles.map(
                                                    (art) => (
                                                        <Link
                                                            key={art.id}
                                                            href={`/articles/${art.slug}`}
                                                            onClick={() =>
                                                                setSearchOpen(
                                                                    false,
                                                                )
                                                            }
                                                            className="block truncate rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                                        >
                                                            {art.title}
                                                        </Link>
                                                    ),
                                                )}
                                            </div>
                                        )}

                                        <Link
                                            href={`/products?search=${encodeURIComponent(navSearch.trim())}`}
                                            onClick={() => setSearchOpen(false)}
                                            className="block bg-zinc-50 px-3 py-2 text-center text-[11px] font-semibold text-[#ED2144] hover:bg-zinc-100 dark:bg-[#1e281d]/70 dark:text-[#F85A89] dark:hover:bg-[#273425]"
                                        >
                                            Lihat semua hasil di Katalog &rarr;
                                        </Link>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Actions: Search (Mobile/Tablet), Theme Toggle, Wishlist, Cart (Desktop), Auth & Mobile Drawer */}
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <button
                            type="button"
                            onClick={() => setMobileSearchOpen(true)}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 active:scale-95 xl:hidden dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                            aria-label="Cari produk atau artikel"
                        >
                            <Search className="h-5 w-5" />
                        </button>

                        <Link
                            href="/wishlist"
                            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-rose-600 active:scale-95 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#F85A89]"
                            aria-label="Wishlist"
                        >
                            <Heart className="h-5 w-5" />
                            {wishlistCount > 0 && (
                                <span className="absolute top-0 right-0 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-[10px] leading-none font-bold text-white dark:border-[#0a1209]">
                                    {wishlistCount}
                                </span>
                            )}
                        </Link>

                        <button
                            type="button"
                            onClick={() =>
                                updateAppearance(
                                    resolvedAppearance === 'dark'
                                        ? 'light'
                                        : 'dark',
                                )
                            }
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 active:scale-95 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                            aria-label="Ubah mode tampilan"
                        >
                            <Sun className="hidden h-5 w-5 text-amber-400 dark:block" />
                            <Moon className="block h-5 w-5 dark:hidden" />
                        </button>

                        <Link
                            href="/cart"
                            className={`relative h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3] ${
                                hideMobileBottomNav
                                    ? 'inline-flex'
                                    : 'hidden md:inline-flex'
                            }`}
                            aria-label="Keranjang Belanja"
                        >
                            <ShoppingBag className="h-5 w-5" />
                            {cartItemCount > 0 && (
                                <span className="absolute top-0 right-0 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#313A2E] text-[10px] leading-none font-bold text-white dark:border-[#0a1209] dark:bg-white dark:text-[#313A2E]">
                                    {cartItemCount}
                                </span>
                            )}
                        </Link>

                        {/* Desktop Auth CTA */}
                        <div className="ml-1 hidden items-center gap-2.5 sm:flex">
                            {auth?.user ? (
                                <Link
                                    href={
                                        auth.user.role !== 'member'
                                            ? '/admin/dashboard'
                                            : '/member/dashboard'
                                    }
                                    className="inline-flex h-9 items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium whitespace-nowrap text-zinc-50 shadow transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                >
                                    <LayoutDashboard className="mr-1.5 h-4 w-4" />
                                    Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="px-2 py-1 text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="inline-flex h-9 items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium whitespace-nowrap text-zinc-50 shadow transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                    >
                                        Daftar
                                    </Link>
                                </>
                            )}
                        </div>

                        {/* Mobile Drawer (always accessible from header on mobile) */}
                        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                            <SheetTrigger asChild>
                                <button
                                    type="button"
                                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 active:scale-95 lg:hidden dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                    aria-label="Buka Menu"
                                >
                                    <Menu className="h-5 w-5" />
                                </button>
                            </SheetTrigger>
                            <SheetContent
                                side="right"
                                className="flex w-[85vw] max-w-sm flex-col justify-between border-l border-zinc-200 bg-white p-0 dark:border-white/10 dark:bg-[#0b130a]"
                            >
                                <div className="flex min-h-0 flex-1 flex-col">
                                    <SheetHeader className="shrink-0 border-b border-zinc-100 p-6 dark:border-white/10">
                                        <div className="flex items-center gap-2.5">
                                            <BrandLogo
                                                logoUrl={
                                                    site_settings?.logo_url
                                                }
                                                siteName={
                                                    site_settings?.site_name ||
                                                    'Miguna'
                                                }
                                                className="h-7 w-auto"
                                            />
                                            <SheetTitle className="sr-only">
                                                {site_settings?.site_name ||
                                                    'Miguna'}
                                            </SheetTitle>
                                        </div>
                                    </SheetHeader>

                                    {/* Mobile Nav Links */}
                                    <div className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-4 py-5">
                                        <Link
                                            href="/"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <Home className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            Beranda
                                        </Link>
                                        <Link
                                            href="/products"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <Package className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            Katalog Produk
                                        </Link>
                                        <Link
                                            href="/bundles"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <Layers className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            Bundle
                                        </Link>
                                        <Link
                                            href="/articles"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <FileText className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            Panduan &amp; Artikel
                                        </Link>
                                        {headerNav.show_track_order_link && (
                                            <Link
                                                href="/track-order"
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                            >
                                                <Search className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                                Lacak Pesanan
                                            </Link>
                                        )}
                                        <Link
                                            href="/wishlist"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center justify-between rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <Heart className="h-4 w-4 text-rose-500" />
                                                Wishlist
                                            </div>
                                            {wishlistCount > 0 && (
                                                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-semibold text-white">
                                                    {wishlistCount}
                                                </span>
                                            )}
                                        </Link>
                                        <Link
                                            href="/cart"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center justify-between rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <ShoppingBag className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                                Keranjang Belanja
                                            </div>
                                            {cartItemCount > 0 && (
                                                <span className="rounded-full bg-[#313A2E] px-2 py-0.5 text-xs font-semibold text-white dark:bg-white dark:text-[#313A2E]">
                                                    {cartItemCount}
                                                </span>
                                            )}
                                        </Link>

                                        {/* Mobile Drawer Categories */}
                                        {headerNav.show_mobile_drawer_categories &&
                                            visibleDropdownCategories.length >
                                                0 && (
                                                <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-white/10">
                                                    <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-zinc-400 uppercase dark:text-[#8e9b8b]">
                                                        Kategori Produk
                                                    </p>
                                                    <div className="space-y-1">
                                                        {visibleDropdownCategories.map(
                                                            (cat) => {
                                                                const CatIcon =
                                                                    getRegisteredIcon(
                                                                        cat.icon ||
                                                                            'folder-open',
                                                                    );
                                                                return (
                                                                    <Link
                                                                        key={
                                                                            cat.id
                                                                        }
                                                                        href={`/products?category=${cat.slug}`}
                                                                        onClick={() =>
                                                                            setMobileOpen(
                                                                                false,
                                                                            )
                                                                        }
                                                                        className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                                                    >
                                                                        <span className="flex min-w-0 items-center gap-3">
                                                                            <CatIcon className="h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                                                            <span className="truncate">
                                                                                {
                                                                                    cat.name
                                                                                }
                                                                            </span>
                                                                        </span>
                                                                        <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500 dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                                                                            {
                                                                                cat.products_count
                                                                            }
                                                                        </span>
                                                                    </Link>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                </div>

                                {/* Mobile Auth & Footer Section */}
                                <div className="space-y-4 border-t border-zinc-100 p-6 dark:border-white/10">
                                    {auth?.user ? (
                                        <div className="space-y-2">
                                            <div className="rounded-xl bg-zinc-50 px-3 py-2 dark:bg-[#141c13]">
                                                <p className="text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                                    Masuk sebagai
                                                </p>
                                                <p className="truncate text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                    {auth.user.name}
                                                </p>
                                            </div>
                                            <Link
                                                href={
                                                    auth.user.role !== 'member'
                                                        ? '/admin/dashboard'
                                                        : '/member/dashboard'
                                                }
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007]"
                                            >
                                                <LayoutDashboard className="h-4 w-4" />
                                                Dashboard
                                            </Link>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2">
                                            <Link
                                                href="/login"
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-white/15 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                            >
                                                <LogIn className="h-4 w-4" />
                                                Masuk
                                            </Link>
                                            <Link
                                                href="/register"
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#ED2144] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#d4193b]"
                                            >
                                                <UserPlus className="h-4 w-4" />
                                                Daftar
                                            </Link>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-white/10 dark:text-[#a1ae9e]">
                                        <span className="flex items-center gap-1.5">
                                            <ShieldCheck className="h-4 w-4 text-green-600 dark:text-emerald-400" />
                                            Akses Produk Otomatis
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateAppearance(
                                                    resolvedAppearance ===
                                                        'dark'
                                                        ? 'light'
                                                        : 'dark',
                                                )
                                            }
                                            className="font-medium underline hover:text-zinc-900 dark:hover:text-[#f4f7f3]"
                                        >
                                            <span>Mode: </span>
                                            <span className="dark:hidden">
                                                Terang
                                            </span>
                                            <span className="hidden dark:inline">
                                                Gelap
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="relative w-full flex-1 overflow-x-clip">
                {/* Subtle Page-Top Ambient Backdrop (Dark Olive Mode) */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 hidden h-80 overflow-hidden dark:block"
                >
                    <div className="h-full w-full bg-gradient-to-b from-[#162015]/60 via-[#0d150b]/25 to-transparent" />
                    <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#ED2144]/10 blur-3xl" />
                    <div className="absolute -top-16 right-0 h-72 w-72 rounded-full bg-[#F85A89]/10 blur-3xl" />
                </div>
                <div className="relative z-10">{children}</div>
            </main>

            {minimalFooter ? (
                <footer className="mt-auto w-full border-t border-zinc-200 bg-white text-zinc-500 dark:border-white/10 dark:bg-[#0b130a] dark:text-[#869483]">
                    <div
                        className={`mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 pt-5 text-xs sm:flex-row sm:px-6 lg:px-8 ${
                            hasCustomMobileBottomBar
                                ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-6'
                                : hasAnyMobileBottomBar
                                  ? 'pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6'
                                  : 'pb-6'
                        }`}
                    >
                        <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                            <span>
                                &copy; {new Date().getFullYear()} {siteName}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/70 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4]">
                                <ShieldCheck className="h-3.5 w-3.5 text-green-600 dark:text-emerald-400" />
                                Pembayaran Aman
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                window.dispatchEvent(
                                    new Event('open_cookie_consent'),
                                )
                            }
                            className="cursor-pointer transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                        >
                            {site_settings?.cookie_consent?.footer_button_label?.trim() ||
                                'Pengaturan Cookie'}
                        </button>
                    </div>
                </footer>
            ) : (
                /* Modern Fat Footer */
                <footer className="mt-auto w-full border-t border-zinc-200 bg-white text-zinc-600 dark:border-white/10 dark:bg-[#0b130a] dark:text-[#a1ae9e]">
                    <div
                        className={`mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-14 lg:px-8 ${
                            hasCustomMobileBottomBar
                                ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-16'
                                : hasAnyMobileBottomBar
                                  ? 'pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-16'
                                  : 'pb-14 sm:pb-16'
                        }`}
                    >
                        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5 lg:gap-12">
                            {/* Brand & Description Column (2 Kolom di Desktop) */}
                            <div className="space-y-4 lg:col-span-2">
                                <Link
                                    href="/"
                                    className="group inline-flex items-center gap-2.5"
                                >
                                    <BrandLogo
                                        logoUrl={site_settings?.logo_url}
                                        siteName={
                                            site_settings?.site_name || 'Miguna'
                                        }
                                        className="h-8 w-auto transition-transform group-hover:scale-105"
                                    />
                                    <span className="sr-only">
                                        {site_settings?.site_name || 'Miguna'}
                                    </span>
                                </Link>
                                <p className="max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-[#a1ae9e]">
                                    {footer.description}
                                </p>
                                {(site_settings?.address ||
                                    site_settings?.support_email ||
                                    site_settings?.contact_phone) && (
                                    <div className="space-y-1.5 text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                        {site_settings?.address && (
                                            <p className="flex items-start gap-2">
                                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                                <span>
                                                    {site_settings.address}
                                                </span>
                                            </p>
                                        )}
                                        {site_settings?.support_email && (
                                            <p className="flex items-center gap-2">
                                                <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                                <a
                                                    href={`mailto:${site_settings.support_email}`}
                                                    className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    {
                                                        site_settings.support_email
                                                    }
                                                </a>
                                            </p>
                                        )}
                                        {site_settings?.contact_phone && (
                                            <p className="flex items-center gap-2">
                                                <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                                <span>
                                                    {
                                                        site_settings.contact_phone
                                                    }
                                                </span>
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div className="flex flex-wrap items-center gap-3 pt-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/60 bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4]">
                                        <ShieldCheck className="h-3.5 w-3.5 text-green-600 dark:text-emerald-400" />
                                        {footer.trust_badge}
                                    </span>
                                </div>
                            </div>

                            {/* Column: Produk & Navigasi */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold tracking-wider text-zinc-900 uppercase dark:text-[#f4f7f3]">
                                    {footer.products_column.title}
                                </h3>
                                <ul className="space-y-2.5 text-sm">
                                    {footer.products_column.links.map(
                                        (item, idx) => (
                                            <li key={idx}>
                                                {item.is_external ? (
                                                    <a
                                                        href={item.href}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        {item.label}
                                                    </a>
                                                ) : (
                                                    <Link
                                                        href={item.href}
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        {item.label}
                                                    </Link>
                                                )}
                                            </li>
                                        ),
                                    )}
                                </ul>
                            </div>

                            {/* Column: Akun & Layanan */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold tracking-wider text-zinc-900 uppercase dark:text-zinc-100">
                                    {footer.account_column_title}
                                </h3>
                                <ul className="space-y-2.5 text-sm">
                                    {auth?.user ? (
                                        auth.user.role !== 'member' ? (
                                            <>
                                                <li>
                                                    <Link
                                                        href="/admin/dashboard"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        Dashboard Admin
                                                    </Link>
                                                </li>
                                                {(
                                                    auth.permissions ?? []
                                                ).includes('manage-orders') && (
                                                    <li>
                                                        <Link
                                                            href="/admin/orders"
                                                            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                        >
                                                            Kelola Pesanan
                                                        </Link>
                                                    </li>
                                                )}
                                                {(
                                                    auth.permissions ?? []
                                                ).includes(
                                                    'manage-content',
                                                ) && (
                                                    <li>
                                                        <Link
                                                            href="/admin/products"
                                                            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                        >
                                                            Kelola Produk
                                                        </Link>
                                                    </li>
                                                )}
                                                {(
                                                    auth.permissions ?? []
                                                ).includes(
                                                    'manage-tickets',
                                                ) && (
                                                    <li>
                                                        <Link
                                                            href="/admin/tickets"
                                                            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                        >
                                                            Tiket Bantuan
                                                        </Link>
                                                    </li>
                                                )}
                                                {(
                                                    auth.permissions ?? []
                                                ).includes(
                                                    'manage-settings',
                                                ) && (
                                                    <li>
                                                        <Link
                                                            href="/admin/settings"
                                                            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                        >
                                                            Pengaturan Toko
                                                        </Link>
                                                    </li>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <li>
                                                    <Link
                                                        href="/member/dashboard"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        Dashboard
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link
                                                        href="/member/products"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        Produk Saya
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link
                                                        href="/member/orders"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        Riwayat Pesanan
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link
                                                        href="/member/updates"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        Pembaruan Produk
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link
                                                        href="/member/tickets"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        Tiket Bantuan
                                                    </Link>
                                                </li>
                                            </>
                                        )
                                    ) : (
                                        <>
                                            <li>
                                                <Link
                                                    href="/track-order"
                                                    className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    Lacak Pesanan
                                                </Link>
                                            </li>
                                            <li>
                                                <Link
                                                    href="/login"
                                                    className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    Masuk
                                                </Link>
                                            </li>
                                            <li>
                                                <Link
                                                    href="/register"
                                                    className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    Daftar Akun
                                                </Link>
                                            </li>
                                            <li>
                                                <Link
                                                    href="/forgot-password"
                                                    className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    Lupa Password
                                                </Link>
                                            </li>
                                        </>
                                    )}
                                </ul>
                            </div>

                            {/* Column: Kebijakan & Legalitas */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold tracking-wider text-zinc-900 uppercase dark:text-zinc-100">
                                    {footer.legal_column.title}
                                </h3>
                                <ul className="space-y-2.5 text-sm">
                                    {footer.legal_column.links.map(
                                        (item, idx) => (
                                            <li key={idx}>
                                                {item.is_external ? (
                                                    <a
                                                        href={item.href}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        {item.label}
                                                    </a>
                                                ) : (
                                                    <Link
                                                        href={item.href}
                                                        className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        {item.label}
                                                    </Link>
                                                )}
                                            </li>
                                        ),
                                    )}
                                    <li>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                window.dispatchEvent(
                                                    new Event(
                                                        'open_cookie_consent',
                                                    ),
                                                )
                                            }
                                            className="cursor-pointer transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                        >
                                            {site_settings?.cookie_consent?.footer_button_label?.trim() ||
                                                'Pengaturan Cookie'}
                                        </button>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        {/* Sub-footer / Copyright */}
                        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-zinc-200 pt-6 text-xs text-zinc-500 sm:flex-row dark:border-white/10 dark:text-[#869483]">
                            <span>
                                &copy; {new Date().getFullYear()} {siteName}.{' '}
                                {footer.copyright_text}
                            </span>
                            <p className="text-zinc-500 dark:text-[#869483]">
                                {footer.subfooter_note}
                            </p>
                        </div>
                    </div>
                </footer>
            )}

            <CookieConsent
                hideMobileBottomNav={hideMobileBottomNav}
                hasCustomMobileBottomBar={hasCustomMobileBottomBar}
                onVisibilityChange={setCookieBannerOpen}
            />

            <MobileSearchSheet
                open={mobileSearchOpen}
                onOpenChange={setMobileSearchOpen}
                categories={visibleDropdownCategories}
                showCategories={headerNav.show_mobile_drawer_categories}
            />

            {!hideMobileBottomNav && (
                <MobileBottomNav
                    currentUrl={currentUrl}
                    cartItemCount={Number(cartItemCount ?? 0)}
                    authUser={auth?.user ?? null}
                    showBundleTab={headerNav.show_mobile_bottom_bundle_tab}
                />
            )}

            {/* Floating WhatsApp Help CTA */}
            {showFloatingWhatsApp && (
                <aside aria-label="Layanan Pelanggan">
                    <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group fixed z-40 flex h-12 w-12 items-center justify-center gap-2 rounded-full bg-[#25D366] text-white shadow-xl transition-all duration-300 hover:scale-105 hover:bg-[#20ba5a] hover:shadow-2xl focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 sm:h-auto sm:w-auto sm:px-4 sm:py-3 ${
                            cookieBannerOpen
                                ? 'pointer-events-none scale-90 opacity-0 md:pointer-events-auto md:scale-100 md:opacity-100'
                                : ''
                        } ${
                            hasCustomMobileBottomBar
                                ? 'right-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] lg:right-6 lg:bottom-6'
                                : hasAnyMobileBottomBar
                                  ? 'right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:right-6 md:bottom-6'
                                  : 'right-4 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6'
                        }`}
                        aria-label="Hubungi kami melalui WhatsApp"
                    >
                        <svg
                            className="h-5 w-5 shrink-0 fill-current"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                        </svg>
                        <span className="hidden text-xs font-semibold tracking-wide sm:inline">
                            Chat WhatsApp
                        </span>
                    </a>
                </aside>
            )}
        </div>
    );
}
