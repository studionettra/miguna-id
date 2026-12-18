import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AdminPagination } from '@/components/admin-pagination';

export default function AdminTicketsIndex({
    tickets,
    filters,
}: {
    tickets: any;
    filters: { status?: string };
}) {
    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Tiket Bantuan', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tiket Bantuan | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Tiket Bantuan Pelanggan"
                    description="Kelola pertanyaan teknis dan kendala pesanan member secara terstruktur."
                />

                <div className="flex gap-2">
                    {[
                        { value: '', label: 'Semua' },
                        { value: 'open', label: 'Terbuka' },
                        { value: 'answered', label: 'Dijawab' },
                        { value: 'closed', label: 'Ditutup' },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            onClick={() =>
                                router.get(
                                    '/admin/tickets',
                                    { status: tab.value || undefined },
                                    { preserveState: true },
                                )
                            }
                            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                                (filters.status || '') === tab.value
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-muted-foreground'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                    <table className="w-full text-left text-sm">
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
                                        Belum ada tiket bantuan.
                                    </td>
                                </tr>
                            ) : (
                                tickets.data.map((ticket: any) => (
                                    <tr
                                        key={ticket.id}
                                        className="hover:bg-accent/50"
                                    >
                                        <td className="px-6 py-4 font-mono text-xs font-semibold">
                                            {ticket.ticket_number}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium">
                                                {ticket.user?.name}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {ticket.user?.email}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium">
                                            {ticket.subject}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold capitalize dark:bg-zinc-800">
                                                {ticket.status}
                                            </span>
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
