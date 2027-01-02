import { Head, Link, router } from '@inertiajs/react';
import { Edit, History, Plus, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatDateTime } from '@/lib/date';
import admin from '@/routes/admin';

export default function CouponsIndex({
    coupons,
    filters = {},
}: {
    coupons: any;
    filters?: { search?: string; status?: string; type?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [type, setType] = useState(filters.type || '');
    const [usageModalCoupon, setUsageModalCoupon] = useState<any>(null);
    const [pendingDelete, setPendingDelete] = useState<{
        id: number;
        code: string;
    } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const applyFilters = (
        nextSearch: string,
        nextStatus: string,
        nextType: string,
    ) => {
        router.get(
            admin.coupons.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
                ...(nextType ? { type: nextType } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters(search, status, type);
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        setType('');
        applyFilters('', '', '');
    };

    const executeDelete = () => {
        if (!pendingDelete) return;
        router.delete(admin.coupons.destroy(pendingDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setPendingDelete(null);
            },
        });
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.status || filters.type,
    );

    const isExpired = (coupon: any): boolean => {
        if (!coupon.valid_until) return false;
        return new Date(coupon.valid_until).getTime() < Date.now();
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Kupon Diskon', href: admin.coupons.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Kupon Diskon | Admin" />

            <PageHeader
                title="Kupon Diskon"
                description="Kelola kupon promosi dan potongan harga pelanggan."
            >
                <Link
                    href={admin.coupons.create()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Buat Kupon
                </Link>
            </PageHeader>

            {/* Filter & Search Toolbar */}
            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-stretch gap-3 lg:flex-row lg:flex-wrap lg:items-center"
                >
                    <div className="relative min-w-0 flex-1 lg:min-w-[220px]">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            id="search"
                            name="search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari kode kupon atau deskripsi..."
                            aria-label="Cari kupon"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <AppSelect
                            value={status}
                            onChange={(next) => {
                                setStatus(next);
                                applyFilters(search, next, type);
                            }}
                            aria-label="Filter status kupon"
                            tone="muted"
                            className="w-full sm:w-40"
                            options={[
                                { value: '', label: 'Semua Status' },
                                { value: 'active', label: 'Aktif' },
                                { value: 'inactive', label: 'Nonaktif' },
                                { value: 'expired', label: 'Kedaluwarsa' },
                            ]}
                        />
                        <AppSelect
                            value={type}
                            onChange={(next) => {
                                setType(next);
                                applyFilters(search, status, next);
                            }}
                            aria-label="Filter tipe kupon"
                            tone="muted"
                            className="w-full sm:w-44"
                            options={[
                                { value: '', label: 'Semua Tipe' },
                                { value: 'public', label: 'Kupon Publik' },
                                {
                                    value: 'referral',
                                    label: 'Kupon Referral',
                                },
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

            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                <div className="flex-1 overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-muted/40 dark:text-muted-foreground text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                            <tr>
                                <th className="border-border border-b px-6 py-5">
                                    Kode
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Deskripsi &amp; Masa Berlaku
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Tipe / Nilai
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Syarat &amp; Cakupan
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Kuota &amp; Pemakaian
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Status
                                </th>
                                <th className="border-border border-b px-6 py-5 text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {coupons.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="text-muted-foreground px-6 py-16 text-center"
                                    >
                                        <p className="text-foreground text-lg font-medium">
                                            {hasActiveFilters
                                                ? 'Tidak ada kupon yang sesuai filter'
                                                : 'Belum ada kupon diskon'}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                coupons.data.map((coupon: any) => {
                                    const expired = isExpired(coupon);
                                    return (
                                        <tr
                                            key={coupon.id}
                                            className="hover:bg-accent transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="text-foreground font-mono font-medium">
                                                    {coupon.code}
                                                </div>
                                                {coupon.owner_user_id && (
                                                    <div className="mt-1 flex flex-wrap items-center gap-1">
                                                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                            Referral
                                                        </span>
                                                        {coupon.owner?.name && (
                                                            <span className="text-muted-foreground text-[11px]">
                                                                {
                                                                    coupon.owner
                                                                        .name
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-foreground max-w-[220px] truncate text-xs font-medium">
                                                    {coupon.description || '-'}
                                                </div>
                                                <div className="text-muted-foreground mt-0.5 text-[11px]">
                                                    {coupon.valid_from ||
                                                    coupon.valid_until ? (
                                                        <>
                                                            {coupon.valid_from
                                                                ? formatDate(
                                                                      coupon.valid_from,
                                                                  )
                                                                : 'Sekarang'}{' '}
                                                            &ndash;{' '}
                                                            {coupon.valid_until
                                                                ? formatDate(
                                                                      coupon.valid_until,
                                                                  )
                                                                : 'Tanpa batas'}
                                                        </>
                                                    ) : (
                                                        'Tanpa batas waktu'
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {coupon.discount_type ===
                                                'percentage' ? (
                                                    `${coupon.discount_amount}%`
                                                ) : coupon.discount_type ===
                                                  'fixed_price' ? (
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="text-foreground font-semibold">
                                                            Rp{' '}
                                                            {new Intl.NumberFormat(
                                                                'id-ID',
                                                            ).format(
                                                                coupon.discount_amount,
                                                            )}{' '}
                                                            / item
                                                        </span>
                                                        <span className="text-[10px] font-medium text-rose-600 dark:text-[#F85A89]">
                                                            Harga Flat
                                                        </span>
                                                    </div>
                                                ) : (
                                                    `Rp ${new Intl.NumberFormat('id-ID').format(coupon.discount_amount)}`
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-0.5 text-xs">
                                                    <span className="text-foreground/90 font-medium">
                                                        {coupon.applies_to ===
                                                        'products'
                                                            ? `Produk Tertentu (${coupon.products_count ?? 0})`
                                                            : coupon.applies_to ===
                                                                'categories'
                                                              ? `Kategori Tertentu (${coupon.categories_count ?? 0})`
                                                              : 'Semua Produk'}
                                                    </span>
                                                    {coupon.min_purchase ? (
                                                        <span className="text-zinc-400">
                                                            Min. Rp{' '}
                                                            {new Intl.NumberFormat(
                                                                'id-ID',
                                                            ).format(
                                                                coupon.min_purchase,
                                                            )}
                                                        </span>
                                                    ) : null}
                                                    {coupon.max_uses_per_user ? (
                                                        <span className="text-zinc-400">
                                                            Maks.{' '}
                                                            {
                                                                coupon.max_uses_per_user
                                                            }
                                                            x / pembeli
                                                        </span>
                                                    ) : null}
                                                    {coupon.require_login ? (
                                                        <span className="mt-0.5 inline-flex w-fit items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                                            Wajib Login
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span>
                                                        Terpakai:{' '}
                                                        {coupon.used_count}
                                                    </span>
                                                    <span className="text-xs text-zinc-400">
                                                        Maks.:{' '}
                                                        {coupon.max_uses
                                                            ? coupon.max_uses
                                                            : 'Tanpa batas'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                            expired
                                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                                                : coupon.is_active
                                                                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                        }`}
                                                    >
                                                        {expired
                                                            ? 'Kedaluwarsa'
                                                            : coupon.is_active
                                                              ? 'Aktif'
                                                              : 'Nonaktif'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setUsageModalCoupon(
                                                                coupon,
                                                            )
                                                        }
                                                        title="Riwayat Penggunaan"
                                                        aria-label={`Riwayat penggunaan ${coupon.code}`}
                                                        className="cursor-pointer rounded-md p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                                    >
                                                        <History className="h-4 w-4" />
                                                    </button>
                                                    <Link
                                                        href={admin.coupons.edit(
                                                            coupon.id,
                                                        )}
                                                        title="Edit Kupon"
                                                        aria-label={`Edit kupon ${coupon.code}`}
                                                        className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPendingDelete({
                                                                id: coupon.id,
                                                                code: coupon.code,
                                                            })
                                                        }
                                                        title="Hapus Kupon"
                                                        aria-label={`Hapus kupon ${coupon.code}`}
                                                        className="cursor-pointer rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
                {coupons.links && coupons.links.length > 3 && (
                    <div className="border-border bg-muted/40 border-t p-4">
                        <AdminPagination
                            links={coupons.links}
                            activeClassName="bg-primary text-primary-foreground shadow-sm"
                            className="flex flex-wrap items-center justify-center gap-1 text-sm font-medium"
                        />
                    </div>
                )}
            </div>

            <Dialog
                open={usageModalCoupon !== null}
                onOpenChange={(open) => {
                    if (!open) setUsageModalCoupon(null);
                }}
            >
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>
                            Riwayat Penggunaan —{' '}
                            <span className="font-mono">
                                {usageModalCoupon?.code}
                            </span>
                        </DialogTitle>
                        <DialogDescription>
                            Menampilkan hingga 20 penggunaan terbaru dari total{' '}
                            {usageModalCoupon?.usages_count ??
                                usageModalCoupon?.used_count ??
                                0}{' '}
                            pemakaian tercatat.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-80 overflow-y-auto">
                        {usageModalCoupon?.usages &&
                        usageModalCoupon.usages.length > 0 ? (
                            <div className="divide-border divide-y text-xs">
                                {usageModalCoupon.usages.map((usage: any) => (
                                    <div
                                        key={usage.id}
                                        className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                                    >
                                        <div>
                                            {usage.order ? (
                                                <Link
                                                    href={`/admin/orders/${usage.order.id}`}
                                                    className="font-mono font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                                >
                                                    #{usage.order.order_number}
                                                </Link>
                                            ) : (
                                                <span className="font-mono font-semibold">
                                                    Pesanan #{usage.order_id}
                                                </span>
                                            )}
                                            <p className="text-muted-foreground">
                                                {usage.user?.name
                                                    ? `${usage.user.name} (${usage.user.email})`
                                                    : usage.customer_email ||
                                                      'Tanpa Akun'}
                                            </p>
                                            {usage.created_at && (
                                                <p className="text-muted-foreground text-[11px]">
                                                    {formatDateTime(
                                                        usage.created_at,
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            {usage.order && (
                                                <>
                                                    <OrderStatusBadge
                                                        status={
                                                            usage.order.status
                                                        }
                                                    />
                                                    <p className="text-foreground mt-1 font-semibold">
                                                        Rp{' '}
                                                        {new Intl.NumberFormat(
                                                            'id-ID',
                                                        ).format(
                                                            usage.order
                                                                .total_amount,
                                                        )}
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground py-8 text-center text-sm">
                                Belum ada catatan penggunaan kupon ini.
                            </p>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDelete(null);
                }}
                title="Hapus Kupon Diskon?"
                description={
                    pendingDelete
                        ? `Kupon "${pendingDelete.code}" akan dihapus permanen.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
