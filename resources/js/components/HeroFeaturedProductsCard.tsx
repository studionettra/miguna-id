import { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Circle,
    ExternalLink,
    Layers,
} from 'lucide-react';
import type {
    HeroMockupFeaturedProductsConfig,
    ResolvedHeroFeaturedProductItem,
} from '@/types/home-content';

type Props = {
    config: HeroMockupFeaturedProductsConfig;
    items: ResolvedHeroFeaturedProductItem[];
};

function formatPriceLabel(price: number | null): string {
    if (price === null) {
        return 'Lihat Paket';
    }
    if (price <= 0) {
        return 'Gratis';
    }
    return `Mulai Rp ${new Intl.NumberFormat('id-ID').format(price)}`;
}

export function HeroFeaturedProductsCard({ config, items }: Props) {
    const [activeIndex, setActiveIndex] = useState(0);
    const safeIndex = activeIndex < items.length ? activeIndex : 0;
    const activeItem = items[safeIndex];

    if (!activeItem) {
        return null;
    }

    return (
        <div className="bg-gradient-to-br from-zinc-50 to-white p-4 sm:p-6 dark:from-[#141c13] dark:to-[#0d150b]">
            {/* Card Header */}
            <div className="mb-4 flex items-center justify-between gap-2.5 border-b border-zinc-200/80 pb-3.5 sm:gap-3 sm:pb-4 dark:border-white/10">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100/80 text-[#ED2144] dark:bg-[#ED2144]/15 dark:text-[#F85A89]">
                        <Layers className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="truncate text-xs font-extrabold tracking-wider text-[#313A2E] uppercase dark:text-[#f4f7f3]">
                            {config.card_title}
                        </h3>
                        <p className="truncate text-[11px] text-zinc-500 dark:text-[#a1ae9e]">
                            {config.card_subtitle}
                        </p>
                    </div>
                </div>
                <span className="shrink-0 rounded-full bg-rose-100/80 px-2.5 py-0.5 text-[11px] font-bold text-[#ED2144] dark:bg-[#ED2144]/15 dark:text-[#F85A89]">
                    {config.card_badge}
                </span>
            </div>

            {/* 1–3 Product Selector Tabs */}
            <div
                role="tablist"
                aria-label={config.card_title}
                className="mb-4 space-y-2"
            >
                {items.map((item, idx) => {
                    const isSelected = idx === safeIndex;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            id={`hero-featured-tab-${idx}`}
                            aria-selected={isSelected}
                            aria-controls="hero-featured-panel"
                            onClick={() => setActiveIndex(idx)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99] ${
                                isSelected
                                    ? 'border-[#ED2144] bg-rose-50/70 shadow-2xs dark:border-[#F85A89]/70 dark:bg-[#ED2144]/10'
                                    : 'border-zinc-200/80 bg-white hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:bg-[#1e281d]/70 dark:hover:border-white/20 dark:hover:bg-[#1e281d]'
                            }`}
                        >
                            <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                    {idx + 1}. {item.tab_title}
                                </div>
                                <div className="truncate text-[11px] text-zinc-500 dark:text-[#a1ae9e]">
                                    {item.tab_subtitle}
                                </div>
                            </div>
                            {isSelected ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                            ) : (
                                <Circle className="h-4 w-4 shrink-0 text-zinc-300 dark:text-white/20" />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Active Product Preview Panel */}
            <div
                id="hero-featured-panel"
                role="tabpanel"
                aria-labelledby={`hero-featured-tab-${safeIndex}`}
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-white dark:border-white/10 dark:bg-[#081007]"
            >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[10px] font-semibold tracking-wider text-[#F85A89] uppercase">
                        {activeItem.category_name}
                    </span>
                    <span className="shrink-0 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {activeItem.variations_count > 1
                            ? `${activeItem.variations_count} Pilihan Paket`
                            : 'Langsung Pakai'}
                    </span>
                </div>

                <div className="mb-1 line-clamp-1 text-sm font-bold text-white">
                    {activeItem.title}
                </div>

                <p className="mb-3.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-zinc-300">
                    {activeItem.description ||
                        'Produk digital siap pakai. Link langsung terbuka setelah pembayaran lunas.'}
                </p>

                <div className="flex flex-col gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm font-extrabold text-white sm:text-base">
                        {formatPriceLabel(activeItem.min_price)}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {activeItem.demo_url && (
                            <a
                                href={activeItem.demo_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap text-zinc-200 transition-colors hover:bg-white/15 active:scale-[0.98] sm:flex-initial sm:py-1.5"
                            >
                                <span>{config.demo_label || 'Lihat Demo'}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                        )}
                        <Link
                            href={activeItem.href}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#ED2144] px-3 py-2 text-[11px] font-semibold whitespace-nowrap text-white transition-all hover:bg-[#d4193b] active:scale-[0.98] sm:flex-initial sm:py-1.5"
                        >
                            <span>{config.cta_label || 'Lihat Produk'}</span>
                            <ArrowRight className="h-3 w-3 shrink-0" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
