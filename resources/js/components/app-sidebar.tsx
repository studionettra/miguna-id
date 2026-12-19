import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    FolderGit2,
    Heart,
    LayoutGrid,
    LifeBuoy,
    Package,
    Palette,
    ShieldCheck,
    ShoppingCart,
    Store,
    User,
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
import { useWishlist } from '@/hooks/use-wishlist';
import { edit as editAppearance } from '@/routes/appearance';
import member from '@/routes/member';
import products from '@/routes/products';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavGroup } from '@/types/navigation';

export function AppSidebar() {
    const { cartItemCount, member_badges, site_settings } =
        usePage<any>().props;
    const { wishlistCount } = useWishlist();

    const memberNavGroups: NavGroup[] = [
        {
            title: 'Aktivitas Utama',
            items: [
                {
                    title: 'Dasbor',
                    href: member.dashboard(),
                    icon: LayoutGrid,
                },
                {
                    title: 'Produk Saya',
                    href: member.products.index(),
                    icon: FolderGit2,
                },
                {
                    title: 'Pembaruan Produk',
                    href: member.updates.index(),
                    icon: Package,
                    badge:
                        member_badges?.unread_updates > 0
                            ? member_badges.unread_updates
                            : undefined,
                },
            ],
        },
        {
            title: 'Transaksi & Belanja',
            items: [
                {
                    title: 'Riwayat Pesanan',
                    href: member.orders.index(),
                    icon: BookOpen,
                    badge:
                        member_badges?.pending_orders > 0
                            ? member_badges.pending_orders
                            : undefined,
                },
                {
                    title: 'Wishlist',
                    href: '/wishlist',
                    icon: Heart,
                    badge: wishlistCount > 0 ? wishlistCount : undefined,
                },
                {
                    title: 'Keranjang',
                    href: '/cart',
                    icon: ShoppingCart,
                    badge: cartItemCount > 0 ? cartItemCount : undefined,
                },
                {
                    title: 'Tiket Bantuan',
                    href: member.tickets.index(),
                    icon: LifeBuoy,
                    badge:
                        member_badges?.answered_tickets > 0
                            ? member_badges.answered_tickets
                            : undefined,
                },
            ],
        },
        {
            title: 'Pengaturan Akun',
            items: [
                {
                    title: 'Profil & Akun',
                    href: editProfile(),
                    icon: User,
                },
                {
                    title: 'Keamanan & Kata Sandi',
                    href: editSecurity(),
                    icon: ShieldCheck,
                },
                {
                    title: 'Tampilan',
                    href: editAppearance(),
                    icon: Palette,
                },
            ],
        },
    ];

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
                            tooltip="Dasbor Member"
                            className="h-10 px-2 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! hover:bg-transparent active:bg-transparent"
                        >
                            <Link
                                href={member.dashboard()}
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

            <SidebarContent className="no-scrollbar px-2 py-2">
                <NavMain groups={memberNavGroups} />
            </SidebarContent>

            <SidebarFooter className="border-border/60 border-t p-2 dark:border-white/10">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip="Katalog Toko"
                            className="h-9 rounded-lg px-3 text-xs font-medium text-zinc-500 transition-colors group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:px-0! hover:bg-zinc-100 hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                        >
                            <Link
                                href={products.index()}
                                className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center"
                            >
                                <Store className="size-4 shrink-0" />
                                <span className="truncate group-data-[collapsible=icon]:hidden">
                                    Katalog Toko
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
