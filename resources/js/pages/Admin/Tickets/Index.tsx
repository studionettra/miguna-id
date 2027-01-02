import { FormEvent, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AdminPagination } from '@/components/admin-pagination';
import { TicketStatusBadge } from '@/components/ticket-status-badge';

type SlaStats = {
    open: number;
    answered: number;
    closed: number;
    high_priority_open: number;
    overdue_24h: number;
    avg_first_response_minutes: number | null;
};

function formatResponseDuration(minutes: number | null): string {
    if (minutes === null) return '-';
    if (minutes < 60) return `${Math.round(minutes)} mnt`;
    const hours = minutes / 60;
    return `${hours.toFixed(1).replace(/\.0$/, '')} jam`;
}

export default function AdminTicketsIndex({
    tickets,
    slaStats,
    filters,
}: {
    tickets: any;
    slaStats?: SlaStats;
    filters: { status?: string; search?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const selectedStatus = filters.status || '';

    const applyFilters = (nextSearch: string, nextStatus: string) => {
        router.get(
            '/admin/tickets',
            {
                search: nextSearch.trim() || undefined,
                status: nextStatus || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        applyFilters(search, selectedStatus);
    };

    const handleReset = () => {
        setSearch('');
        applyFilters('', '');
    };

    const hasActiveFilters = Boolean(filters.search || filters.status);

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Tiket Bantuan', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tiket Bantuan | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Tiket Bantuan Pelanggan"
                    description="Kelola pertanyaan dan kendala pesanan member."
                />

                {slaStats && (
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Menunggu Balasan
                            </p>
                            <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
                                {slaStats.open}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                {slaStats.high_priority_open} prioritas tinggi
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Belum Dibalas &gt;24 Jam
                            </p>
                            <p
                                className={`mt-1 text-2xl font-bold tabular-nums ${slaStats.overdue_24h > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}
                            >
                                {slaStats.overdue_24h}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                Menunggu tindak lanjut
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Rata-rata Respons Pertama
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {formatResponseDuration(
                                    slaStats.avg_first_response_minutes,
                                )}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                Kecepatan balasan pertama staf
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Sudah Dibalas &amp; Selesai
                            </p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {slaStats.answered + slaStats.closed}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                {slaStats.answered} sudah dibalas ·{' '}
                                {slaStats.closed} selesai
                            </p>
                        </div>
                    </div>
                )}

                <div className="border-border bg-card space-y-3 rounded-2xl border p-4 shadow-2xs">
                    <form
                        onSubmit={handleSearch}
                        className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center"
                    >
                        <div className="relative flex-1">
                            <Search className="text-muted-foreground absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nomor tiket, subjek, nama, atau email member..."
                                aria-label="Cari tiket bantuan"
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border py-2 pr-4 pl-10 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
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

                    <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto">
                        {[
                            { value: '', label: 'Semua' },
                            { value: 'open', label: 'Menunggu Balasan' },
                            { value: 'answered', label: 'Sudah Dibalas' },
                            { value: 'closed', label: 'Selesai' },
                        ].map((tab) => (
                            <button
                                key={tab.value}
                                type="button"
                                onClick={() => applyFilters(search, tab.value)}
                                className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    selectedStatus === tab.value
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-muted/40 text-muted-foreground text-xs font-semibold uppercase">
                                <tr>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Tiket
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Member
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Subjek
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Status
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {tickets.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="text-muted-foreground px-6 py-12 text-center"
                                        >
                                            {hasActiveFilters
                                                ? 'Tidak ada tiket yang sesuai filter.'
                                                : 'Belum ada tiket bantuan.'}
                                        </td>
                                    </tr>
                                ) : (
                                    tickets.data.map((ticket: any) => (
                                        <tr
                                            key={ticket.id}
                                            className="hover:bg-accent/50"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="font-mono text-xs font-semibold">
                                                    {ticket.ticket_number}
                                                </div>
                                                {ticket.priority === 'high' && (
                                                    <span className="mt-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                                                        Prioritas Tinggi
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium">
                                                    {ticket.user?.name}
                                                </div>
                                                <div className="text-muted-foreground text-xs">
                                                    {ticket.user?.email}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium">
                                                    {ticket.subject}
                                                </div>
                                                {(ticket.order ||
                                                    ticket.product) && (
                                                    <div className="text-muted-foreground mt-0.5 text-xs">
                                                        {ticket.order
                                                            ?.order_number &&
                                                            `#${ticket.order.order_number}`}
                                                        {ticket.order &&
                                                            ticket.product &&
                                                            ' · '}
                                                        {ticket.product?.title}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <TicketStatusBadge
                                                    status={ticket.status}
                                                />
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <Link
                                                    href={`/admin/tickets/${ticket.id}`}
                                                    className="text-primary text-xs font-semibold hover:underline"
                                                >
                                                    Detail &amp; Balas
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    {tickets.links && tickets.links.length > 3 && (
                        <div className="border-border border-t px-6 py-3">
                            <AdminPagination links={tickets.links} />
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
