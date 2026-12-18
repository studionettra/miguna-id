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
} from 'lucide-react';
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
import type { FooterContent } from '@/types/home-content';

export default function GuestLayout({
    children,
    hideMobileBottomNav: hideMobileBottomNavProp = false,
    hasCustomMobileBottomBar = false,
}: {
    children: React.ReactNode;
    hideMobileBottomNav?: boolean;
    hasCustomMobileBottomBar?: boolean;
}) {
    const page = usePage<any>();
    const { auth, cartItemCount, site_settings } = page.props;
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
    const [promoDismissed, setPromoDismissed] = useState(false);
    const [flashSaleExpired, setFlashSaleExpired] = useState(false);
    const [navSearch, setNavSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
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

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target as Node)
            ) {
                setSearchOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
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

    const rawPhone = site_settings?.contact_phone || '081234567890';
    const digitsOnly = String(rawPhone).replace(/\D/g, '');
    const waNumber = digitsOnly.startsWith('0')
        ? '62' + digitsOnly.slice(1)
        : digitsOnly;
    const siteName = site_settings?.site_name || 'Miguna';
    const footer: FooterContent = {
        description:
            site_settings?.footer?.description ||
            'Toko produk digital Indonesia yang menyediakan worksheet PDF edukasi anak, template Google Sheet UMKM, template desain Canva, serta web app dengan akses instan setelah pembayaran terverifikasi.',
        trust_badge:
            site_settings?.footer?.trust_badge || 'Pembayaran Terenkripsi DOKU',
        copyright_text:
            site_settings?.footer?.copyright_text ||
            'Hak cipta dilindungi undang-undang.',
        subfooter_note:
            site_settings?.footer?.subfooter_note ||
            'Akses Unduhan Otomatis & Lisensi Resmi',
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
                { label: 'Paket Bundle', href: '/bundles', is_external: false },
                {
                    label: 'Keranjang Belanja',
                    href: '/cart',
                    is_external: false,
                },
                {
                    label: 'Artikel & Berita',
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
                    label: 'Kebijakan Pengembalian Dana',
                    href: '/refund-policy',
                    is_external: false,
                },
            ],
        },
    };
    const waMessage = encodeURIComponent(
        footer.whatsapp_cta_message.replace(/\{site_name\}/g, siteName),
    );
    const waUrl = `https://wa.me/${waNumber}?text=${waMessage}`;

    return (
        <div className="flex min-h-[100dvh] flex-col bg-zinc-50 font-sans text-zinc-900 antialiased selection:bg-[#ED2144]/15 selection:text-[#ED2144] dark:bg-[#081007] dark:text-[#f4f7f3] dark:selection:bg-[#ED2144]/30 dark:selection:text-rose-200">
            {/* Top Promo Announcement Bar */}
            {Boolean(site_settings?.flash_sale?.is_active) &&
                !promoDismissed &&
                !flashSaleExpired && (
                    <div className="relative z-50 bg-gradient-to-r from-[#ED2144] to-[#F85A89] px-4 py-2 text-xs text-white shadow-xs transition-all">
                        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                            <div className="flex flex-1 flex-wrap items-center justify-center gap-2.5 text-center">
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-950 uppercase shadow-xs">
                                    <Zap className="h-3 w-3 fill-zinc-950 text-zinc-950" />
                                    {site_settings?.flash_sale
                                        ?.discount_percentage
                                        ? `Diskon Kilat ${site_settings.flash_sale.discount_percentage}%`
                                        : 'Flash Sale'}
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
                                className="shrink-0 rounded-md p-1 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                                aria-label="Tutup promo banner"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                )}

            {/* Premium Glassmorphism Header */}
            <header className="sticky top-0 z-40 w-full border-b border-zinc-200/60 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0a1209]/85">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-16 lg:px-8">
                    {/* Brand Logo & Desktop Nav */}
                    <div className="flex shrink-0 items-center gap-6 lg:gap-8">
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
                        <nav className="hidden items-center gap-5 md:flex lg:gap-6">
                            <Link
                                href="/products"
                                className="text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                            >
                                Katalog Produk
                            </Link>
                            <Link
                                href="/bundles"
                                className="text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                            >
                                Paket Bundle
                            </Link>
                            <Link
                                href="/articles"
                                className="text-sm font-medium whitespace-nowrap text-zinc-600 transition-colors hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]"
                            >
                                Artikel
                            </Link>
                        </nav>
                    </div>

                    {/* Live Search Bar (Desktop) */}
                    <div
                        ref={searchContainerRef}
                        className="relative hidden max-w-xs flex-1 lg:block"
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
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 active:scale-95 lg:hidden dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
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
                                        auth.user.role === 'admin'
                                            ? '/admin/dashboard'
                                            : '/member/dashboard'
                                    }
                                    className="inline-flex h-9 items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium whitespace-nowrap text-zinc-50 shadow transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                >
                                    <LayoutDashboard className="mr-1.5 h-4 w-4" />
                                    Dasbor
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

                        {/* Mobile Drawer (triggered from MobileBottomNav on standard pages, or header button on checkout) */}
                        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                            {hideMobileBottomNav && (
                                <SheetTrigger asChild>
                                    <button
                                        className="rounded-xl p-2 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 md:hidden dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                        aria-label="Buka Menu"
                                    >
                                        <Menu className="h-6 w-6" />
                                    </button>
                                </SheetTrigger>
                            )}
                            <SheetContent
                                side="right"
                                className="flex w-[85vw] max-w-sm flex-col justify-between border-l border-zinc-200 bg-white p-0 dark:border-white/10 dark:bg-[#0b130a]"
                            >
                                <div>
                                    <SheetHeader className="border-b border-zinc-100 p-6 dark:border-white/10">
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
                                    <div className="space-y-1 px-4 py-6">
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
                                            Paket Bundle
                                        </Link>
                                        <Link
                                            href="/articles"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <FileText className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            Artikel & Berita
                                        </Link>
                                        <Link
                                            href="/track-order"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <Search className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            Lacak Pesanan
                                        </Link>
                                        <Link
                                            href="/wishlist"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center justify-between rounded-2xl px-3 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <Heart className="h-4 w-4 text-rose-500" />
                                                Wishlist Saya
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
                                                    auth.user.role === 'admin'
                                                        ? '/admin/dashboard'
                                                        : '/member/dashboard'
                                                }
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007]"
                                            >
                                                <LayoutDashboard className="h-4 w-4" />
                                                Menuju Dasbor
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
                                            Akses Unduhan Otomatis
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

            {/* Modern Fat Footer */}
            <footer className="mt-auto w-full border-t border-zinc-200 bg-white text-zinc-600 dark:border-white/10 dark:bg-[#0b130a] dark:text-[#a1ae9e]">
                <div
                    className={`mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 ${
                        hasCustomMobileBottomBar
                            ? 'pb-28 lg:pb-16'
                            : hasAnyMobileBottomBar
                              ? 'pb-24 md:pb-16'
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
                                            <span>{site_settings.address}</span>
                                        </p>
                                    )}
                                    {site_settings?.support_email && (
                                        <p className="flex items-center gap-2">
                                            <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                            <a
                                                href={`mailto:${site_settings.support_email}`}
                                                className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                            >
                                                {site_settings.support_email}
                                            </a>
                                        </p>
                                    )}
                                    {site_settings?.contact_phone && (
                                        <p className="flex items-center gap-2">
                                            <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                            <span>
                                                {site_settings.contact_phone}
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
                                    <>
                                        <li>
                                            <Link
                                                href={
                                                    auth.user.role === 'admin'
                                                        ? '/admin/dashboard'
                                                        : '/member/dashboard'
                                                }
                                                className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                                            >
                                                Dasbor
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
                                    </>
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
                                                Lupa Kata Sandi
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
                                {footer.legal_column.links.map((item, idx) => (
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
                                ))}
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
                                        Pengaturan Cookie
                                    </button>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Sub-footer / Copyright */}
                    <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 sm:flex-row dark:border-white/10 dark:text-[#869483]">
                        <div className="flex items-center gap-2.5">
                            <BrandLogo
                                logoUrl={site_settings?.logo_url}
                                siteName={siteName}
                                className="h-5 w-auto opacity-60 grayscale"
                            />
                            <span>
                                &copy; {new Date().getFullYear()} {siteName}.{' '}
                                {footer.copyright_text}
                            </span>
                        </div>
                        <p className="text-zinc-400 dark:text-[#7f8e7c]">
                            {footer.subfooter_note}
                        </p>
                    </div>
                </div>
            </footer>

            <CookieConsent />

            <MobileSearchSheet
                open={mobileSearchOpen}
                onOpenChange={setMobileSearchOpen}
            />

            {!hideMobileBottomNav && (
                <MobileBottomNav
                    currentUrl={currentUrl}
                    cartItemCount={Number(cartItemCount ?? 0)}
                    authUser={auth?.user ?? null}
                    menuOpen={mobileOpen}
                    onOpenMenu={() => setMobileOpen(true)}
                />
            )}

            {/* Floating WhatsApp Help CTA */}
            <aside aria-label="Customer Support">
                <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group fixed z-40 flex items-center gap-2.5 rounded-full bg-[#25D366] text-white shadow-xl transition-all duration-300 hover:scale-105 hover:bg-[#20ba5a] hover:shadow-2xl focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 sm:px-4 sm:py-3 ${
                        hasCustomMobileBottomBar
                            ? 'right-4 bottom-24 p-3 lg:right-6 lg:bottom-6'
                            : hasAnyMobileBottomBar
                              ? 'right-4 bottom-20 p-3 md:right-6 md:bottom-6'
                              : 'right-4 bottom-6 p-3.5 sm:right-6'
                    }`}
                    aria-label="Hubungi kami melalui WhatsApp"
                >
                    <span className="relative flex h-3 w-3 sm:hidden">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75"></span>
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-white"></span>
                    </span>
                    <svg
                        className="h-5 w-5 shrink-0 fill-current"
                        viewBox="0 0 24 24"
                    >
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                    </svg>
                    <span className="hidden text-xs font-semibold tracking-wide sm:inline">
                        Chat WhatsApp
                    </span>
                </a>
            </aside>
        </div>
    );
}
