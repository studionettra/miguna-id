import { FormEvent, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Package, Phone, ShoppingBag, User } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { TicketStatusBadge } from '@/components/ticket-status-badge';
import { AppSelect } from '@/components/ui/app-select';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/date';

export default function AdminTicketsShow({ ticket }: { ticket: any }) {
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleReply = (e: FormEvent) => {
        e.preventDefault();
        if (!message.trim()) return;
        setSubmitting(true);
        router.post(
            `/admin/tickets/${ticket.id}/reply`,
            { message },
            {
                preserveScroll: true,
                onSuccess: () => setMessage(''),
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Tiket Bantuan', href: '/admin/tickets' },
        { title: ticket.ticket_number, href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Tiket ${ticket.ticket_number} | Admin`} />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title={`${ticket.ticket_number} — ${ticket.subject}`}
                    description={`Member: ${ticket.user?.name} (${ticket.user?.email})${ticket.priority === 'high' ? ' · Prioritas Tinggi' : ''}`}
                    badge={<TicketStatusBadge status={ticket.status} />}
                >
                    <Link
                        href="/admin/tickets"
                        className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Kembali</span>
                    </Link>

                    <AppSelect
                        value={ticket.status}
                        onChange={(val) =>
                            router.patch(
                                `/admin/tickets/${ticket.id}/status`,
                                { status: val },
                                { preserveScroll: true },
                            )
                        }
                        aria-label="Ubah status tiket"
                        size="sm"
                        className="w-44"
                        options={[
                            { value: 'open', label: 'Menunggu Balasan' },
                            { value: 'answered', label: 'Sudah Dibalas' },
                            { value: 'closed', label: 'Selesai' },
                        ]}
                    />
                </PageHeader>

                {/* Context Bar */}
                <div className="border-border bg-card flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border px-5 py-3.5 text-xs shadow-2xs">
                    {ticket.user && (
                        <Link
                            href={`/admin/members/${ticket.user.id}/edit`}
                            className="text-foreground inline-flex items-center gap-1.5 font-medium hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                        >
                            <User className="size-3.5 text-zinc-400" />
                            <span>
                                {ticket.user.name} ({ticket.user.email})
                            </span>
                        </Link>
                    )}
                    {ticket.user?.phone && (
                        <span className="text-muted-foreground inline-flex items-center gap-1.5">
                            <Phone className="size-3.5" />
                            <span>{ticket.user.phone}</span>
                        </span>
                    )}
                    {ticket.order && (
                        <Link
                            href={`/admin/orders/${ticket.order.id}`}
                            className="inline-flex items-center gap-1.5 font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                        >
                            <ShoppingBag className="size-3.5" />
                            <span>Pesanan #{ticket.order.order_number}</span>
                        </Link>
                    )}
                    {ticket.product && (
                        <Link
                            href={`/admin/products/${ticket.product.id}/edit`}
                            className="text-foreground inline-flex items-center gap-1.5 font-medium hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                        >
                            <Package className="size-3.5 text-zinc-400" />
                            <span>{ticket.product.title}</span>
                        </Link>
                    )}
                </div>

                <div className="space-y-3">
                    {ticket.replies?.map((reply: any) => (
                        <div
                            key={reply.id}
                            className={`rounded-2xl border p-4 text-sm ${
                                reply.is_staff
                                    ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/40 dark:bg-rose-950/20'
                                    : 'border-border bg-card'
                            }`}
                        >
                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold">
                                    {reply.user?.name}{' '}
                                    {reply.is_staff
                                        ? '(Staf Miguna)'
                                        : '(Member)'}
                                </span>
                                {reply.created_at && (
                                    <span className="text-muted-foreground text-[11px]">
                                        {formatDateTime(reply.created_at)}
                                    </span>
                                )}
                            </div>
                            <p className="break-words whitespace-pre-line text-zinc-700 dark:text-zinc-300">
                                {reply.message}
                            </p>
                        </div>
                    ))}
                </div>

                <form
                    onSubmit={handleReply}
                    className="border-border bg-card space-y-3 rounded-2xl border p-5"
                >
                    <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        aria-label="Balasan untuk member"
                        placeholder="Tulis balasan untuk member..."
                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border p-3 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        required
                    />
                    <Button
                        type="submit"
                        variant="primary"
                        disabled={submitting}
                        className="rounded-xl"
                    >
                        {submitting ? 'Mengirim...' : 'Kirim Balasan'}
                    </Button>
                </form>
            </div>
        </AdminLayout>
    );
}
