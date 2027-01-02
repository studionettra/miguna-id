import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Eye, Search, Filter, ShoppingBag, FileDown, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { DateInput } from '@/components/ui/date-input';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDate } from '@/lib/date';
import admin from '@/routes/admin';

export default function OrdersIndex({
    orders,
    filters,
}: {
    orders: any;
    filters: any;
}) {
    const { can } = usePermissions();
    const canFinance = can('manage-finance');
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [startDate, setStartDate] = useState(filters.start_date || '');
    const [endDate, setEndDate] = useState(filters.end_date || '');
    const [dateBasis, setDateBasis] = useState(
        filters.date_basis || 'created_at',
    );

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Pesanan', href: admin.orders.index() },
    ];

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/orders',
            {
                search: search.trim() || undefined,
                status: status !== 'all' ? status : undefined,
                start_date: startDate || undefined,
                end_date: endDate || undefined,
                date_basis: dateBasis !== 'created_at' ? dateBasis : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('all');
        setStartDate('');
        setEndDate('');
        setDateBasis('created_at');
        router.get('/admin/orders', {}, { preserveState: true, replace: true });
    };

    const hasActiveFilters = Boolean(
        filters.search ||
        (filters.status && filters.status !== 'all') ||
        filters.start_date ||
        filters.end_date ||
        (filters.date_basis && filters.date_basis !== 'created_at'),
    );

    const exportParams = new URLSearchParams();
    if (search) exportParams.set('search', search);
    if (status && status !== 'all') exportParams.set('status', status);
    if (startDate) exportParams.set('start_date', startDate);
    if (endDate) exportParams.set('end_date', endDate);
    if (dateBasis && dateBasis !== 'created_at')
        exportParams.set('date_basis', dateBasis);
    const exportUrl = `/admin/orders/export${exportParams.toString() ? `?${exportParams.toString()}` : ''}`;

    const formatRupiah = (val: number) => {
        return new Intl.NumberFormat('id-ID', {
            maximumFractionDigits: 0,
        }).format(Number(val));
    };

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Pesanan | Admin" />

            <PageHeader
                title="Manajemen Pesanan"
                description="Kelola daftar transaksi, status pembayaran, dan ekspor laporan pesanan."
                badge={`${orders.total ?? orders.data?.length ?? 0} Transaksi`}
            >
                {canFinance && (
                    <a
                        href={exportUrl}
                        className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xs transition-colors"
                    >
                        <FileDown className="size-4" />
                        Ekspor CSV
                    </a>
                )}
            </PageHeader>

            {/* Filter & Search Toolbar */}
            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-stretch justify-between gap-3 xl:flex-row xl:items-center"
                >
                    <div className="relative min-w-0 flex-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            id="search"
                            name="search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari no. pesanan, nama, email pelanggan..."
                            aria-label="Cari pesanan"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2 xl:w-auto">
                        <AppSelect
                            id="date_basis"
                            name="date_basis"
                            aria-label="Basis tanggal"
                            value={dateBasis}
                            onChange={setDateBasis}
                            tone="muted"
                            className="w-full sm:w-36"
                            popoverMinWidth={150}
                            options={[
                                { value: 'created_at', label: 'Tgl. Dibuat' },
                                { value: 'paid_at', label: 'Tgl. Lunas' },
                            ]}
                        />
                        <DateInput
                            value={startDate}
                            onChange={setStartDate}
                            aria-label="Tanggal mulai"
                            className="bg-muted/40 py-2"
                        />
                        <DateInput
                            value={endDate}
                            onChange={setEndDate}
                            aria-label="Tanggal akhir"
                            className="bg-muted/40 py-2"
                        />
                        <AppSelect
                            id="status"
                            name="status"
                            aria-label="Filter status pesanan"
                            value={status}
                            onChange={setStatus}
                            tone="muted"
                            className="w-full sm:w-44"
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                { value: 'paid', label: 'Lunas' },
                                { value: 'pending', label: 'Menunggu' },
                                { value: 'failed', label: 'Gagal' },
                                { value: 'expired', label: 'Kedaluwarsa' },
                                { value: 'cancelled', label: 'Dibatalkan' },
                                { value: 'refunded', label: 'Refund' },
                            ]}
                        />

                        <button
                            type="submit"
                            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                        >
                            <Filter className="size-3.5" />
                            <span>Filter</span>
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

            {/* Orders Table Container */}
            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                <div className="overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                        <thead className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold tracking-wider uppercase">
                            <tr>
                                <th className="px-6 py-3.5">No. Pesanan</th>
                                <th className="px-6 py-3.5">Pelanggan</th>
                                <th className="px-6 py-3.5">Total</th>
                                <th className="px-6 py-3.5">Status</th>
                                <th className="px-6 py-3.5">Tanggal</th>
                                <th className="px-6 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {orders.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="text-muted-foreground px-6 py-16 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                                                <ShoppingBag className="size-6" />
                                            </div>
                                            <p className="text-foreground text-base font-medium">
                                                Tidak ada transaksi ditemukan
                                            </p>
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Coba sesuaikan kata kunci
                                                pencarian atau filter status
                                                Anda.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                orders.data.map((order: any) => (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-accent transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <span className="text-foreground font-mono text-xs font-semibold">
                                                {order.order_number}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="text-foreground font-medium">
                                                    {order.customer_name ||
                                                        order.user?.name ||
                                                        'Tanpa Akun'}
                                                </span>
                                                <span className="text-muted-foreground text-xs">
                                                    {order.customer_email ||
                                                        order.user?.email}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="text-foreground px-6 py-4 font-semibold">
                                            Rp{' '}
                                            {formatRupiah(order.total_amount)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {order.status === 'paid' && (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                    <span className="size-1.5 rounded-full bg-emerald-500"></span>
                                                    Lunas
                                                </span>
                                            )}
                                            {order.status === 'pending' && (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
                                                    <span className="size-1.5 rounded-full bg-amber-500"></span>
                                                    Menunggu
                                                </span>
                                            )}
                                            {order.status === 'failed' && (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
                                                    <span className="size-1.5 rounded-full bg-rose-500"></span>
                                                    Gagal
                                                </span>
                                            )}
                                            {order.status === 'expired' && (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-700 dark:border-orange-800/40 dark:bg-orange-950/40 dark:text-orange-400">
                                                    <span className="size-1.5 rounded-full bg-orange-500"></span>
                                                    Kedaluwarsa
                                                </span>
                                            )}
                                            {order.status === 'cancelled' && (
                                                <span className="bg-muted text-muted-foreground inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                    Dibatalkan
                                                </span>
                                            )}
                                            {order.status === 'refunded' && (
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                                                    Refund
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-muted-foreground px-6 py-4 text-xs">
                                            {formatDate(order.created_at)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <Link
                                                href={`/admin/orders/${order.id}`}
                                                className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors"
                                                title="Lihat Rincian Pesanan"
                                            >
                                                <Eye className="size-3.5" />
                                                <span>Detail</span>
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {orders.links && orders.links.length > 3 && (
                    <div className="border-border bg-muted/40 flex flex-col items-center justify-between gap-3 border-t px-4 py-3.5 sm:flex-row sm:px-6">
                        <span className="text-muted-foreground text-xs">
                            Menampilkan{' '}
                            <span className="text-foreground font-medium">
                                {orders.from ?? 0}
                            </span>{' '}
                            sampai{' '}
                            <span className="text-foreground font-medium">
                                {orders.to ?? 0}
                            </span>{' '}
                            dari{' '}
                            <span className="text-foreground font-medium">
                                {orders.total}
                            </span>{' '}
                            data
                        </span>
                        <AdminPagination
                            links={orders.links}
                            linkClassName="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
                            disabledClassName="cursor-not-allowed rounded-lg px-2.5 py-1 text-xs text-zinc-300 dark:text-zinc-600"
                            className="flex flex-wrap items-center justify-center gap-1"
                        />
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
