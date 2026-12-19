import { useCallback, useEffect, useRef, useState } from 'react';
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
    const scrollRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollState = useCallback(() => {
        const el = scrollRef.current;
        if (!el) {
            return;
        }

        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    }, []);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) {
            return;
        }

        updateScrollState();

        const handleScroll = () => updateScrollState();
        el.addEventListener('scroll', handleScroll, { passive: true });

        const resizeObserver = new ResizeObserver(updateScrollState);
        resizeObserver.observe(el);

        return () => {
            el.removeEventListener('scroll', handleScroll);
            resizeObserver.disconnect();
        };
    }, [tabs.length, updateScrollState]);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) {
            return;
        }

        const activeButton = el.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]',
        );
        if (activeButton) {
            activeButton.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center',
            });
        }
    }, [activeTab]);

    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
        const el = scrollRef.current;
        if (!el || el.scrollWidth <= el.clientWidth) {
            return;
        }

        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            const atLeft = el.scrollLeft <= 0 && e.deltaY < 0;
            const atRight =
                el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 &&
                e.deltaY > 0;

            if (!atLeft && !atRight) {
                el.scrollLeft += e.deltaY;
                e.preventDefault();
            }
        }
    };

    return (
        <div
            className={cn(
                'border-border bg-card relative overflow-hidden rounded-2xl border shadow-2xs',
                className,
            )}
        >
            <div
                ref={scrollRef}
                role="tablist"
                aria-label={ariaLabel}
                onWheel={handleWheel}
                className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto scroll-smooth p-1.5"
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
                                'relative inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors',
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

            {canScrollLeft && (
                <div
                    aria-hidden="true"
                    className="from-card via-card/80 pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r to-transparent"
                />
            )}
            {canScrollRight && (
                <div
                    aria-hidden="true"
                    className="from-card via-card/80 pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l to-transparent"
                />
            )}
        </div>
    );
}
