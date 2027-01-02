import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PageHeader({
    title,
    description,
    badge,
    children,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    badge?: ReactNode;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col gap-4 pb-2 md:flex-row md:items-center md:justify-between',
                className,
            )}
        >
            <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-foreground text-2xl font-bold tracking-tight break-words sm:text-3xl">
                        {title}
                    </h1>
                    {badge && (
                        <div className="inline-flex shrink-0 items-center">
                            {typeof badge === 'string' ? (
                                <span className="bg-primary/10 text-primary inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                    {badge}
                                </span>
                            ) : (
                                badge
                            )}
                        </div>
                    )}
                </div>
                {description && (
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        {description}
                    </p>
                )}
            </div>
            {children && (
                <div className="flex min-w-0 flex-wrap items-center gap-2.5 md:justify-end">
                    {children}
                </div>
            )}
        </div>
    );
}
