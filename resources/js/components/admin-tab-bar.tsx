import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminTabItem<T extends string = string> {
    key: T;
    label: string;
    icon: LucideIcon;
    hasError?: boolean;
    badge?: string | number;
}

interface AdminTabBarProps<T extends string = string> {
    tabs: AdminTabItem<T>[];
    activeTab: T;
    onChange: (key: T) => void;
    ariaLabel?: string;
    className?: string;
}

export function AdminTabBar<T extends string = string>({
    tabs,
    activeTab,
    onChange,
    ariaLabel = 'Navigasi tab',
    className,
}: AdminTabBarProps<T>) {
    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={cn(
                'border-border bg-card flex flex-wrap items-center gap-1.5 rounded-2xl border p-1.5 shadow-2xs',
                className,
            )}
        >
            {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;

                return (
                    <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.key)}
                        className={cn(
                            'relative inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors',
                            isActive
                                ? 'bg-primary text-primary-foreground shadow-2xs'
                                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                        )}
                    >
                        <Icon className="size-3.5 shrink-0" />
                        <span>{tab.label}</span>
                        {tab.badge !== undefined && (
                            <span
                                className={cn(
                                    'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                                    isActive
                                        ? 'bg-primary-foreground/20 text-primary-foreground'
                                        : 'bg-muted text-muted-foreground',
                                )}
                            >
                                {tab.badge}
                            </span>
                        )}
                        {tab.hasError && (
                            <span
                                aria-label="Terdapat kesalahan validasi"
                                className={cn(
                                    'size-2 shrink-0 rounded-full',
                                    isActive
                                        ? 'bg-primary-foreground'
                                        : 'bg-destructive',
                                )}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
