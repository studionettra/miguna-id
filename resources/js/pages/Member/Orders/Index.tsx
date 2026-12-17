import { Head, Link, router } from '@inertiajs/react';
import { Eye, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { PageHeader } from '@/components/page-header';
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
                            placeholder="Cari nomor pesanan atau nama produk..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                        />
                    </div>

                    <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
                        <select
                            value={status}
                            onChange={(e) => {
                                const next = e.target.value;
                                setStatus(next);
                                applyFilters(search, next);
                            }}
                            className="border-border focus:border-primary focus:ring-primary/20 bg-muted/40 text-foreground block w-full rounded-xl border py-2 pr-8 pl-3 text-sm transition-all focus:ring-2 focus:outline-hidden sm:w-44"
                        >
                            <option value="">Semua Status</option>
                            <option value="paid">Lunas</option>
                            <option value="pending">Menunggu</option>
                            <option value="cancelled">Dibatalkan</option>
                            <option value="failed">Gagal</option>
                            <option value="expired">Kedaluwarsa</option>
                        </select>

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

            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                {orders.data.length > 0 ? (
                    <>
                        <div className="overflow-x-auto">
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
                            <div className="border-border bg-muted/40 flex flex-wrap items-center justify-center gap-1.5 border-t p-4">
                                {orders.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveState
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                        className={`rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${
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
            </div>
        </>
    );
}

OrdersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dasbor Member',
            href: member.dashboard(),
        },
        {
            title: 'Riwayat Pesanan',
            href: member.orders.index(),
        },
    ],
};
