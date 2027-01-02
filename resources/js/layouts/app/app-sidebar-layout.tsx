import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { MemberMobileBottomNav } from '@/components/dashboard-mobile-bottom-nav';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <main className="flex-1 overflow-x-hidden overflow-y-auto">
                    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-6 lg:p-8">
                        {children}
                    </div>
                </main>
            </div>
            <MemberMobileBottomNav />
        </AppShell>
    );
}
