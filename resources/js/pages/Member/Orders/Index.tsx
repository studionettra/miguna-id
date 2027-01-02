import { Head, Link, router } from '@inertiajs/react';
import { Eye, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { AdminPagination } from '@/components/admin-pagination';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { formatDate } from '@/lib/date';
import member from '@/routes/member';

type Order = {
    id: number;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    items: {
        id: number;
        product: {
            title: string;
        } | null;
    }[];
};

type PaginatedOrders = {
    data: Order[];
    current_page: number;
    last_page: number;
    total?: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
};

export default function OrdersIndex({
    orders,
    filters = { search: '', status: '' },
}: {
    orders: PaginatedOrders;
    filters?: { search?: string; status?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');

    const applyFilters = (nextSearch: string, nextStatus: string) => {
        router.get(
            '/member/orders',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters(search, status);
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        applyFilters('', '');
    };

    const hasActiveFilters = Boolean(filters.search || filters.status);

    return (
        <>
            <Head title="Riwayat Pesanan" />

            <PageHeader
                title="Riwayat Pesanan"
                description="Daftar semua transaksi yang pernah Anda lakukan di Miguna."
                badge={`${orders.total ?? orders.data.length} Transaksi`}
            />

            {/* Filter & Search Toolbar */}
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
                            placeholder="Cari nomor pesanan atau nama produk..."
                            aria-label="Cari pesanan"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
                        <AppSelect
                            value={status}
                            onChange={(next) => {
                                setStatus(next);
                                applyFilters(search, next);
                            }}
                            aria-label="Filter status pesanan"
                            tone="muted"
                            className="w-full sm:w-44"
                            options={[
                                { value: '', label: 'Semua Status' },
                                { value: 'paid', label: 'Lunas' },
                                { value: 'pending', label: 'Menunggu Bayar' },
                                { value: 'refunded', label: 'Refund' },
                                { value: 'cancelled', label: 'Dibatalkan' },
                                { value: 'failed', label: 'Gagal' },
                                { value: 'expired', label: 'Kedaluwarsa' },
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
                {orders.data.length > 0 ? (
                    <>
                        {/* Mobile Card List */}
                        <div className="divide-border divide-y md:hidden">
                            {orders.data.map((order) => (
                                <div
                                    key={order.id}
                                    className="hover:bg-accent/50 space-y-3 p-4 transition-colors"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-foreground font-mono text-xs font-semibold">
                                            {order.order_number}
                                        </span>
                                        <OrderStatusBadge
                                            status={order.status}
                                        />
                                    </div>
                                    <p className="text-foreground line-clamp-2 text-sm font-medium">
                                        {order.items[0]?.product?.title ||
                                            'Produk Digital'}
                                        {order.items.length > 1
                                            ? ` (+${order.items.length - 1} item)`
                                            : ''}
                                    </p>
                                    <div className="flex items-center justify-between gap-3 pt-1">
                                        <div className="min-w-0">
                                            <p className="text-foreground text-sm font-bold tabular-nums">
                                                Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(order.total_amount)}
                                            </p>
                                            <p className="text-muted-foreground text-[11px]">
                                                {formatDate(order.created_at)}
                                            </p>
                                        </div>
                                        <Link
                                            href={`/member/orders/${order.id}`}
                                            className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-2xs transition-colors"
                                        >
                                            <Eye className="size-3.5" />
                                            <span>Detail</span>
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                                <thead className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold tracking-wider uppercase">
                                    <tr>
                                        <th scope="col" className="px-6 py-3.5">
                                            Nomor Pesanan
                                        </th>
                                        <th scope="col" className="px-6 py-3.5">
                                            Tanggal
                                        </th>
                                        <th scope="col" className="px-6 py-3.5">
                                            Item
                                        </th>
                                        <th scope="col" className="px-6 py-3.5">
                                            Total
                                        </th>
                                        <th scope="col" className="px-6 py-3.5">
                                            Status
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-6 py-3.5 text-right"
                                        >
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {orders.data.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="hover:bg-accent transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <span className="text-foreground font-mono text-xs font-semibold">
                                                    {order.order_number}
                                                </span>
                                            </td>
                                            <td className="text-muted-foreground px-6 py-4 text-xs">
                                                {formatDate(order.created_at)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div
                                                    className="text-foreground max-w-[240px] truncate"
                                                    title={order.items
                                                        .map(
                                                            (i) =>
                                                                i.product
                                                                    ?.title ||
                                                                'Produk Digital',
                                                        )
                                                        .join(', ')}
                                                >
                                                    {order.items[0]?.product
                                                        ?.title ||
                                                        'Produk Digital'}{' '}
                                                    {order.items.length > 1
                                                        ? `(+${order.items.length - 1} item)`
                                                        : ''}
                                                </div>
                                            </td>
                                            <td className="text-foreground px-6 py-4 font-semibold">
                                                Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(order.total_amount)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <OrderStatusBadge
                                                    status={order.status}
                                                />
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <Link
                                                    href={`/member/orders/${order.id}`}
                                                    className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors"
                                                >
                                                    <Eye className="size-3.5" />
                                                    <span>Detail</span>
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {orders.last_page > 1 && (
                            <div className="border-border bg-muted/40 border-t p-4">
                                <AdminPagination
                                    links={orders.links}
                                    activeClassName="bg-[#ED2144] text-white font-semibold"
                                    linkClassName="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors"
                                    inactiveClassName="border-border bg-card text-foreground/90 hover:bg-accent border"
                                    disabledClassName="border-border bg-muted/40 text-muted-foreground cursor-not-allowed rounded-xl border px-3 py-1.5 text-sm opacity-60"
                                />
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                        <div className="bg-muted mb-4 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                            <ShoppingBag className="size-6" />
                        </div>
                        <p className="text-foreground text-base font-semibold">
                            {hasActiveFilters
                                ? 'Tidak ada pesanan ditemukan'
                                : 'Belum ada riwayat transaksi'}
                        </p>
                        <p className="text-muted-foreground mt-1 mb-5 max-w-md text-xs">
                            {hasActiveFilters
                                ? 'Coba sesuaikan kata kunci pencarian atau filter status Anda.'
                                : 'Transaksi pembelian produk digital Anda akan tercatat di halaman ini.'}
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
                )}
            </div>
        </>
    );
}

OrdersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
        {
            title: 'Riwayat Pesanan',
            href: member.orders.index(),
        },
    ],
};
