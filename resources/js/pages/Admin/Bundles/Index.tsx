import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, ExternalLink, Trash2, Search, Layers } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import admin from '@/routes/admin';

type BundleProduct = {
    id: number;
    title: string;
    is_active: boolean;
};

type Bundle = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    discount_percentage: number;
    is_active: boolean;
    products_count: number;
    regular_price: number;
    discounted_price: number;
    savings_amount: number;
    products: BundleProduct[];
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type BundleStats = {
    active_bundles: number;
    orders_count: number;
    items_sold: number;
    gross_revenue: number | null;
};

export default function BundlesIndex({
    bundles,
    bundleStats,
    filters,
}: {
    bundles: { data: Bundle[]; links: PaginationLink[]; total?: number };
    bundleStats?: BundleStats;
    filters: { search?: string };
}) {
    const [search, setSearch] = useState(filters?.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/bundles',
            { search },
            { preserveState: true, replace: true },
        );
    };

    const handleDelete = (id: number) => {
        if (
            window.confirm(
                'Apakah Anda yakin ingin menghapus paket bundle ini?',
            )
        ) {
            router.delete(`/admin/bundles/${id}`, { preserveScroll: true });
        }
    };

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(
            Number(val || 0),
        );

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Paket Bundle', href: '/admin/bundles' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Paket Bundle | Admin" />

            <PageHeader
                title="Paket Bundle"
                description="Kelola paket bundling produk untuk meningkatkan nilai transaksi pelanggan."
                badge={`${bundles.total ?? bundles.data.length} Paket`}
            >
                <Link
                    href="/admin/bundles/create"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Buat Bundle
                </Link>
            </PageHeader>

            {bundleStats && (
                <div
                    className={`grid grid-cols-2 gap-4 ${bundleStats.gross_revenue !== null ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}
                >
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                        <p className="text-muted-foreground text-xs font-medium">
                            Bundle Aktif
                        </p>
                        <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                            {bundleStats.active_bundles}
                        </p>
                    </div>
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                        <p className="text-muted-foreground text-xs font-medium">
                            Pesanan Memuat Bundle
                        </p>
                        <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                            {bundleStats.orders_count}
                        </p>
                    </div>
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                        <p className="text-muted-foreground text-xs font-medium">
                            Item Bundle Terjual
                        </p>
                        <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                            {bundleStats.items_sold}
                        </p>
                    </div>
                    {bundleStats.gross_revenue !== null && (
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Omzet Kotor Bundle
                            </p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                Rp {formatRupiah(bundleStats.gross_revenue)}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Filter & Search */}
            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-center gap-3 sm:flex-row"
                >
                    <div className="relative w-full flex-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            id="search"
                            name="search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama atau slug bundle..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <button
                        type="submit"
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                    >
                        <Search className="size-3.5" />
                        <span>Cari</span>
                    </button>
                </form>
            </div>

            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                <div className="flex-1 overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-muted/40 dark:text-muted-foreground text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                            <tr>
                                <th className="border-border border-b px-6 py-4">
                                    Nama Paket
                                </th>
                                <th className="border-border border-b px-6 py-4">
                                    Produk Termasuk
                                </th>
                                <th className="border-border border-b px-6 py-4">
                                    Diskon
                                </th>
                                <th className="border-border border-b px-6 py-4">
                                    Harga Bundle
                                </th>
                                <th className="border-border border-b px-6 py-4">
                                    Status
                                </th>
                                <th className="border-border border-b px-6 py-4 text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {bundles.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="text-muted-foreground px-6 py-16 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center">
                                            <Layers className="mb-3 size-10 text-zinc-300 dark:text-zinc-700" />
                                            <p className="text-foreground text-base font-medium">
                                                Belum ada paket bundle
                                            </p>
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Buat paket bundle untuk
                                                menawarkan beberapa produk
                                                sekaligus dengan harga hemat.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                bundles.data.map((bundle) => (
                                    <tr
                                        key={bundle.id}
                                        className="hover:bg-accent transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="text-foreground font-semibold">
                                                {bundle.name}
                                            </div>
                                            <div className="font-mono text-xs text-zinc-400">
                                                /{bundle.slug}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-foreground text-xs font-medium">
                                                {bundle.products_count} produk
                                            </div>
                                            <div className="max-w-xs truncate text-xs text-zinc-400">
                                                {bundle.products
                                                    .map((p) => p.title)
                                                    .join(', ')}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                -{bundle.discount_percentage}%
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-foreground font-semibold">
                                                Rp{' '}
                                                {formatRupiah(
                                                    bundle.discounted_price,
                                                )}
                                            </div>
                                            <div className="text-xs text-zinc-400 line-through">
                                                Rp{' '}
                                                {formatRupiah(
                                                    bundle.regular_price,
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    bundle.is_active
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                        : 'bg-muted text-muted-foreground '
                                                }`}
                                            >
                                                {bundle.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <a
                                                    href="/bundles"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title="Lihat Halaman Paket Bundle"
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                                >
                                                    <ExternalLink className="h-4 w-4" />
                                                </a>
                                                <Link
                                                    href={`/admin/bundles/${bundle.id}/edit`}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                    title="Edit Bundle"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(bundle.id)
                                                    }
                                                    className="cursor-pointer rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                                    title="Hapus Bundle"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {bundles.links && bundles.links.length > 3 && (
                    <div className="border-border bg-muted/40 border-t p-4">
                        <AdminPagination
                            links={bundles.links}
                            activeClassName="bg-primary text-primary-foreground shadow-sm"
                            className="flex flex-wrap items-center justify-center gap-1 text-sm font-medium"
                        />
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
