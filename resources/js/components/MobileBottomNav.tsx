import { Link } from '@inertiajs/react';
import { Home, Layers, Package, ShoppingBag, User } from 'lucide-react';

type Props = {
    currentUrl: string;
    cartItemCount: number;
    authUser?: {
        id?: number;
        name?: string;
        role?: string;
    } | null;
    showBundleTab?: boolean;
};

function stripQueryAndHash(url: string): string {
    return url.split(/[?#]/)[0] || '/';
}

export function MobileBottomNav({
    currentUrl,
    cartItemCount,
    authUser,
    showBundleTab = true,
}: Props) {
    const path = stripQueryAndHash(currentUrl);

    const isHomeActive = path === '/';
    const isBundleActive =
        path === '/bundles' || path.startsWith('/bundles/');
    const isCatalogActive =
        path === '/products' ||
        path.startsWith('/products/') ||
        (!showBundleTab && isBundleActive);
    const isCartActive = path === '/cart' || path.startsWith('/cart/');

    const accountHref = authUser
        ? authUser.role !== 'member'
            ? '/admin/dashboard'
            : '/member/dashboard'
        : '/login';
    const isAccountActive =
        path === '/login' ||
        path === '/register' ||
        path.startsWith('/member') ||
        path.startsWith('/admin') ||
        path.startsWith('/settings');

    const formattedCartBadge =
        cartItemCount > 99 ? '99+' : String(cartItemCount);

    const navItemBase =
        'relative flex h-full min-h-[48px] flex-col items-center justify-center gap-1 px-1 text-[10px] leading-none transition-colors active:scale-95 sm:text-[11px]';

    const activeClass = 'font-semibold text-[#ED2144] dark:text-[#F85A89]';
    const inactiveClass =
        'font-medium text-zinc-500 hover:text-zinc-900 dark:text-[#96a593] dark:hover:text-[#f4f7f3]';

    return (
        <nav
            aria-label="Navigasi utama mobile"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0a1209]/95"
        >
            <div
                className={`mx-auto grid h-16 max-w-lg items-center px-1.5 ${showBundleTab ? 'grid-cols-5' : 'grid-cols-4'}`}
            >
                {/* 1. Beranda */}
                <Link
                    href="/"
                    aria-current={isHomeActive ? 'page' : undefined}
                    className={`${navItemBase} ${isHomeActive ? activeClass : inactiveClass}`}
                >
                    {isHomeActive && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                        />
                    )}
                    <Home className="h-5 w-5" />
                    <span className="truncate">Beranda</span>
                </Link>

                {/* 2. Katalog */}
                <Link
                    href="/products"
                    aria-current={isCatalogActive ? 'page' : undefined}
                    className={`${navItemBase} ${isCatalogActive ? activeClass : inactiveClass}`}
                >
                    {isCatalogActive && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                        />
                    )}
                    <Package className="h-5 w-5" />
                    <span className="truncate">Katalog</span>
                </Link>

                {/* 3. Bundle (Opsional via Admin Panel) */}
                {showBundleTab && (
                    <Link
                        href="/bundles"
                        aria-current={isBundleActive ? 'page' : undefined}
                        className={`${navItemBase} ${isBundleActive ? activeClass : inactiveClass}`}
                    >
                        {isBundleActive && (
                            <span
                                aria-hidden="true"
                                className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                            />
                        )}
                        <Layers className="h-5 w-5" />
                        <span className="truncate">Bundle</span>
                    </Link>
                )}

                {/* 4. Keranjang */}
                <Link
                    href="/cart"
                    aria-current={isCartActive ? 'page' : undefined}
                    className={`${navItemBase} ${isCartActive ? activeClass : inactiveClass}`}
                >
                    {isCartActive && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                        />
                    )}
                    <span className="relative inline-flex">
                        <ShoppingBag className="h-5 w-5" />
                        {cartItemCount > 0 && (
                            <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border-2 border-white bg-[#ED2144] px-1 text-[9px] leading-none font-bold text-white dark:border-[#0a1209]">
                                {formattedCartBadge}
                            </span>
                        )}
                    </span>
                    <span className="truncate">Keranjang</span>
                </Link>

                {/* 5. Akun */}
                <Link
                    href={accountHref}
                    aria-current={isAccountActive ? 'page' : undefined}
                    className={`${navItemBase} ${isAccountActive ? activeClass : inactiveClass}`}
                >
                    {isAccountActive && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                        />
                    )}
                    <User className="h-5 w-5" />
                    <span className="truncate">Akun</span>
                </Link>
            </div>
        </nav>
    );
}
