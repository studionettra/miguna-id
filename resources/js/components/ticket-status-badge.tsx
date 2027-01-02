import { cn } from '@/lib/utils';

type TicketStatusConfig = {
    label: string;
    badgeClass: string;
    dotClass?: string;
};

const TICKET_STATUS_MAP: Record<string, TicketStatusConfig> = {
    open: {
        label: 'Menunggu Balasan',
        badgeClass:
            'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400',
        dotClass: 'bg-amber-500',
    },
    answered: {
        label: 'Sudah Dibalas',
        badgeClass:
            'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
    },
    closed: {
        label: 'Selesai',
        badgeClass: 'border-border bg-muted text-muted-foreground',
    },
};

export function getTicketStatusLabel(status: string): string {
    return TICKET_STATUS_MAP[status]?.label ?? status;
}

export function TicketStatusBadge({
    status,
    className,
}: {
    status: string;
    className?: string;
}) {
    const config = TICKET_STATUS_MAP[status] ?? {
        label: status,
        badgeClass: 'border-border bg-muted text-muted-foreground',
    };

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                config.badgeClass,
                className,
            )}
        >
            {config.dotClass && (
                <span
                    className={cn('size-1.5 rounded-full', config.dotClass)}
                />
            )}
            {config.label}
        </span>
    );
}
