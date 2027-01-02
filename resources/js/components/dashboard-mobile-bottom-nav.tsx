import { Link, usePage } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import {
    BarChart3,
    CalendarClock,
    FileText,
    FolderGit2,
    LayoutDashboard,
    LayoutGrid,
    LifeBuoy,
    Link2,
    Menu,
    Package,
    ShoppingBag,
    ShoppingCart,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import admin from '@/routes/admin';
import member from '@/routes/member';

type BottomNavItem = {
    key: string;
    label: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon: LucideIcon;
    exact?: boolean;
    badge?: number;
};

type AdminBadgeKey =
    | 'orders'
    | 'bookings'
    | 'tickets'
    | 'questions'
    | 'reviews'
    | 'operations';

type AdminBadges = Partial<Record<AdminBadgeKey, number>>;

type MemberBadges = {
    pending_orders?: number;
    answered_tickets?: number;
    unread_updates?: number;
};

const ALL_ADMIN_BADGE_KEYS: AdminBadgeKey[] = [
    'orders',
    'bookings',
    'tickets',
    'questions',
    'reviews',
    'operations',
];

function resolvePath(href: NonNullable<InertiaLinkProps['href']>): string {
    const raw = toUrl(href);

    if (!raw.startsWith('http')) {
        return raw.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    }

    try {
        return new URL(raw).pathname.replace(/\/+$/, '') || '/';
    } catch {
        return raw;
    }
}

function formatBadgeCount(count?: number): string | null {
    if (!count || count <= 0) {
        return null;
    }

    return count > 99 ? '99+' : String(count);
}

function gridColsClass(totalSlots: number): string {
    switch (totalSlots) {
        case 2:
            return 'grid-cols-2';
        case 3:
            return 'grid-cols-3';
        case 4:
            return 'grid-cols-4';
        default:
            return 'grid-cols-5';
    }
}

function DashboardMobileBottomNav({
    items,
    menuBadgeCount = 0,
    ariaLabel,
}: {
    items: BottomNavItem[];
    menuBadgeCount?: number;
    ariaLabel: string;
}) {
    const { currentUrl, isCurrentUrl } = useCurrentUrl();
    const { openMobile, toggleSidebar } = useSidebar();
    const normalizedCurrentUrl = currentUrl.replace(/\/+$/, '') || '/';

    const isItemMatch = (item: BottomNavItem): boolean => {
        if (item.exact) {
            return isCurrentUrl(item.href);
        }

        const targetPath = resolvePath(item.href);

        if (targetPath === '/') {
            return normalizedCurrentUrl === '/';
        }

        return (
            normalizedCurrentUrl === targetPath ||
            normalizedCurrentUrl.startsWith(`${targetPath}/`)
        );
    };

    const hasMatchedMainItem = items.some((item) => isItemMatch(item));
    const isMenuActive = openMobile || !hasMatchedMainItem;
    const formattedMenuBadge = formatBadgeCount(menuBadgeCount);

    const navItemBase =
        'relative flex h-full min-h-[48px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[10px] leading-none tracking-[-0.01em] transition-colors active:scale-95 sm:px-1 sm:text-[11px]';
    const activeClass = 'font-semibold text-[#ED2144] dark:text-[#F85A89]';
    const inactiveClass =
        'font-medium text-zinc-500 hover:text-zinc-900 dark:text-[#96a593] dark:hover:text-[#f4f7f3]';

    return (
        <nav
            aria-label={ariaLabel}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0a1209]/95"
        >
            <div
                className={`mx-auto grid h-16 max-w-lg items-center px-1 ${gridColsClass(items.length + 1)}`}
            >
                {items.map((item) => {
                    const isActive = !openMobile && isItemMatch(item);
                    const formattedBadge = formatBadgeCount(item.badge);
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.key}
                            href={item.href}
                            prefetch
                            aria-current={isActive ? 'page' : undefined}
                            className={`${navItemBase} ${isActive ? activeClass : inactiveClass}`}
                        >
                            {isActive && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                                />
                            )}
                            <span className="relative inline-flex">
                                <Icon className="h-5 w-5" />
                                {formattedBadge && (
                                    <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border-2 border-white bg-[#ED2144] px-1 text-[9px] leading-none font-bold text-white dark:border-[#0a1209]">
                                        {formattedBadge}
                                    </span>
                                )}
                            </span>
                            <span className="max-w-full truncate">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}

                <button
                    type="button"
                    onClick={toggleSidebar}
                    aria-expanded={openMobile}
                    aria-label="Buka menu navigasi lengkap"
                    className={`${navItemBase} cursor-pointer ${isMenuActive ? activeClass : inactiveClass}`}
                >
                    {isMenuActive && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                        />
                    )}
                    <span className="relative inline-flex">
                        <Menu className="h-5 w-5" />
                        {formattedMenuBadge && (
                            <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border-2 border-white bg-[#ED2144] px-1 text-[9px] leading-none font-bold text-white dark:border-[#0a1209]">
                                {formattedMenuBadge}
                            </span>
                        )}
                    </span>
                    <span className="max-w-full truncate">Menu</span>
                </button>
            </div>
        </nav>
    );
}

export function MemberMobileBottomNav() {
    const { member_badges } = usePage<{
        member_badges?: MemberBadges | null;
    }>().props;

    const badges = member_badges ?? {};

    const items: BottomNavItem[] = [
        {
            key: 'dashboard',
            label: 'Dashboard',
            href: member.dashboard(),
            icon: LayoutGrid,
            exact: true,
        },
        {
            key: 'products',
            label: 'Produk',
            href: member.products.index(),
            icon: FolderGit2,
        },
        {
            key: 'orders',
            label: 'Pesanan',
            href: member.orders.index(),
            icon: ShoppingBag,
            badge: badges.pending_orders,
        },
        {
            key: 'updates',
            label: 'Update',
            href: member.updates.index(),
            icon: Package,
            badge: badges.unread_updates,
        },
    ];

    return (
        <DashboardMobileBottomNav
            items={items}
            menuBadgeCount={badges.answered_tickets ?? 0}
            ariaLabel="Navigasi utama mobile Dashboard Member"
        />
    );
}

export function AdminMobileBottomNav() {
    const { auth, admin_badges } = usePage<{
        auth?: { permissions?: string[] };
        admin_badges?: AdminBadges | null;
    }>().props;

    const permissions = new Set(
        Array.isArray(auth?.permissions) ? auth.permissions : [],
    );
    const badges: AdminBadges = admin_badges ?? {};

    const can = (permission: string): boolean => permissions.has(permission);

    const items: BottomNavItem[] = [];
    const shownBadgeKeys = new Set<AdminBadgeKey>();

    if (can('view-admin-dashboard')) {
        items.push({
            key: 'dashboard',
            label: 'Dashboard',
            href: admin.dashboard(),
            icon: LayoutDashboard,
            exact: true,
        });
    }

    const isContentOnlyStaff =
        can('manage-content') &&
        !can('manage-orders') &&
        !can('manage-tickets');

    if (isContentOnlyStaff) {
        items.push(
            {
                key: 'products',
                label: 'Produk',
                href: admin.products.index(),
                icon: FolderGit2,
            },
            {
                key: 'share-links',
                label: 'Link Promosi',
                href: admin.shareLinks.index(),
                icon: Link2,
            },
            {
                key: 'articles',
                label: 'Artikel',
                href: admin.articles.index(),
                icon: FileText,
            },
        );
    } else {
        if (can('manage-orders')) {
            items.push({
                key: 'orders',
                label: 'Pesanan',
                href: admin.orders.index(),
                icon: ShoppingCart,
                badge: badges.orders,
            });
            shownBadgeKeys.add('orders');
        }

        if (can('manage-tickets')) {
            items.push({
                key: 'tickets',
                label: 'Tiket',
                href: admin.tickets.index(),
                icon: LifeBuoy,
                badge: badges.tickets,
            });
            shownBadgeKeys.add('tickets');
        }

        if (items.length < 4 && can('manage-content')) {
            items.push({
                key: 'share-links',
                label: 'Link Promosi',
                href: admin.shareLinks.index(),
                icon: Link2,
            });
        } else if (items.length < 4 && can('manage-order-fulfillment')) {
            items.push({
                key: 'bookings',
                label: 'Jadwal',
                href: admin.bookings.index(),
                icon: CalendarClock,
                badge: badges.bookings,
            });
            shownBadgeKeys.add('bookings');
        } else if (items.length < 4 && can('view-admin-dashboard')) {
            items.push({
                key: 'analytics',
                label: 'Analitik',
                href: admin.analytics.index(),
                icon: BarChart3,
            });
        }
    }

    const hiddenMenuBadgeCount = ALL_ADMIN_BADGE_KEYS.reduce((total, key) => {
        if (shownBadgeKeys.has(key)) {
            return total;
        }

        return total + (badges[key] ?? 0);
    }, 0);

    return (
        <DashboardMobileBottomNav
            items={items.slice(0, 4)}
            menuBadgeCount={hiddenMenuBadgeCount}
            ariaLabel="Navigasi utama mobile Dashboard Admin"
        />
    );
}
