import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, CheckCircle2, Search, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import {
    AsyncCombobox,
    type AsyncComboboxOption,
} from '@/components/ui/async-combobox';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
    fetchAdminProductOptions,
    type LookupProductItem,
} from '@/lib/catalog-lookup';
import { formatDateTime } from '@/lib/date';
import admin from '@/routes/admin';

export default function ProductUpdatesIndex({
    updates,
    selectedProduct = null,
    filters = {},
}: {
    updates: any;
    selectedProduct?: LookupProductItem | null;
    filters?: { search?: string; product_id?: string; notified?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [productId, setProductId] = useState(filters.product_id || '');
    const [selectedProductOption, setSelectedProductOption] =
        useState<AsyncComboboxOption | null>(
            selectedProduct
                ? {
                      id: selectedProduct.id,
                      title: selectedProduct.title,
                      subtitle: `/products/${selectedProduct.slug}`,
                      badge:
                          selectedProduct.is_active === false
                              ? 'Nonaktif'
                              : null,
                  }
                : null,
        );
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
        setSelectedProductOption(null);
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
    const [pendingDelete, setPendingDelete] = useState<{
        id: number;
        label: string;
    } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const executeDelete = () => {
        if (!pendingDelete) return;
        router.delete(admin.productUpdates.destroy(pendingDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setPendingDelete(null);
            },
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Pembaruan Produk', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Pembaruan Produk | Admin" />

            <div className="space-y-6">
                <PageHeader
                    title="Pembaruan Produk"
                    description="Kelola riwayat versi dan daftar perubahan produk untuk pembeli."
                >
                    <Button variant="primary" asChild className="rounded-xl">
                        <Link href={admin.productUpdates.create()}>
                            <Plus className="size-4" />
                            Buat Pembaruan
                        </Link>
                    </Button>
                </PageHeader>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <form
                        onSubmit={handleSearch}
                        className="flex flex-col items-stretch gap-3 lg:flex-row lg:flex-wrap lg:items-center"
                    >
                        <div className="relative min-w-0 flex-1 lg:min-w-[200px]">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                <Search className="size-4 text-zinc-400" />
                            </div>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari versi atau nama produk..."
                                aria-label="Cari pembaruan produk"
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                            />
                        </div>
                        <AsyncCombobox
                            cacheKey="product-updates-filter"
                            value={productId}
                            selectedOption={selectedProductOption}
                            onChange={(opt) => {
                                const nextId = opt ? String(opt.id) : '';
                                setSelectedProductOption(opt);
                                setProductId(nextId);
                                applyFilters(search, nextId, notified);
                            }}
                            fetchOptions={(query, signal) =>
                                fetchAdminProductOptions({
                                    query,
                                    signal,
                                    limit: 10,
                                })
                            }
                            aria-label="Filter produk"
                            tone="muted"
                            placeholder="Semua Produk"
                            searchPlaceholder="Cari produk..."
                            emptyInitialMessage="Belum ada produk."
                            emptySearchMessage="Produk tidak ditemukan."
                            itemUnit="produk"
                            className="w-full lg:w-56"
                        />
                        <AppSelect
                            value={notified}
                            onChange={(val) => {
                                setNotified(val);
                                applyFilters(search, productId, val);
                            }}
                            aria-label="Filter status notifikasi"
                            tone="muted"
                            className="w-full lg:w-44"
                            options={[
                                { value: '', label: 'Semua Notifikasi' },
                                { value: '1', label: 'Email Terkirim' },
                                { value: '0', label: 'Belum Terkirim' },
                            ]}
                        />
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

                <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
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
                                                <div className="flex flex-col items-start gap-1">
                                                    <span className="text-foreground font-medium">
                                                        {update.product
                                                            ?.title ||
                                                            update.product
                                                                ?.name ||
                                                            '-'}
                                                    </span>
                                                    {update.product_variation
                                                        ?.name && (
                                                        <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                            Varian:{' '}
                                                            {
                                                                update
                                                                    .product_variation
                                                                    .name
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 font-mono text-xs font-medium text-blue-700 ring-1 ring-blue-700/10 ring-inset dark:bg-blue-900/30 dark:text-blue-400">
                                                    v{update.version}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col items-start gap-1">
                                                    <span>
                                                        {formatDateTime(
                                                            update.published_at,
                                                        )}
                                                    </span>
                                                    {update.published_at &&
                                                        (new Date(
                                                            update.published_at,
                                                        ).getTime() <=
                                                        Date.now() ? (
                                                            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                                Terbit
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                                                Terjadwal
                                                            </span>
                                                        ))}
                                                </div>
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
                                                        title="Edit Pembaruan"
                                                        aria-label={`Edit pembaruan v${update.version}`}
                                                        className="text-muted-foreground hover:bg-primary/10 hover:text-primary rounded-md p-2 transition-colors"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        title="Hapus Pembaruan"
                                                        aria-label={`Hapus pembaruan v${update.version}`}
                                                        onClick={() =>
                                                            setPendingDelete({
                                                                id: update.id,
                                                                label: `${update.product?.title || 'Produk'} v${update.version}`,
                                                            })
                                                        }
                                                        className="cursor-pointer rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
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
                            <AdminPagination
                                links={updates.links}
                                activeClassName="bg-primary text-primary-foreground shadow-sm"
                                className="flex flex-wrap items-center justify-center gap-1 text-sm font-medium"
                            />
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDelete(null);
                }}
                title="Hapus Pembaruan Produk?"
                description={
                    pendingDelete
                        ? `Catatan pembaruan "${pendingDelete.label}" akan dihapus permanen.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
