import { FormEvent, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Info, Package, ShoppingBag } from 'lucide-react';
import InputError from '@/components/input-error';
import MemberLayout from '@/layouts/MemberLayout';
import { PageHeader } from '@/components/page-header';
import { TicketStatusBadge } from '@/components/ticket-status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime } from '@/lib/date';
import member from '@/routes/member';

export default function MemberTicketsShow({ ticket }: { ticket: any }) {
    const { errors } = usePage<{ errors?: Record<string, string> }>().props;
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [closeModalOpen, setCloseModalOpen] = useState(false);
    const [closing, setClosing] = useState(false);

    const handleReply = (e: FormEvent) => {
        e.preventDefault();
        if (!message.trim() || submitting) return;
        setSubmitting(true);
        router.post(
            `/member/tickets/${ticket.id}/reply`,
            { message },
            {
                preserveScroll: true,
                onSuccess: () => setMessage(''),
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const handleCloseTicket = () => {
        if (closing) return;
        setClosing(true);
        router.post(
            `/member/tickets/${ticket.id}/close`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setClosing(false);
                    setCloseModalOpen(false);
                },
            },
        );
    };

    const breadcrumbs = [
        { title: 'Dashboard Member', href: member.dashboard() },
        { title: 'Tiket Bantuan', href: member.tickets.index() },
        { title: ticket.ticket_number, href: '#' },
    ];

    return (
        <MemberLayout breadcrumbs={breadcrumbs}>
            <div className="space-y-6">
                <Head title={`Tiket ${ticket.ticket_number}`} />
                <PageHeader
                    title={`${ticket.ticket_number} — ${ticket.subject}`}
                    description={
                        ticket.priority === 'high'
                            ? 'Prioritas Tinggi'
                            : undefined
                    }
                    badge={<TicketStatusBadge status={ticket.status} />}
                >
                    <Link
                        href="/member/tickets"
                        className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Kembali ke Daftar</span>
                    </Link>

                    {ticket.status !== 'closed' && (
                        <Button
                            type="button"
                            variant="outline"
                            className="rounded-xl"
                            onClick={() => setCloseModalOpen(true)}
                        >
                            Tandai Selesai
                        </Button>
                    )}
                </PageHeader>

                {(ticket.order || ticket.product) && (
                    <div className="border-border bg-card flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-xs">
                        {ticket.order && (
                            <Link
                                href={`/member/orders/${ticket.order.id}`}
                                className="inline-flex items-center gap-1.5 font-medium text-[#ED2144] hover:underline dark:text-[#F85A89]"
                            >
                                <ShoppingBag className="size-3.5" />
                                <span>
                                    Pesanan #{ticket.order.order_number}
                                </span>
                            </Link>
                        )}
                        {ticket.product && (
                            <Link
                                href={
                                    ticket.product.slug
                                        ? `/products/${ticket.product.slug}`
                                        : '/member/products'
                                }
                                className="text-foreground inline-flex items-center gap-1.5 font-medium hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                            >
                                <Package className="size-3.5" />
                                <span>{ticket.product.title}</span>
                            </Link>
                        )}
                    </div>
                )}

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
                                    {reply.is_staff
                                        ? 'Tim Miguna'
                                        : reply.user?.name}
                                </span>
                                {reply.created_at && (
                                    <span className="text-muted-foreground text-[11px]">
                                        {formatDateTime(reply.created_at)}
                                    </span>
                                )}
                            </div>
                            <p className="break-words whitespace-pre-line">
                                {reply.message}
                            </p>
                        </div>
                    ))}
                </div>

                {ticket.status === 'closed' ? (
                    <div className="border-border bg-muted/40 text-muted-foreground flex items-center gap-2.5 rounded-2xl border px-4 py-3.5 text-xs">
                        <Info className="size-4 shrink-0" />
                        <span>
                            Tiket ini sudah selesai. Jika masih membutuhkan
                            bantuan, silakan buat tiket baru.
                        </span>
                    </div>
                ) : (
                    <form
                        onSubmit={handleReply}
                        className="border-border bg-card space-y-3 rounded-2xl border p-5"
                    >
                        <textarea
                            rows={3}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            aria-label="Tulis balasan tiket"
                            placeholder="Tulis balasan Anda..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border p-3 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                            required
                        />
                        <InputError message={errors?.message} />
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={submitting}
                            className="rounded-xl"
                        >
                            {submitting ? 'Mengirim...' : 'Kirim Balasan'}
                        </Button>
                    </form>
                )}

                <Dialog open={closeModalOpen} onOpenChange={setCloseModalOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Tandai Tiket Selesai?</DialogTitle>
                            <DialogDescription>
                                Setelah tiket ditandai selesai, Anda tidak dapat
                                mengirim balasan lagi pada percakapan ini.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCloseModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                disabled={closing}
                                onClick={handleCloseTicket}
                            >
                                {closing ? 'Menutup...' : 'Ya, Tandai Selesai'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </MemberLayout>
    );
}
