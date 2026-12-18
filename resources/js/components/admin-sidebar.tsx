import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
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

type PermissionedNavItem = NavGroup['items'][number] & {
    permission?: string;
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
                title: 'Dasbor',
                href: admin.dashboard(),
                icon: LayoutDashboard,
                permission: 'view-admin-dashboard',
            },
        ],
    },
    {
        title: 'Toko & Transaksi',
        items: [
            {
                title: 'Pesanan',
                href: admin.orders.index(),
                icon: ShoppingCart,
                permission: 'manage-orders',
            },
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
                title: 'Kategori',
                href: admin.categories.index(),
                icon: Tags,
                permission: 'manage-content',
            },
            {
                title: 'Kupon Diskon',
                href: admin.coupons.index(),
                icon: Ticket,
                permission: 'manage-content',
            },
            {
                title: 'Paket Bundle',
                href: '/admin/bundles',
                icon: Layers,
                permission: 'manage-content',
            },
            {
                title: 'Ulasan Produk',
                href: '/admin/reviews',
                icon: Star,
                permission: 'manage-reviews',
            },
            {
                title: 'Tanya Jawab (Q&A)',
                href: '/admin/questions',
                icon: HelpCircle,
                permission: 'manage-reviews',
            },
            {
                title: 'Tiket Bantuan',
                href: '/admin/tickets',
                icon: LifeBuoy,
                permission: 'manage-orders',
            },
        ],
    },
    {
        title: 'Konten & Pemasaran',
        items: [
            {
                title: 'Konten Beranda',
                href: '/admin/home-content',
                icon: LayoutTemplate,
                permission: 'manage-content',
            },
            {
                title: 'Halaman Legal',
                href: '/admin/legal-pages',
                icon: Scale,
                permission: 'manage-content',
            },
            {
                title: 'Artikel',
                href: admin.articles.index(),
                icon: FileText,
                permission: 'manage-content',
            },
            {
                title: 'Broadcast Promo',
                href: '/admin/campaigns',
                icon: Megaphone,
                permission: 'manage-content',
            },
        ],
    },
    {
        title: 'Pengguna & Sistem',
        items: [
            {
                title: 'Data Member',
                href: admin.members.index(),
                icon: Users,
                permission: 'manage-members',
            },
            {
                title: 'Manajemen Staf',
                href: '/admin/staff',
                icon: UserCog,
                permission: 'manage-settings',
            },
            {
                title: 'Pengaturan Toko',
                href: admin.settings.index(),
                icon: Settings,
                permission: 'manage-settings',
            },
            {
                title: 'Log & Peringatan',
                href: '/admin/operations',
                icon: ShieldAlert,
                permission: 'manage-operations',
            },
        ],
    },
];

export function AdminSidebar() {
    const { auth } = usePage<any>().props;
    const permissions: string[] = Array.isArray(auth?.permissions)
        ? auth.permissions
        : [];
    const visibleGroups: NavGroup[] = adminNavGroups
        .map((group) => ({
            title: group.title,
            items: group.items.filter(
                (item) =>
                    !item.permission ||
                    permissions.length === 0 ||
                    permissions.includes(item.permission),
            ),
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
                            tooltip="Dasbor Admin"
                            className="h-10 px-2 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! hover:bg-transparent active:bg-transparent"
                        >
                            <Link
                                href={admin.dashboard()}
                                prefetch
                                className="flex items-center group-data-[collapsible=icon]:justify-center"
                            >
                                <BrandLogo className="h-7 w-auto group-data-[collapsible=icon]:hidden" />
                                <AppLogoIcon className="hidden size-7 shrink-0 object-contain group-data-[collapsible=icon]:block" />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="no-scrollbar px-2 py-2">
                <NavMain groups={visibleGroups} />
            </SidebarContent>

            <SidebarFooter className="border-border/60 border-t p-2 dark:border-white/10">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip="Lihat Toko Publik"
                            className="h-9 rounded-lg px-3 text-xs font-medium text-zinc-500 transition-colors group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:px-0! hover:bg-zinc-100 hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                        >
                            <Link
                                href={home()}
                                className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center"
                            >
                                <Store className="size-4 shrink-0" />
                                <span className="truncate group-data-[collapsible=icon]:hidden">
                                    Lihat Toko Publik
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
