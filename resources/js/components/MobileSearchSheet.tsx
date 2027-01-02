import { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import { ArrowRight, Search, X } from 'lucide-react';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { getRegisteredIcon } from '@/lib/icon-registry';
import type { NavCategoryItem } from '@/types/home-content';

type SearchResults = {
    products: Array<{
        id: number;
        title: string;
        slug: string;
        cover_image: string | null;
        category_name: string | null;
        min_price: number | null;
    }>;
    articles: Array<{
        id: number;
        title: string;
        slug: string;
    }>;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    categories?: NavCategoryItem[];
    showCategories?: boolean;
};

export function MobileSearchSheet({
    open,
    onOpenChange,
    categories = [],
    showCategories = true,
}: Props) {
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<SearchResults>({
        products: [],
        articles: [],
    });
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            const focusTimer = window.setTimeout(() => {
                inputRef.current?.focus();
            }, 80);
            return () => window.clearTimeout(focusTimer);
        }
    }, [open]);

    useEffect(() => {
        const trimmed = query.trim();
        if (!open || trimmed.length < 2) {
            setResults({ products: [], articles: [] });
            setLoading(false);
            return;
        }

        const timer = window.setTimeout(async () => {
            setLoading(true);
            try {
                const res = await axios.get('/search/suggestions', {
                    params: { q: trimmed },
                });
                setResults({
                    products: res.data?.products || [],
                    articles: res.data?.articles || [],
                });
            } catch {
                // ignore transient lookup failures
            } finally {
                setLoading(false);
            }
        }, 250);

        return () => window.clearTimeout(timer);
    }, [query, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = query.trim();
        onOpenChange(false);
        router.get('/products', {
            search: trimmed || undefined,
        });
    };

    const trimmedQuery = query.trim();
    const hasResults =
        results.products.length > 0 || results.articles.length > 0;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="top"
                className="max-h-[90dvh] overflow-y-auto border-b border-zinc-200 bg-white px-4 pt-4 pb-5 sm:px-6 dark:border-white/10 dark:bg-[#0b130a]"
            >
                <SheetHeader className="mb-3 p-0 text-left">
                    <SheetTitle className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                        Cari Produk atau Artikel
                    </SheetTitle>
                </SheetHeader>

                <form
                    onSubmit={handleSubmit}
                    className="mx-auto flex w-full max-w-2xl items-center gap-2"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <input
                            ref={inputRef}
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Ketik nama template, worksheet, atau topik..."
                            aria-label="Cari produk atau artikel"
                            className="w-full rounded-full border border-zinc-200 bg-zinc-100/80 py-2.5 pr-9 pl-10 text-base text-zinc-900 transition-colors placeholder:text-zinc-400 focus:border-[#ED2144] focus:bg-white focus:outline-hidden sm:text-sm dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                        />
                        {query.length > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    setQuery('');
                                    inputRef.current?.focus();
                                }}
                                aria-label="Hapus kata kunci"
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#ED2144] px-4 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#d4193b] active:scale-95"
                    >
                        Cari
                    </button>
                </form>

                {/* Quick Categories when input is empty */}
                {trimmedQuery.length < 2 &&
                    showCategories &&
                    categories.length > 0 && (
                        <div className="mx-auto mt-4 w-full max-w-2xl">
                            <p className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase dark:text-[#8e9b8b]">
                                Jelajahi Kategori Produk
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {categories.map((cat) => {
                                    const CatIcon = getRegisteredIcon(
                                        cat.icon || 'folder-open',
                                    );
                                    return (
                                        <Link
                                            key={cat.id}
                                            href={`/products?category=${cat.slug}`}
                                            onClick={() => onOpenChange(false)}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#ED2144]/40 hover:bg-rose-50/60 hover:text-[#ED2144] dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:border-[#F85A89]/40 dark:hover:bg-[#1e281d] dark:hover:text-[#F85A89]"
                                        >
                                            <CatIcon className="h-3.5 w-3.5 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                            <span>{cat.name}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                {/* Live Suggestions */}
                {trimmedQuery.length >= 2 && (
                    <div className="mx-auto mt-3 max-h-[55dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200/80 bg-zinc-50/70 dark:border-white/10 dark:bg-[#141c13]">
                        {loading ? (
                            <p className="p-4 text-center text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                Mencari...
                            </p>
                        ) : !hasResults ? (
                            <p className="p-4 text-center text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                Tidak ada hasil untuk &ldquo;{trimmedQuery}
                                &rdquo;.
                            </p>
                        ) : (
                            <div className="divide-y divide-zinc-200/70 dark:divide-white/10">
                                {results.products.length > 0 && (
                                    <div className="p-2">
                                        <p className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase dark:text-[#8e9b8b]">
                                            Produk
                                        </p>
                                        {results.products.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={`/products/${item.slug}`}
                                                onClick={() =>
                                                    onOpenChange(false)
                                                }
                                                className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-xs transition-colors hover:bg-white dark:hover:bg-[#1e281d]"
                                            >
                                                <span className="truncate font-medium text-zinc-900 dark:text-[#f4f7f3]">
                                                    {item.title}
                                                </span>
                                                {item.min_price !== null && (
                                                    <span className="shrink-0 font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                                        Rp{' '}
                                                        {new Intl.NumberFormat(
                                                            'id-ID',
                                                        ).format(
                                                            item.min_price,
                                                        )}
                                                    </span>
                                                )}
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                {results.articles.length > 0 && (
                                    <div className="p-2">
                                        <p className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase dark:text-[#8e9b8b]">
                                            Artikel
                                        </p>
                                        {results.articles.map((art) => (
                                            <Link
                                                key={art.id}
                                                href={`/articles/${art.slug}`}
                                                onClick={() =>
                                                    onOpenChange(false)
                                                }
                                                className="block truncate rounded-xl px-2.5 py-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-white dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                            >
                                                {art.title}
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                <Link
                                    href={`/products?search=${encodeURIComponent(trimmedQuery)}`}
                                    onClick={() => onOpenChange(false)}
                                    className="flex items-center justify-center gap-1.5 bg-white px-3 py-2.5 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-zinc-100 dark:bg-[#1e281d]/70 dark:text-[#F85A89] dark:hover:bg-[#273425]"
                                >
                                    <span>Lihat semua hasil di Katalog</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        )}
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}
