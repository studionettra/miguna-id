import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { AppVariant } from '@/types';

type Props = {
    children: ReactNode;
    variant?: AppVariant;
};

export function AppShell({ children, variant = 'sidebar' }: Props) {
    const isOpen = usePage().props.sidebarOpen;

    if (variant === 'header') {
        return <div className="flex min-h-dvh w-full flex-col">{children}</div>;
    }

    return (
        <SidebarProvider defaultOpen={isOpen}>
            <div className="relative flex h-dvh w-full overflow-hidden bg-zinc-50/60 dark:bg-[#081007]">
                {/* Background Ambient Glow */}
                <div className="from-primary/5 dark:from-primary/10 pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b to-transparent" />
                {children}
            </div>
        </SidebarProvider>
    );
}
