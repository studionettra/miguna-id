import { Head, Link, router } from '@inertiajs/react';
import { FolderGit2, Search, X } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { formatDate } from '@/lib/date';
import member from '@/routes/member';

type Product = {
    id: number;
    title: string;
    slug: string;
    cover_image: string | null;
    category: {
        id: number;
        name: string;
        slug: string;
    } | null;
};

type Entitlement = {
    id: number;
    granted_at: string;
    product: Product;
    product_variation?: {
        name: string;
    } | null;
    productVariation?: {
        name: string;
    } | null;
};

type CategoryOption = {
    id: number;
    name: string;
    slug: string;
};

type PaginatedEntitlements = {
    data: Entitlement[];
    current_page: number;
    last_page: number;
    total?: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
};

export default function ProductsIndex({
    entitlements,
    categories = [],
    filters = { search: '', category: '' },
}: {
    entitlements: PaginatedEntitlements;
    categories?: CategoryOption[];
    filters?: { search?: string; category?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [category, setCategory] = useState(filters.category || '');

    const applyFilters = (nextSearch: string, nextCategory: string) => {
        router.get(
            '/member/products',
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
        <>
            <Head title="Produk Saya" />

            <PageHeader
                title="Produk Saya"
                description="Daftar produk digital yang telah Anda beli dan berhak Anda akses."
                badge={`${entitlements.total ?? entitlements.data.length} Produk`}
            />

            {/* Filter & Search Toolbar */}
            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center"
                >
                    <div className="relative flex-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari produk yang Anda miliki..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                        />
                    </div>

                    <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
                        {categories.length > 0 && (
                            <select
                                value={category}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    setCategory(next);
                                    applyFilters(search, next);
                                }}
                                className="border-border focus:border-primary focus:ring-primary/20 bg-muted/40 text-foreground block w-full rounded-xl border py-2 pr-8 pl-3 text-sm transition-all focus:ring-2 focus:outline-hidden sm:w-48"
                            >
                                <option value="">Semua Kategori</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.slug}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <button
                            type="submit"
                            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
                        >
                            <Search className="size-3.5" />
                            <span>Cari</span>
                        </button>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="bg-card text-card-foreground text-muted-foreground hover:bg-accent inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium transition-colors dark:border-zinc-700"
                            >
                                <X className="size-3.5" />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {entitlements.data.length > 0 ? (
                <>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {entitlements.data.map((entitlement) => (
                            <Link
                                key={entitlement.id}
                                href={`/member/products/${entitlement.id}`}
                                className="border-border group bg-card text-card-foreground flex flex-col overflow-hidden rounded-2xl border shadow-2xs transition-shadow hover:shadow-md"
                            >
                                <div className="bg-muted relative aspect-[16/9] w-full overflow-hidden">
                                    {entitlement.product.cover_image ? (
                                        <img
                                            src={`/storage/${entitlement.product.cover_image}`}
                                            alt={entitlement.product.title}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                                            Tidak ada gambar
                                        </div>
                                    )}
                                    {entitlement.product.category && (
                                        <div className="absolute top-3 left-3">
                                            <span className="bg-card/95 text-card-foreground/90 text-foreground inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium shadow-sm backdrop-blur-xs">
                                                {
                                                    entitlement.product.category
                                                        .name
                                                }
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex grow flex-col p-5">
                                    <h2 className="text-foreground mb-1.5 line-clamp-2 text-base font-semibold">
                                        {entitlement.product.title}
                                    </h2>
                                    {(entitlement.product_variation ??
                                        entitlement.productVariation) && (
                                        <p className="text-muted-foreground mb-2 text-xs">
                                            {
                                                (
                                                    entitlement.product_variation ??
                                                    entitlement.productVariation
                                                )?.name
                                            }
                                        </p>
                                    )}
                                    <div className="text-muted-foreground mt-auto flex items-center justify-between pt-4 text-xs">
                                        <span>
                                            Diakses sejak{' '}
                                            {formatDate(entitlement.granted_at)}
                                        </span>
                                        <span className="font-semibold text-[#ED2144] group-hover:underline dark:text-[#F85A89]">
                                            Buka &rarr;
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>

                    {entitlements.last_page > 1 && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                            {entitlements.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    dangerouslySetInnerHTML={{
                                        __html: link.label,
                                    }}
                                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                                        link.active
                                            ? 'bg-[#ED2144] text-white'
                                            : link.url
                                              ? 'border-border bg-card text-card-foreground text-foreground/90 hover:bg-muted/50 border dark:border-zinc-700 dark:hover:bg-zinc-800'
                                              : 'pointer-events-none border border-zinc-200 bg-zinc-50 text-zinc-400 opacity-60 '
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </>
            ) : (
                <div className="border-border bg-card text-card-foreground flex flex-col items-center justify-center rounded-2xl border px-6 py-12 text-center shadow-2xs">
                    <div className="bg-muted mb-4 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                        <FolderGit2 className="size-6" />
                    </div>
                    <p className="text-foreground text-base font-semibold">
                        {hasActiveFilters
                            ? 'Produk tidak ditemukan'
                            : 'Anda belum memiliki produk apa pun'}
                    </p>
                    <p className="text-muted-foreground mt-1 mb-5 max-w-md text-xs">
                        {hasActiveFilters
                            ? 'Coba sesuaikan kata kunci pencarian atau filter kategori Anda.'
                            : 'Jelajahi katalog untuk menemukan source code, starter kit, atau template yang Anda butuhkan.'}
                    </p>
                    {hasActiveFilters ? (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="bg-card text-card-foreground text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center justify-center rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold transition-colors dark:border-zinc-700"
                        >
                            Reset Filter
                        </button>
                    ) : (
                        <Link
                            href="/products"
                            className="inline-flex items-center justify-center rounded-xl bg-[#ED2144] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                        >
                            Jelajahi Katalog
                        </Link>
                    )}
                </div>
            )}
        </>
    );
}

ProductsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dasbor Member',
            href: member.dashboard(),
        },
        {
            title: 'Produk Saya',
            href: member.products.index(),
        },
    ],
};
