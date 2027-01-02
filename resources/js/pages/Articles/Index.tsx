import { Head, Link, router } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import { ArrowRight, FileText, Search, X } from 'lucide-react';
import { useState } from 'react';
import { formatDateLong } from '@/lib/date';

interface Author {
    id: number;
    name: string;
}

interface Category {
    id: number;
    name: string;
    slug: string;
}

interface Article {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    cover_image: string | null;
    published_at: string;
    author: Author | null;
    category: Category | null;
}

interface Pagination {
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: Array<{ url: string | null; label: string; active: boolean }>;
}

export default function ArticleIndex({
    articles,
    categories = [],
    filters = { search: '', category: '' },
    meta,
}: {
    articles: { data: Article[] } & Pagination;
    categories?: Category[];
    filters?: { search?: string; category?: string };
    meta?: any;
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [category, setCategory] = useState(filters.category || '');

    const applyFilters = (nextSearch: string, nextCategory: string) => {
        router.get(
            '/articles',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextCategory ? { category: nextCategory } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters(search, category);
    };

    const handleReset = () => {
        setSearch('');
        setCategory('');
        applyFilters('', '');
    };

    const hasActiveFilters = Boolean(filters.search || filters.category);

    return (
        <GuestLayout>
            <Head>
                <title>{meta?.title || 'Panduan & Artikel'}</title>
                <meta
                    name="description"
                    content={
                        meta?.description ||
                        'Panduan praktis, tips, dan inspirasi seputar penggunaan produk digital.'
                    }
                />
            </Head>

            <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 md:pt-12 md:pb-20 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end dark:border-white/10">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] ring-1 ring-rose-600/20 ring-inset dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <FileText className="h-3.5 w-3.5" />
                            <span>Panduan &amp; Tips</span>
                        </div>
                        <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl dark:text-white">
                            Panduan &amp; Artikel
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                            Panduan praktis, tips, dan inspirasi seputar
                            penggunaan produk digital.
                        </p>
                    </div>
                    <Link
                        href="/products"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                    >
                        Lihat Katalog Produk &rarr;
                    </Link>
                </div>

                {/* Search & Category Filter */}
                <div className="mb-8 space-y-4">
                    <form
                        onSubmit={handleSubmit}
                        className="flex max-w-2xl flex-col gap-2.5 sm:flex-row"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari judul atau topik artikel..."
                                aria-label="Cari artikel"
                                className="w-full rounded-full border border-zinc-200 bg-white py-2.5 pr-4 pl-10 text-base text-zinc-900 placeholder-zinc-400 transition-colors focus:border-[#ED2144] focus:ring-2 focus:ring-[#ED2144]/20 focus:outline-none sm:text-sm dark:border-white/10 dark:bg-[#141c13] dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                className="inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 sm:w-auto dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                            >
                                Cari
                            </button>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/15 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                                >
                                    <X className="h-4 w-4" />
                                    Reset
                                </button>
                            )}
                        </div>
                    </form>

                    {categories.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setCategory('');
                                    applyFilters(search, '');
                                }}
                                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    !category
                                        ? 'bg-zinc-900 text-white shadow-xs dark:bg-[#f4f7f3] dark:text-[#081007]'
                                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:border dark:border-white/10 dark:bg-[#1e281d] dark:text-[#a1ae9e] dark:hover:bg-[#273425] dark:hover:text-[#f4f7f3]'
                                }`}
                            >
                                Semua Topik
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => {
                                        setCategory(cat.slug);
                                        applyFilters(search, cat.slug);
                                    }}
                                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                        category === cat.slug
                                            ? 'bg-[#ED2144] text-white shadow-xs'
                                            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:border dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]'
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {articles.data.length === 0 ? (
                    <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-zinc-300 bg-white p-8 py-20 text-center dark:border-white/15 dark:bg-[#141c13]">
                        <p className="mb-4 text-base text-zinc-600 dark:text-[#a1ae9e]">
                            {hasActiveFilters
                                ? 'Tidak ada artikel yang cocok dengan pencarian Anda.'
                                : 'Belum ada artikel saat ini.'}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                            >
                                Tampilkan Semua Artikel
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {articles.data.map((article) => (
                            <Link
                                href={`/articles/${article.slug}`}
                                key={article.id}
                                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-white/10 dark:bg-[#141c13] dark:hover:border-[#F85A89]/40"
                            >
                                <div className="aspect-video w-full overflow-hidden bg-zinc-100 dark:bg-[#1e281d]">
                                    {article.cover_image ? (
                                        <img
                                            src={`/storage/${article.cover_image}`}
                                            alt={article.title}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                            Tidak ada gambar
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-1 flex-col p-5 sm:p-6">
                                    <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                        {article.category && (
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                {article.category.name}
                                            </span>
                                        )}
                                        {article.published_at && (
                                            <span>
                                                {formatDateLong(
                                                    article.published_at,
                                                )}
                                            </span>
                                        )}
                                        {article.author && (
                                            <>
                                                {article.published_at && (
                                                    <span>&bull;</span>
                                                )}
                                                <span>
                                                    {article.author.name}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    <h2 className="line-clamp-2 text-base leading-snug font-bold text-zinc-900 transition-colors group-hover:text-[#ED2144] sm:text-lg dark:text-white dark:group-hover:text-[#F85A89]">
                                        {article.title}
                                    </h2>
                                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                        {article.excerpt}
                                    </p>
                                    <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-white/10">
                                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                            Baca selengkapnya
                                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {articles.last_page > 1 && (
                    <div className="mt-12 flex items-center justify-center gap-3 border-t border-zinc-200/80 pt-8 dark:border-white/10">
                        {articles.prev_page_url && (
                            <Link
                                href={articles.prev_page_url}
                                preserveState
                                className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/15 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                            >
                                Sebelumnya
                            </Link>
                        )}
                        <span className="text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                            Halaman {articles.current_page} dari{' '}
                            {articles.last_page}
                        </span>
                        {articles.next_page_url && (
                            <Link
                                href={articles.next_page_url}
                                preserveState
                                className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/15 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:bg-[#1e281d]"
                            >
                                Selanjutnya
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </GuestLayout>
    );
}
