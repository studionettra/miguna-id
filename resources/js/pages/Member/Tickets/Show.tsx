import { FormEvent, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

export default function MemberTicketsShow({ ticket }: { ticket: any }) {
    const [message, setMessage] = useState('');

    const handleReply = (e: FormEvent) => {
        e.preventDefault();
        if (!message.trim()) return;
        router.post(
            `/member/tickets/${ticket.id}/reply`,
            { message },
            { preserveScroll: true, onSuccess: () => setMessage('') },
        );
    };

    return (
        <div className="space-y-6">
            <Head title={`Tiket ${ticket.ticket_number}`} />
            <div className="flex items-center justify-between gap-4">
                <PageHeader
                    title={`${ticket.ticket_number} — ${ticket.subject}`}
                    description={`Status: ${ticket.status}`}
                />
                {ticket.status !== 'closed' && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                            router.post(`/member/tickets/${ticket.id}/close`)
                        }
                    >
                        Tutup Tiket
                    </Button>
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
                        <div className="mb-1 text-xs font-semibold">
                            {reply.is_staff ? 'Tim Miguna' : reply.user?.name}
                        </div>
                        <p className="whitespace-pre-line">{reply.message}</p>
                    </div>
                ))}
            </div>

            {ticket.status !== 'closed' && (
                <form
                    onSubmit={handleReply}
                    className="border-border bg-card space-y-3 rounded-2xl border p-5"
                >
                    <textarea
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tulis balasan Anda..."
                        className="border-input bg-background w-full rounded-xl border p-3 text-sm"
                        required
                    />
                    <Button type="submit">Kirim Balasan</Button>
                </form>
            )}
        </div>
    );
}
