import { useCallback, useEffect, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Plus,
    Edit,
    ExternalLink,
    Trash2,
    FolderGit2,
    ImageOff,
    Search,
    X,
    Star,
    Link2,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import admin from '@/routes/admin';

const PER_PAGE_OPTIONS = [10, 25, 50, 100] as const;

export default function ProductsIndex({
    products,
    categories = [],
    filters = {},
}: {
    products: any;
    categories?: Array<{ id: number; name: string }>;
    filters?: {
        search?: string;
        category_id?: string;
        status?: string;
        per_page?: number | string;
    };
}) {
    const [productToDelete, setProductToDelete] = useState<number | null>(null);
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [status, setStatus] = useState(filters.status || '');
    const [perPage, setPerPage] = useState(String(filters.per_page || '10'));
    const tableScrollRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollState = useCallback(() => {
        const el = tableScrollRef.current;
        if (!el) {
            return;
        }

        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    }, []);

    useEffect(() => {
        const el = tableScrollRef.current;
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
    }, [products.data.length, perPage, updateScrollState]);

    const applyFilters = (
        nextSearch = search,
        nextCategoryId = categoryId,
        nextStatus = status,
        nextPerPage = perPage,
    ) => {
        router.get(
            admin.products.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextCategoryId ? { category_id: nextCategoryId } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
                ...(nextPerPage !== '10' ? { per_page: nextPerPage } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const resetFilters = () => {
        setSearch('');
        setCategoryId('');
        setStatus('');
        setPerPage('10');
        router.get(
            admin.products.index(),
            {},
            { preserveState: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.category_id || filters.status,
    );

    const renderProductPrice = (variations: any[] | undefined) => {
        if (!variations || variations.length === 0) {
            return (
                <span className="font-normal text-zinc-400 italic">
                    Belum ada harga
                </span>
            );
        }

        const activePrices = variations
            .filter((v) => Boolean(v.is_active))
            .map((v) => Number(v.price))
            .filter((price) => Number.isFinite(price));

        if (activePrices.length === 0) {
            return (
                <span className="text-muted-foreground font-normal italic">
                    Semua varian nonaktif
                </span>
            );
        }

        return `Mulai Rp ${Math.min(...activePrices).toLocaleString('id-ID')}`;
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Produk', href: admin.products.index() },
    ];

    const confirmDelete = () => {
        if (!productToDelete) return;

        router.delete(`/admin/products/${productToDelete}`, {
            onFinish: () => {
                setProductToDelete(null);
            },
            preserveScroll: true,
        });
    };

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Kelola Produk | Admin" />

            <PageHeader
                title="Daftar Produk"
                description="Kelola katalog produk digital, harga, dan lisensi Anda."
            >
                <Link
                    href={admin.products.create()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Tambah Produk
                </Link>
            </PageHeader>

            {/* Filter & Search Toolbar */}
            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-stretch gap-3 md:flex-row md:items-center"
                >
                    <div className="relative flex-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau link produk..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <select
                        value={categoryId}
                        onChange={(e) => {
                            const val = e.target.value;
                            setCategoryId(val);
                            applyFilters(search, val, status);
                        }}
                        className="border-border bg-muted/40 text-foreground rounded-xl border px-3 py-2 text-sm"
                    >
                        <option value="">Semua Kategori</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={String(cat.id)}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={status}
                        onChange={(e) => {
                            const val = e.target.value;
                            setStatus(val);
                            applyFilters(search, categoryId, val);
                        }}
                        className="border-border bg-muted/40 text-foreground rounded-xl border px-3 py-2 text-sm"
                    >
                        <option value="">Semua Status</option>
                        <option value="active">Aktif</option>
                        <option value="draft">Draft</option>
                        <option value="featured">Produk Unggulan</option>
                    </select>
                    <div className="flex items-center gap-2">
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
                                onClick={resetFilters}
                                className="border-border text-muted-foreground hover:bg-accent inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                            >
                                <X className="size-3.5" />
                                Reset
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Products Table Container */}
            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                <div className="relative">
                    <div
                        ref={tableScrollRef}
                        className="no-scrollbar overflow-x-auto"
                    >
                        <table className="text-muted-foreground w-full text-left text-sm">
                            <thead className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase">
                                <tr>
                                    <th className="px-4 py-3.5">Produk</th>
                                    <th className="px-4 py-3.5">Kategori</th>
                                    <th className="px-4 py-3.5">Harga</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {products.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="text-muted-foreground px-4 py-16 text-center"
                                        >
                                            <div className="flex flex-col items-center justify-center">
                                                <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                                                    <FolderGit2 className="size-6" />
                                                </div>
                                                <p className="text-foreground text-base font-medium">
                                                    Belum ada produk
                                                </p>
                                                <p className="text-muted-foreground mt-1 text-xs">
                                                    Mulai tambahkan produk
                                                    digital pertama Anda.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    products.data.map((product: any) => (
                                        <tr
                                            key={product.id}
                                            className="hover:bg-accent transition-colors"
                                        >
                                            <td className="max-w-[340px] min-w-[230px] px-4 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className="border-border bg-muted h-10 w-16 shrink-0 overflow-hidden rounded-lg border">
                                                        {product.cover_image ? (
                                                            <img
                                                                src={`/storage/${product.cover_image}`}
                                                                alt={
                                                                    product.title
                                                                }
                                                                loading="lazy"
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="text-muted-foreground/60 flex h-full w-full items-center justify-center">
                                                                <ImageOff className="size-4" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span
                                                        title={product.title}
                                                        className="text-foreground line-clamp-2 leading-snug font-medium break-words whitespace-normal"
                                                    >
                                                        {product.title}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="max-w-[180px] px-4 py-3.5">
                                                <span
                                                    title={
                                                        product.category
                                                            ?.name || undefined
                                                    }
                                                    className="bg-muted text-foreground/90 inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                                                >
                                                    <span className="truncate">
                                                        {product.category
                                                            ?.name || '-'}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="text-foreground px-4 py-3.5 font-medium whitespace-nowrap tabular-nums">
                                                {renderProductPrice(
                                                    product.variations,
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    {product.is_active ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                            <span className="size-1.5 rounded-full bg-emerald-500"></span>
                                                            Aktif
                                                        </span>
                                                    ) : (
                                                        <span className="bg-muted text-muted-foreground inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                            <span className="size-1.5 rounded-full bg-zinc-400"></span>
                                                            Draft
                                                        </span>
                                                    )}
                                                    {product.is_featured && (
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
                                                            <Star className="size-3 fill-amber-400 text-amber-500" />
                                                            Unggulan
                                                            {product.featured_order
                                                                ? ` #${product.featured_order}`
                                                                : ''}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.patch(
                                                                `/admin/products/${product.id}/toggle-featured`,
                                                                {},
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                        title={
                                                            product.is_featured
                                                                ? 'Hapus dari Produk Unggulan'
                                                                : 'Jadikan Produk Unggulan'
                                                        }
                                                        aria-label={
                                                            product.is_featured
                                                                ? `Hapus ${product.title} dari Produk Unggulan`
                                                                : `Jadikan ${product.title} Produk Unggulan`
                                                        }
                                                        className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border shadow-2xs transition-colors ${
                                                            product.is_featured
                                                                ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300'
                                                                : 'border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground'
                                                        }`}
                                                    >
                                                        <Star
                                                            className={`size-4 ${product.is_featured ? 'fill-amber-400 text-amber-500' : ''}`}
                                                        />
                                                    </button>
                                                    <Link
                                                        href={`/admin/share-links/create?target_type=product&target_id=${product.id}`}
                                                        title="Buat Link Promosi"
                                                        aria-label={`Buat Link Promosi ${product.title}`}
                                                        className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border shadow-2xs transition-colors"
                                                    >
                                                        <Link2 className="size-4" />
                                                    </Link>
                                                    <a
                                                        href={`/products/${product.slug}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="Lihat di Toko"
                                                        aria-label={`Lihat ${product.title} di Toko`}
                                                        className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border shadow-2xs transition-colors"
                                                    >
                                                        <ExternalLink className="size-4" />
                                                    </a>
                                                    <Link
                                                        href={`/admin/products/${product.id}/edit`}
                                                        title="Edit Produk"
                                                        aria-label={`Edit ${product.title}`}
                                                        className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border shadow-2xs transition-colors"
                                                    >
                                                        <Edit className="size-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setProductToDelete(
                                                                product.id,
                                                            )
                                                        }
                                                        title="Hapus Produk"
                                                        aria-label={`Hapus ${product.title}`}
                                                        className="border-border bg-muted/40 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border text-rose-600 shadow-2xs transition-colors hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {canScrollLeft && (
                        <div
                            aria-hidden="true"
                            className="from-card pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r to-transparent"
                        />
                    )}
                    {canScrollRight && (
                        <div
                            aria-hidden="true"
                            className="from-card pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l to-transparent"
                        />
                    )}
                </div>

                {/* Footer Info, Per-Page Selector & Pagination */}
                {products.total > 0 && (
                    <div className="border-border bg-muted/40 flex flex-col gap-3 border-t px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                            <span className="text-muted-foreground">
                                Menampilkan{' '}
                                <span className="text-foreground font-medium">
                                    {products.from ?? 0}
                                </span>{' '}
                                sampai{' '}
                                <span className="text-foreground font-medium">
                                    {products.to ?? 0}
                                </span>{' '}
                                dari{' '}
                                <span className="text-foreground font-medium">
                                    {products.total}
                                </span>{' '}
                                produk
                            </span>
                            <label className="text-muted-foreground inline-flex items-center gap-1.5">
                                <span>Tampilkan</span>
                                <select
                                    value={perPage}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setPerPage(val);
                                        applyFilters(
                                            search,
                                            categoryId,
                                            status,
                                            val,
                                        );
                                    }}
                                    aria-label="Jumlah produk per halaman"
                                    className="border-border bg-background text-foreground rounded-lg border px-2 py-1 text-xs font-medium"
                                >
                                    {PER_PAGE_OPTIONS.map((option) => (
                                        <option
                                            key={option}
                                            value={String(option)}
                                        >
                                            {option}
                                        </option>
                                    ))}
                                </select>
                                <span>/ halaman</span>
                            </label>
                        </div>
                        <AdminPagination
                            links={products.links}
                            linkClassName="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
                            disabledClassName="cursor-not-allowed rounded-lg px-2.5 py-1 text-xs text-zinc-300 dark:text-zinc-600"
                            className="flex flex-wrap items-center gap-1"
                        />
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {productToDelete && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                        onClick={() => setProductToDelete(null)}
                    ></div>
                    <div className="animate-in fade-in zoom-in-95 border-border/50 bg-card/95 text-card-foreground/90 relative z-10 flex w-full max-w-sm flex-col gap-3 rounded-3xl border p-6 shadow-2xl backdrop-blur-2xl duration-200">
                        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                            <Trash2 className="h-5 w-5" />
                            <h3 className="text-lg font-semibold">
                                Hapus Produk?
                            </h3>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            Produk yang dihapus tidak dapat dikembalikan.
                        </p>
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                onClick={() => setProductToDelete(null)}
                                className="bg-muted text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-red-600/20 transition-colors hover:bg-red-700"
                            >
                                Ya, Hapus
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
