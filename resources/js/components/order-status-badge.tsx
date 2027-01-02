import { cn } from '@/lib/utils';

type OrderStatusConfig = {
    label: string;
    badgeClass: string;
    dotClass?: string;
};

const STATUS_MAP: Record<string, OrderStatusConfig> = {
    paid: {
        label: 'Lunas',
        badgeClass:
            'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
    },
    pending: {
        label: 'Menunggu Bayar',
        badgeClass:
            'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400',
        dotClass: 'bg-amber-500',
    },
    failed: {
        label: 'Gagal',
        badgeClass:
            'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400',
        dotClass: 'bg-rose-500',
    },
    expired: {
        label: 'Kedaluwarsa',
        badgeClass:
            'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800/40 dark:bg-orange-950/40 dark:text-orange-400',
        dotClass: 'bg-orange-500',
    },
    cancelled: {
        label: 'Dibatalkan',
        badgeClass: 'border-border bg-muted text-muted-foreground',
    },
    refunded: {
        label: 'Refund',
        badgeClass:
            'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800/40 dark:bg-purple-950/40 dark:text-purple-300',
        dotClass: 'bg-purple-500',
    },
};

export function getOrderStatusLabel(status: string): string {
    return STATUS_MAP[status]?.label ?? status;
}

export function OrderStatusBadge({
    status,
    className,
}: {
    status: string;
    className?: string;
}) {
    const config = STATUS_MAP[status] ?? {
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
