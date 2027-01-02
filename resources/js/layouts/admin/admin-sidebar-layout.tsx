import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/admin-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { AdminMobileBottomNav } from '@/components/dashboard-mobile-bottom-nav';
import { SidebarProvider } from '@/components/ui/sidebar';
import { useFlashToast } from '@/hooks/use-flash-toast';
import type { BreadcrumbItem } from '@/types';

export default function AdminSidebarLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    useFlashToast();
    const { maintenance_banner, payment_mode_warning } = usePage<any>().props;

    return (
        <SidebarProvider>
            <div className="relative flex h-dvh w-full overflow-hidden bg-zinc-50/60 dark:bg-[#081007]">
                {/* Background Ambient Glow */}
                <div className="from-primary/5 dark:from-primary/10 pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b to-transparent" />

                <AdminSidebar />
                <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
                    {Boolean(payment_mode_warning?.is_sandbox) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-300/80 bg-red-100/95 px-4 py-2 text-xs text-red-950 dark:border-red-900/60 dark:bg-red-950/75 dark:text-red-200">
                            <span className="font-medium">
                                <strong>Peringatan Pembayaran:</strong>{' '}
                                {payment_mode_warning.message}
                            </span>
                        </div>
                    )}
                    {Boolean(maintenance_banner?.active) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/70 bg-amber-100/90 px-4 py-2 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/70 dark:text-amber-200">
                            <span className="font-medium">
                                <strong>Toko Sedang Ditutup:</strong> Pengunjung
                                melihat halaman pemberitahuan sementara.
                            </span>
                            {maintenance_banner.settings_url && (
                                <Link
                                    href={maintenance_banner.settings_url}
                                    className="font-semibold underline underline-offset-4 hover:opacity-80"
                                >
                                    Kelola Status Toko
                                </Link>
                            )}
                        </div>
                    )}
                    <AppSidebarHeader breadcrumbs={breadcrumbs} />
                    <main className="flex-1 overflow-x-hidden overflow-y-auto">
                        <div className="mx-auto max-w-7xl space-y-6 p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-6 lg:p-8">
                            {children}
                        </div>
                    </main>
                </div>
                <AdminMobileBottomNav />
            </div>
        </SidebarProvider>
    );
}
