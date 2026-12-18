import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/admin-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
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

    return (
        <SidebarProvider>
            <div className="relative flex h-dvh w-full overflow-hidden bg-zinc-50/60 dark:bg-[#081007]">
                {/* Background Ambient Glow */}
                <div className="from-primary/5 dark:from-primary/10 pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b to-transparent" />

                <AdminSidebar />
                <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
                    <AppSidebarHeader breadcrumbs={breadcrumbs} />
                    <main className="flex-1 overflow-x-hidden overflow-y-auto">
                        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </SidebarProvider>
    );
}
