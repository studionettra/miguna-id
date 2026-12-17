import { Link } from '@inertiajs/react';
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

const adminNavGroups: NavGroup[] = [
    {
        title: 'Utama',
        items: [
            {
                title: 'Dasbor',
                href: admin.dashboard(),
                icon: LayoutDashboard,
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
            },
            {
                title: 'Produk',
                href: admin.products.index(),
                icon: FolderGit2,
            },
            {
                title: 'Pembaruan Produk',
                href: admin.productUpdates.index(),
                icon: History,
            },
            {
                title: 'Kategori',
                href: admin.categories.index(),
                icon: Tags,
            },
            {
                title: 'Kupon Diskon',
                href: admin.coupons.index(),
                icon: Ticket,
            },
            {
                title: 'Paket Bundle',
                href: '/admin/bundles',
                icon: Layers,
            },
            {
                title: 'Ulasan Produk',
                href: '/admin/reviews',
                icon: Star,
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
            },
            {
                title: 'Halaman Legal',
                href: '/admin/legal-pages',
                icon: Scale,
            },
            {
                title: 'Artikel',
                href: admin.articles.index(),
                icon: FileText,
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
            },
            {
                title: 'Pengaturan Toko',
                href: admin.settings.index(),
                icon: Settings,
            },
            {
                title: 'Log & Peringatan',
                href: '/admin/operations',
                icon: ShieldAlert,
            },
        ],
    },
];

export function AdminSidebar() {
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
                <NavMain groups={adminNavGroups} />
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
