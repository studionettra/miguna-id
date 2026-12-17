import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    CheckCircle,
    FolderGit2,
    Search,
    X,
    Star,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import admin from '@/routes/admin';

export default function ProductsIndex({
    products,
    categories = [],
    filters = {},
}: {
    products: any;
    categories?: Array<{ id: number; name: string }>;
    filters?: { search?: string; category_id?: string; status?: string };
}) {
    const [productToDelete, setProductToDelete] = useState<number | null>(null);
    const [showSuccess, setShowSuccess] = useState(false);
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [status, setStatus] = useState(filters.status || '');

    const applyFilters = (
        nextSearch = search,
        nextCategoryId = categoryId,
        nextStatus = status,
    ) => {
        router.get(
            admin.products.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextCategoryId ? { category_id: nextCategoryId } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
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
        router.get(
            admin.products.index(),
            {},
            { preserveState: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.category_id || filters.status,
    );

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Produk', href: admin.products.index() },
    ];

    const confirmDelete = () => {
        if (!productToDelete) return;

        router.delete(`/admin/products/${productToDelete}`, {
            onSuccess: () => {
                setProductToDelete(null);
                setShowSuccess(true);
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
                            placeholder="Cari judul atau slug produk..."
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
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
                        >
                            <Search className="size-3.5" />
                            <span>Cari</span>
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="text-muted-foreground hover:bg-accent inline-flex shrink-0 items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium dark:border-zinc-700"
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
                <div className="overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                        <thead className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold tracking-wider uppercase">
                            <tr>
                                <th className="px-6 py-3.5">Judul</th>
                                <th className="px-6 py-3.5">Kategori</th>
                                <th className="px-6 py-3.5">Harga</th>
                                <th className="px-6 py-3.5">Status</th>
                                <th className="px-6 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {products.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="text-muted-foreground px-6 py-16 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                                                <FolderGit2 className="size-6" />
                                            </div>
                                            <p className="text-foreground text-base font-medium">
                                                Belum ada produk
                                            </p>
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Mulai tambahkan produk digital
                                                pertama Anda.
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
                                        <td className="px-6 py-4">
                                            <span className="text-foreground font-medium">
                                                {product.title}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-muted text-foreground/90 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                {product.category?.name || '-'}
                                            </span>
                                        </td>
                                        <td className="text-foreground px-6 py-4 font-medium">
                                            {product.variations &&
                                            product.variations.length > 0 ? (
                                                `Mulai Rp ${Math.min(...product.variations.map((v: any) => v.price)).toLocaleString('id-ID')}`
                                            ) : (
                                                <span className="font-normal text-zinc-400 italic">
                                                    Belum ada harga
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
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
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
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
                                                    className={`border-border inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors ${
                                                        product.is_featured
                                                            ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300'
                                                            : 'bg-muted/40 text-muted-foreground hover:bg-accent '
                                                    }`}
                                                >
                                                    <Star
                                                        className={`size-3.5 ${product.is_featured ? 'fill-amber-400 text-amber-500' : ''}`}
                                                    />
                                                    Unggulan
                                                </button>
                                                <Link
                                                    href={`/admin/products/${product.id}/edit`}
                                                    className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors"
                                                >
                                                    <Edit className="size-3.5" />
                                                    Edit
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setProductToDelete(
                                                            product.id,
                                                        )
                                                    }
                                                    className="border-border bg-muted/40 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium text-rose-600 shadow-2xs transition-colors hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {/* Pagination */}
                {products.links && products.links.length > 3 && (
                    <div className="border-border bg-muted/40 flex items-center justify-between border-t px-6 py-3.5">
                        <span className="text-muted-foreground text-xs">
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
                            data
                        </span>
                        <div className="flex items-center gap-1">
                            {products.links.map((link: any, i: number) => (
                                <Link
                                    key={i}
                                    href={link.url || '#'}
                                    preserveScroll
                                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                                        link.active
                                            ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                                            : link.url
                                              ? 'text-muted-foreground hover:bg-accent '
                                              : 'pointer-events-none cursor-not-allowed text-zinc-300 dark:text-zinc-600'
                                    }`}
                                    dangerouslySetInnerHTML={{
                                        __html: link.label,
                                    }}
                                />
                            ))}
                        </div>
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
                    <div className="animate-in fade-in zoom-in-95 border-border/50 bg-card/95 text-card-foreground/90 /50 relative z-10 flex w-full max-w-sm flex-col gap-3 rounded-3xl border p-6 shadow-2xl backdrop-blur-2xl duration-200">
                        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                            <Trash2 className="h-5 w-5" />
                            <h3 className="text-lg font-semibold">
                                Peringatan Hapus
                            </h3>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            Apakah Anda yakin ingin menghapus produk ini?
                            Tindakan ini tidak dapat dibatalkan.
                        </p>
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                onClick={() => setProductToDelete(null)}
                                className="bg-muted text-muted-foreground rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-700"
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

            {/* Success Modal */}
            {showSuccess && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                        onClick={() => setShowSuccess(false)}
                    ></div>
                    <div className="animate-in fade-in zoom-in-95 border-border/50 bg-card/95 text-card-foreground/90 /50 relative z-10 flex w-full max-w-sm flex-col gap-3 rounded-3xl border p-6 shadow-2xl backdrop-blur-2xl duration-200">
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                            <CheckCircle className="h-5 w-5" />
                            <h3 className="text-lg font-semibold">Berhasil</h3>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            Produk telah berhasil dihapus dari sistem.
                        </p>
                        <div className="mt-4 flex justify-end">
                            <button
                                onClick={() => setShowSuccess(false)}
                                className="rounded-full bg-[#ED2144] px-4 py-2 text-sm font-medium text-white shadow-sm shadow-[#ED2144]/20 transition-colors hover:bg-[#d4193b]"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
