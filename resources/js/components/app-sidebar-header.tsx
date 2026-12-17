import { Link } from '@inertiajs/react';
import { Store } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { ThemeToggle } from '@/components/theme-toggle';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { home } from '@/routes';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="border-border/60 sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-white/80 px-4 backdrop-blur-md transition-[width,height] ease-linear lg:px-6 dark:border-white/10 dark:bg-[#0a1209]/85">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <SidebarTrigger className="size-8 shrink-0 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]" />
                <div className="hidden h-4 w-px shrink-0 bg-zinc-200 sm:block dark:bg-white/10" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <Link
                    href={home()}
                    className="border-border/60 inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-lg border bg-white text-xs font-medium text-zinc-600 shadow-2xs transition-colors hover:bg-zinc-100 hover:text-zinc-900 sm:w-auto sm:px-3 dark:border-white/10 dark:bg-[#141c13] dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                    title="Buka Website Toko"
                    aria-label="Lihat Toko"
                >
                    <Store className="size-3.5 shrink-0 text-zinc-500 dark:text-[#a1ae9e]" />
                    <span className="hidden whitespace-nowrap sm:inline">
                        Lihat Toko
                    </span>
                </Link>
                <ThemeToggle />
            </div>
        </header>
    );
}
