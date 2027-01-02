import { Head, Link, router } from '@inertiajs/react';
import { ChevronRight, Package, Search, X } from 'lucide-react';
import { useState } from 'react';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { formatDateLong } from '@/lib/date';
import member from '@/routes/member';
import type { Paginator } from '@/types';

type ProductUpdate = {
    id: number;
    product_id: number;
    entitlement_id?: number | null;
    is_unread?: boolean;
    version: string | null;
    html_changelog: string;
    published_at: string;
    product: {
        id: number;
        title: string;
        slug: string;
    };
};

type OwnedProduct = {
    id: number;
    title: string;
};

export default function UpdatesIndex({
    updates,
    ownedProducts = [],
    filters = { search: '', product_id: '' },
}: {
    updates: Paginator<ProductUpdate>;
    ownedProducts?: OwnedProduct[];
    filters?: { search?: string; product_id?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [productId, setProductId] = useState(filters.product_id || '');

    const applyFilters = (nextSearch: string, nextProductId: string) => {
        router.get(
            '/member/updates',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextProductId ? { product_id: nextProductId } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters(search, productId);
    };

    const handleReset = () => {
        setSearch('');
        setProductId('');
        applyFilters('', '');
    };

    const hasActiveFilters = Boolean(filters.search || filters.product_id);

    return (
        <>
            <Head title="Update Produk" />

            <PageHeader
                title="Update Produk"
                description="Catatan rilis dan update terbaru untuk produk yang Anda miliki."
            />

            {ownedProducts.length > 0 && (
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col items-stretch justify-between gap-3 md:flex-row md:items-center"
                    >
                        <div className="relative min-w-0 flex-1">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                <Search className="size-4 text-zinc-400" />
                            </div>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari versi, catatan rilis, atau nama produk..."
                                aria-label="Cari update produk"
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                            />
                        </div>

                        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
                            <AppSelect
                                value={productId}
                                onChange={(next) => {
                                    setProductId(next);
                                    applyFilters(search, next);
                                }}
                                aria-label="Filter produk"
                                tone="muted"
                                searchable
                                searchPlaceholder="Cari produk..."
                                emptyMessage="Produk tidak ditemukan."
                                className="w-full sm:w-52"
                                options={[
                                    { value: '', label: 'Semua Produk' },
                                    ...ownedProducts.map((p) => ({
                                        value: String(p.id),
                                        label: p.title,
                                    })),
                                ]}
                            />

                            <button
                                type="submit"
                                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                            >
                                <Search className="size-3.5" />
                                <span>Cari</span>
                            </button>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="border-border bg-card text-muted-foreground hover:bg-accent inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                                >
                                    <X className="size-3.5" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            )}

            <div className="space-y-4">
                {updates.data.length === 0 ? (
                    <div className="border-border bg-card text-card-foreground flex flex-col items-center justify-center rounded-2xl border px-6 py-12 text-center shadow-2xs">
                        <div className="bg-muted mb-4 flex size-14 items-center justify-center rounded-2xl text-zinc-400">
                            <Package className="size-7" />
                        </div>
                        <h2 className="text-foreground text-base font-semibold">
                            {hasActiveFilters
                                ? 'Tidak Ada Update yang Cocok'
                                : 'Belum Ada Update'}
                        </h2>
                        <p className="text-muted-foreground mt-1.5 mb-6 max-w-md text-xs leading-relaxed">
                            {hasActiveFilters
                                ? 'Coba sesuaikan kata kunci pencarian atau pilihan produk.'
                                : 'Update produk akan muncul di sini saat produk yang Anda miliki merilis versi baru.'}
                        </p>
                        {hasActiveFilters ? (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition-colors"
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
                ) : (
                    updates.data.map((update: ProductUpdate) => (
                        <div
                            key={update.id}
                            className="border-border bg-card text-card-foreground hover:border-primary/25 overflow-hidden rounded-2xl border shadow-2xs transition-colors"
                        >
                            <div className="p-5 sm:p-6">
                                <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div className="min-w-0">
                                        <div className="mb-2 flex flex-wrap items-center gap-2.5">
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                {update.version || 'Update'}
                                            </span>
                                            {update.is_unread && (
                                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                    Baru
                                                </span>
                                            )}
                                            <span className="text-muted-foreground text-xs">
                                                {formatDateLong(
                                                    update.published_at,
                                                )}
                                            </span>
                                        </div>
                                        <h2 className="text-foreground text-lg font-bold">
                                            {update.product.title}
                                        </h2>
                                    </div>
                                    <Link
                                        href={
                                            update.entitlement_id
                                                ? `/member/products/${update.entitlement_id}`
                                                : '/member/products'
                                        }
                                        className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors"
                                    >
                                        <span>Lihat Produk</span>
                                        <ChevronRight className="size-3.5" />
                                    </Link>
                                </div>

                                <div
                                    className="prose prose-sm prose-zinc dark:prose-invert text-muted-foreground max-w-none break-words [&_a]:break-all [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                                    dangerouslySetInnerHTML={{
                                        __html: update.html_changelog,
                                    }}
                                />
                            </div>
                        </div>
                    ))
                )}
            </div>

            {updates.last_page > 1 && (
                <AdminPagination
                    links={updates.links}
                    activeClassName="bg-[#ED2144] text-white"
                    linkClassName="rounded-xl px-3.5 py-2 text-sm font-medium transition-colors"
                    inactiveClassName="border-border bg-card text-foreground/90 hover:bg-accent border"
                    disabledClassName="border-border bg-muted/40 text-muted-foreground cursor-not-allowed rounded-xl border px-3.5 py-2 text-sm font-medium opacity-60"
                    className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
                />
            )}
        </>
    );
}

UpdatesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
        {
            title: 'Update Produk',
            href: member.updates.index(),
        },
    ],
};
