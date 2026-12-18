import { FormEvent, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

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
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Tiket Bantuan', href: '/admin/tickets' },
        { title: ticket.ticket_number, href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Tiket ${ticket.ticket_number} | Admin`} />
            <div className="flex flex-1 flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <PageHeader
                        title={`${ticket.ticket_number} — ${ticket.subject}`}
                        description={`Member: ${ticket.user?.name} (${ticket.user?.email})`}
                    />
                    <select
                        value={ticket.status}
                        onChange={(e) =>
                            router.patch(
                                `/admin/tickets/${ticket.id}/status`,
                                { status: e.target.value },
                                { preserveScroll: true },
                            )
                        }
                        className="border-input bg-background rounded-xl border px-3 py-2 text-xs font-semibold"
                    >
                        <option value="open">Terbuka</option>
                        <option value="answered">Dijawab</option>
                        <option value="closed">Ditutup</option>
                    </select>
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
                            <div className="mb-1 text-xs font-semibold">
                                {reply.user?.name}{' '}
                                {reply.is_staff ? '(Staf Miguna)' : '(Member)'}
                            </div>
                            <p className="whitespace-pre-line text-zinc-700 dark:text-zinc-300">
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
                        placeholder="Tulis balasan staf untuk member..."
                        className="border-input bg-background w-full rounded-xl border p-3 text-sm"
                        required
                    />
                    <Button type="submit" disabled={submitting}>
                        Kirim Balasan
                    </Button>
                </form>
            </div>
        </AdminLayout>
    );
}
