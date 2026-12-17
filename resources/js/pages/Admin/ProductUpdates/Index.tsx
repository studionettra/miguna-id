import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, CheckCircle2, Search, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { formatDate } from '@/lib/date';
import admin from '@/routes/admin';

export default function ProductUpdatesIndex({
    updates,
    products = [],
    filters = {},
}: {
    updates: any;
    products?: Array<{ id: number; title: string }>;
    filters?: { search?: string; product_id?: string; notified?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [productId, setProductId] = useState(filters.product_id || '');
    const [notified, setNotified] = useState(filters.notified || '');

    const applyFilters = (
        nextSearch = search,
        nextProductId = productId,
        nextNotified = notified,
    ) => {
        router.get(
            admin.productUpdates.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextProductId ? { product_id: nextProductId } : {}),
                ...(nextNotified !== '' ? { notified: nextNotified } : {}),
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
        setProductId('');
        setNotified('');
        router.get(
            admin.productUpdates.index(),
            {},
            { preserveState: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.product_id || (filters.notified ?? '') !== '',
    );
    const handleDelete = (id: number) => {
        if (confirm('Apakah Anda yakin ingin menghapus pembaruan ini?')) {
            router.delete(admin.productUpdates.destroy(id));
        }
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Pembaruan Produk', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Pembaruan Produk | Admin" />

            <div className="space-y-6">
                <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                            Pembaruan Produk
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Kelola riwayat versi produk dan notifikasi changelog
                            ke pelanggan.
                        </p>
                    </div>

                    <Link
                        href={admin.productUpdates.create()}
                        className="bg-primary text-primary-foreground shadow-primary/20 hover:bg-primary/90 inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                    >
                        <Plus className="mr-1.5 size-4" />
                        Buat Pembaruan
                    </Link>
                </div>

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
                                placeholder="Cari versi atau nama produk..."
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                            />
                        </div>
                        <select
                            value={productId}
                            onChange={(e) => {
                                const val = e.target.value;
                                setProductId(val);
                                applyFilters(search, val, notified);
                            }}
                            className="border-border bg-muted/40 text-foreground rounded-xl border px-3 py-2 text-sm"
                        >
                            <option value="">Semua Produk</option>
                            {products.map((prod) => (
                                <option key={prod.id} value={String(prod.id)}>
                                    {prod.title}
                                </option>
                            ))}
                        </select>
                        <select
                            value={notified}
                            onChange={(e) => {
                                const val = e.target.value;
                                setNotified(val);
                                applyFilters(search, productId, val);
                            }}
                            className="border-border bg-muted/40 text-foreground rounded-xl border px-3 py-2 text-sm"
                        >
                            <option value="">Semua Notifikasi</option>
                            <option value="1">Email Terkirim</option>
                            <option value="0">Belum Terkirim</option>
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

                <div className="bento-card ring-border flex min-h-0 flex-col border-none shadow-sm ring-1">
                    <div className="flex-1 overflow-x-auto">
                        <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-muted/40 dark:text-muted-foreground text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                                <tr>
                                    <th className="border-border border-b px-6 py-5">
                                        Produk
                                    </th>
                                    <th className="border-border border-b px-6 py-5">
                                        Versi
                                    </th>
                                    <th className="border-border border-b px-6 py-5">
                                        Tanggal Publikasi
                                    </th>
                                    <th className="border-border border-b px-6 py-5 text-center">
                                        Email Terkirim
                                    </th>
                                    <th className="border-border border-b px-6 py-5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {updates.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="text-muted-foreground px-6 py-16 text-center"
                                        >
                                            <p className="text-foreground text-lg font-medium">
                                                Belum ada riwayat pembaruan
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    updates.data.map((update: any) => (
                                        <tr
                                            key={update.id}
                                            className="hover:bg-accent transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <span className="text-foreground font-medium">
                                                    {update.product?.title ||
                                                        update.product?.name ||
                                                        '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 font-mono text-xs font-medium text-blue-700 ring-1 ring-blue-700/10 ring-inset dark:bg-blue-900/30 dark:text-blue-400">
                                                    v{update.version}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {formatDate(
                                                    update.published_at,
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {update.is_notified ? (
                                                    <CheckCircle2 className="mx-auto h-5 w-5 text-green-500" />
                                                ) : (
                                                    <span className="text-zinc-400">
                                                        -
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link
                                                        href={admin.productUpdates.edit(
                                                            update.id,
                                                        )}
                                                        className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(
                                                                update.id,
                                                            )
                                                        }
                                                        className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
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
                    {updates.links && updates.links.length > 3 && (
                        <div className="border-border bg-muted/40 border-t p-4">
                            <div className="flex flex-wrap items-center justify-center gap-1 text-sm font-medium">
                                {updates.links.map((link: any, idx: number) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                        className={`rounded-lg px-3.5 py-2 transition-colors ${
                                            link.active
                                                ? 'bg-primary text-primary-foreground shadow-sm'
                                                : link.url
                                                  ? 'text-muted-foreground hover:bg-accent '
                                                  : 'cursor-not-allowed text-zinc-300 opacity-50 dark:text-zinc-600'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
