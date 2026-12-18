import { Link } from '@inertiajs/react';

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

interface AdminPaginationProps {
    links?: PaginationLink[];
    preserveScroll?: boolean;
    activeClassName?: string;
    linkClassName?: string;
    inactiveClassName?: string;
    disabledClassName?: string;
    className?: string;
}

export function AdminPagination({
    links,
    preserveScroll = true,
    activeClassName = 'bg-primary text-primary-foreground font-semibold shadow-2xs',
    linkClassName = 'rounded-lg px-3 py-1.5 transition-colors',
    inactiveClassName = 'text-muted-foreground hover:bg-accent',
    disabledClassName = 'cursor-not-allowed rounded-lg px-3 py-1.5 text-zinc-300 opacity-50 dark:text-zinc-600',
    className = 'flex flex-wrap items-center justify-center gap-1 text-sm font-medium',
}: AdminPaginationProps) {
    if (!links || links.length <= 3) {
        return null;
    }

    return (
        <div className={className}>
            {links.map((link, idx) => {
                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            aria-disabled="true"
                            className={disabledClassName}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll={preserveScroll}
                        className={`${linkClassName} ${
                            link.active ? activeClassName : inactiveClassName
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                );
            })}
        </div>
    );
}
