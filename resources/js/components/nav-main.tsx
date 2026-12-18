import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import type { NavGroup, NavItem } from '@/types/navigation';

function resolvePath(href: NavItem['href']): string {
    const raw = toUrl(href);

    if (!raw.startsWith('http')) {
        return raw.split('?')[0].replace(/\/+$/, '') || '/';
    }

    try {
        return new URL(raw).pathname.replace(/\/+$/, '') || '/';
    } catch {
        return raw;
    }
}

export function NavMain({
    items,
    groups,
}: {
    items?: NavItem[];
    groups?: NavGroup[];
}) {
    const { currentUrl, isCurrentUrl } = useCurrentUrl();
    const normalizedCurrentUrl = currentUrl.replace(/\/+$/, '') || '/';

    const isItemActive = (item: NavItem): boolean => {
        if (item.isActive !== undefined) {
            return item.isActive;
        }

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

    // Normalise to groups array
    const navGroups: NavGroup[] = groups || (items ? [{ items }] : []);

    return (
        <div className="flex flex-col gap-1 py-1">
            {navGroups.map((group, groupIdx) => (
                <SidebarGroup
                    key={group.title || groupIdx}
                    className="px-2 py-1 group-data-[collapsible=icon]:px-0"
                >
                    {group.title && (
                        <SidebarGroupLabel className="text-muted-foreground my-1 px-3 text-[10px] font-semibold tracking-wider uppercase group-data-[collapsible=icon]:my-0 dark:text-[#8e9b8b]">
                            {group.title}
                        </SidebarGroupLabel>
                    )}
                    <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
                        {group.items.map((item) => {
                            const active = isItemActive(item);
                            return (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={{ children: item.title }}
                                        className={`group relative h-9 rounded-lg px-3 text-sm transition-all duration-150 group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:px-0! ${
                                            active
                                                ? 'bg-primary/10 text-primary dark:bg-primary/15 font-semibold dark:text-[#F85A89]'
                                                : 'font-medium text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-900 dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]'
                                        }`}
                                    >
                                        <Link
                                            href={item.href}
                                            prefetch
                                            className="flex w-full items-center justify-between group-data-[collapsible=icon]:justify-center"
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5 group-data-[collapsible=icon]:gap-0">
                                                {item.icon && (
                                                    <item.icon
                                                        className={`size-4 shrink-0 transition-colors ${
                                                            active
                                                                ? 'text-primary dark:text-[#F85A89]'
                                                                : 'text-zinc-400 group-hover:text-zinc-700 dark:text-[#8e9b8b] dark:group-hover:text-[#f4f7f3]'
                                                        }`}
                                                    />
                                                )}
                                                <span className="truncate group-data-[collapsible=icon]:hidden">
                                                    {item.title}
                                                </span>
                                            </div>
                                            {item.badge !== undefined && (
                                                <span
                                                    className={`inline-flex shrink-0 items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-bold group-data-[collapsible=icon]:hidden ${
                                                        active
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-zinc-100 text-zinc-700 dark:bg-[#273425] dark:text-[#f4f7f3]'
                                                    }`}
                                                >
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </div>
    );
}
