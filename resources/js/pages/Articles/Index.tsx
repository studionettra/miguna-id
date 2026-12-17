import { Head, Link, router } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Search, X } from 'lucide-react';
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
                <title>{meta?.title || 'Artikel & Berita'}</title>
                <meta
                    name="description"
                    content={
                        meta?.description || 'Baca artikel dan berita terbaru.'
                    }
                />
            </Head>

            <div className="container mx-auto max-w-7xl px-4 py-8">
                <div className="mb-10 flex flex-col items-center justify-center space-y-4 text-center">
                    <h1 className="text-4xl font-bold tracking-tight">
                        Artikel & Berita
                    </h1>
                    <p className="text-muted-foreground max-w-2xl text-lg">
                        Kumpulan wawasan, tutorial, dan kabar terbaru seputar
                        pengembangan produk digital.
                    </p>
                </div>

                {/* Search & Category Filter */}
                <div className="mb-10 space-y-4">
                    <form
                        onSubmit={handleSubmit}
                        className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row"
                    >
                        <div className="relative flex-1">
                            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari judul atau topik artikel..."
                                className="border-input bg-background focus:border-primary w-full rounded-xl border py-2.5 pr-4 pl-9 text-sm focus:outline-none dark:border-white/10 dark:bg-[#141c13]"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Button type="submit">Cari</Button>
                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleReset}
                                >
                                    <X className="mr-1 h-4 w-4" />
                                    Reset
                                </Button>
                            )}
                        </div>
                    </form>

                    {categories.length > 0 && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setCategory('');
                                    applyFilters(search, '');
                                }}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                    !category
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted text-muted-foreground hover:text-foreground'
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
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                        category === cat.slug
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {articles.data.length === 0 ? (
                    <div className="bg-muted/30 rounded-xl border border-dashed py-20 text-center dark:border-white/15 dark:bg-[#141c13]">
                        <p className="text-muted-foreground mb-4 text-lg">
                            {hasActiveFilters
                                ? 'Tidak ada artikel yang cocok dengan pencarian Anda.'
                                : 'Belum ada artikel yang dipublikasikan.'}
                        </p>
                        {hasActiveFilters && (
                            <Button variant="outline" onClick={handleReset}>
                                Tampilkan Semua Artikel
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {articles.data.map((article) => (
                            <Link
                                href={`/articles/${article.slug}`}
                                key={article.id}
                                className="group flex flex-col"
                            >
                                <Card className="hover:border-primary/50 flex h-full flex-col overflow-hidden transition-all hover:shadow-md dark:border-white/10 dark:bg-[#141c13]">
                                    {article.cover_image && (
                                        <div className="bg-muted aspect-video w-full overflow-hidden">
                                            <img
                                                src={`/storage/${article.cover_image}`}
                                                alt={article.title}
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        </div>
                                    )}
                                    <CardHeader>
                                        <div className="text-muted-foreground mb-2 flex flex-wrap items-center gap-2 text-xs">
                                            {article.category && (
                                                <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 font-medium">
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
                                                        <span>•</span>
                                                    )}
                                                    <span>
                                                        {article.author.name}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        <CardTitle className="group-hover:text-primary line-clamp-2 text-xl transition-colors">
                                            {article.title}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex-1">
                                        <p className="text-muted-foreground line-clamp-3">
                                            {article.excerpt}
                                        </p>
                                    </CardContent>
                                    <CardFooter>
                                        <span className="text-primary inline-flex items-center text-sm font-medium">
                                            Baca selengkapnya
                                            <svg
                                                className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M9 5l7 7-7 7"
                                                />
                                            </svg>
                                        </span>
                                    </CardFooter>
                                </Card>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {articles.last_page > 1 && (
                    <div className="mt-12 flex items-center justify-center space-x-2">
                        {articles.prev_page_url && (
                            <Link href={articles.prev_page_url} preserveState>
                                <Button variant="outline">Sebelumnya</Button>
                            </Link>
                        )}
                        <span className="text-muted-foreground text-sm">
                            Halaman {articles.current_page} dari{' '}
                            {articles.last_page}
                        </span>
                        {articles.next_page_url && (
                            <Link href={articles.next_page_url} preserveState>
                                <Button variant="outline">Selanjutnya</Button>
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </GuestLayout>
    );
}
