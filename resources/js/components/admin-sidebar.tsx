import { Link, usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import {
    LayoutDashboard,
    BarChart3,
    BookOpen,
    CalendarClock,
    FileText,
    FolderGit2,
    Tags,
    Users,
    Settings,
    ShoppingCart,
    Ticket,
    History,
    Store,
    Star,
    Layers,
    ShieldAlert,
    LayoutTemplate,
    Scale,
    UserCog,
    HelpCircle,
    LifeBuoy,
    Link2,
    Megaphone,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import BrandLogo from '@/components/brand-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import admin from '@/routes/admin';
import { home } from '@/routes';
import type { NavGroup } from '@/types/navigation';

type AdminBadgeKey =
    | 'orders'
    | 'bookings'
    | 'tickets'
    | 'questions'
    | 'reviews'
    | 'operations';

type AdminBadges = Partial<Record<AdminBadgeKey, number>>;

type PermissionedNavItem = NavGroup['items'][number] & {
    permission?: string;
    badgeKey?: AdminBadgeKey;
};

type PermissionedNavGroup = {
    title: string;
    items: PermissionedNavItem[];
};

const adminNavGroups: PermissionedNavGroup[] = [
    {
        title: 'Utama',
        items: [
            {
                title: 'Dashboard',
                href: admin.dashboard(),
                icon: LayoutDashboard,
                permission: 'view-admin-dashboard',
                exact: true,
            },
            {
                title: 'Laporan & Analitik',
                href: '/admin/analytics',
                icon: BarChart3,
                permission: 'view-admin-dashboard',
            },
        ],
    },
    {
        title: 'Penjualan',
        items: [
            {
                title: 'Pesanan',
                href: admin.orders.index(),
                icon: ShoppingCart,
                permission: 'manage-orders',
                badgeKey: 'orders',
            },
            {
                title: 'Jadwal Layanan',
                href: '/admin/bookings',
                icon: CalendarClock,
                permission: 'manage-order-fulfillment',
                badgeKey: 'bookings',
            },
        ],
    },
    {
        title: 'Pelanggan & Bantuan',
        items: [
            {
                title: 'Data Member',
                href: admin.members.index(),
                icon: Users,
                permission: 'manage-members',
            },
            {
                title: 'Tiket Bantuan',
                href: admin.tickets.index(),
                icon: LifeBuoy,
                permission: 'manage-tickets',
                badgeKey: 'tickets',
            },
            {
                title: 'Tanya Jawab',
                href: admin.questions.index(),
                icon: HelpCircle,
                permission: 'manage-reviews',
                badgeKey: 'questions',
            },
            {
                title: 'Ulasan Produk',
                href: admin.reviews.index(),
                icon: Star,
                permission: 'manage-reviews',
                badgeKey: 'reviews',
            },
        ],
    },
    {
        title: 'Katalog Produk',
        items: [
            {
                title: 'Produk',
                href: admin.products.index(),
                icon: FolderGit2,
                permission: 'manage-content',
            },
            {
                title: 'Pembaruan Produk',
                href: admin.productUpdates.index(),
                icon: History,
                permission: 'manage-content',
            },
            {
                title: 'Panduan Produk',
                href: admin.guides.index(),
                icon: BookOpen,
                permission: 'manage-content',
            },
            {
                title: 'Kategori',
                href: admin.categories.index(),
                icon: Tags,
                permission: 'manage-content',
            },
            {
                title: 'Bundle',
                href: admin.bundles.index(),
                icon: Layers,
                permission: 'manage-content',
            },
        ],
    },
    {
        title: 'Pemasaran & Konten',
        items: [
            {
                title: 'Kupon Diskon',
                href: admin.coupons.index(),
                icon: Ticket,
                permission: 'manage-content',
            },
            {
                title: 'Broadcast Promo',
                href: admin.campaigns.index(),
                icon: Megaphone,
                permission: 'manage-content',
            },
            {
                title: 'Link Share',
                href: '/admin/share-links',
                icon: Link2,
                permission: 'manage-content',
            },
            {
                title: 'Artikel',
                href: admin.articles.index(),
                icon: FileText,
                permission: 'manage-content',
            },
            {
                title: 'Konten Beranda',
                href: admin.homeContent.index(),
                icon: LayoutTemplate,
                permission: 'manage-content',
            },
            {
                title: 'Halaman Legal',
                href: admin.legalPages.index(),
                icon: Scale,
                permission: 'manage-content',
            },
        ],
    },
    {
        title: 'Sistem & Pengaturan',
        items: [
            {
                title: 'Pengaturan Toko',
                href: admin.settings.index(),
                icon: Settings,
                permission: 'manage-settings',
            },
            {
                title: 'Manajemen Staf',
                href: admin.staff.index(),
                icon: UserCog,
                permission: 'manage-settings',
            },
            {
                title: 'Log & Peringatan',
                href: admin.operations.index(),
                icon: ShieldAlert,
                permission: 'manage-operations',
                badgeKey: 'operations',
            },
        ],
    },
];

function formatBadgeCount(count?: number): string | number | undefined {
    if (!count || count <= 0) {
        return undefined;
    }

    return count > 99 ? '99+' : count;
}

export function AdminSidebar() {
    const page = usePage<{
        auth?: { permissions?: string[] };
        admin_badges?: AdminBadges | null;
        site_settings?: {
            site_name?: string | null;
            logo_url?: string | null;
        };
    }>();
    const { auth, admin_badges, site_settings } = page.props;
    const contentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = contentRef.current;
        if (!container) {
            return;
        }

        const activeItem = container.querySelector<HTMLElement>(
            '[data-active="true"]',
        );
        if (activeItem) {
            activeItem.scrollIntoView({
                block: 'nearest',
                inline: 'nearest',
            });
        }
    }, [page.url]);
    const permissions: string[] = Array.isArray(auth?.permissions)
        ? auth.permissions
        : [];
    const badges: AdminBadges = admin_badges ?? {};

    const visibleGroups: NavGroup[] = adminNavGroups
        .map((group) => ({
            title: group.title,
            items: group.items
                .filter(
                    (item) =>
                        !item.permission ||
                        permissions.includes(item.permission),
                )
                .map(({ badgeKey, ...item }) => ({
                    ...item,
                    badge: badgeKey
                        ? formatBadgeCount(badges[badgeKey])
                        : item.badge,
                })),
        }))
        .filter((group) => group.items.length > 0);
    return (
        <Sidebar
            collapsible="icon"
            variant="sidebar"
            className="border-border/60 border-r bg-white dark:border-white/10 dark:bg-[#0b130a]"
        >
            <SidebarHeader className="border-border/60 flex h-14 shrink-0 justify-center border-b px-3 py-0 group-data-[collapsible=icon]:px-2 dark:border-white/10">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip="Dashboard Admin"
                            className="h-10 px-2 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! hover:bg-transparent active:bg-transparent"
                        >
                            <Link
                                href={admin.dashboard()}
                                prefetch
                                className="flex items-center group-data-[collapsible=icon]:justify-center"
                            >
                                <BrandLogo
                                    logoUrl={site_settings?.logo_url}
                                    siteName={site_settings?.site_name}
                                    className="h-7 w-auto group-data-[collapsible=icon]:hidden"
                                />
                                <AppLogoIcon className="hidden size-7 shrink-0 object-contain group-data-[collapsible=icon]:block" />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent ref={contentRef} className="no-scrollbar px-2 py-2">
                <NavMain groups={visibleGroups} />
            </SidebarContent>

            <SidebarFooter className="border-border/60 border-t p-2 dark:border-white/10">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip="Lihat Toko"
                            className="h-9 rounded-lg px-3 text-xs font-medium text-zinc-500 transition-colors group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:px-0! hover:bg-zinc-100 hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                        >
                            <Link
                                href={home()}
                                className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center"
                            >
                                <Store className="size-4 shrink-0" />
                                <span className="truncate group-data-[collapsible=icon]:hidden">
                                    Lihat Toko
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
