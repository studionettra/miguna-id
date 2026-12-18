import { FormEvent, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';

export default function MemberTicketsIndex({
    tickets,
    orders,
    products,
}: {
    tickets: any;
    orders: any[];
    products: any[];
}) {
    const [showForm, setShowForm] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        subject: '',
        order_id: '',
        product_id: '',
        message: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/member/tickets', {
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    return (
        <div className="space-y-6">
            <Head title="Tiket Bantuan" />
            <div className="flex items-center justify-between gap-4">
                <PageHeader
                    title="Tiket Bantuan"
                    description="Ajukan pertanyaan atau kendala terkait pesanan dan produk Anda."
                />
                <Button type="button" onClick={() => setShowForm((v) => !v)}>
                    {showForm ? 'Tutup Form' : 'Buat Tiket Baru'}
                </Button>
            </div>

            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="border-border bg-card space-y-4 rounded-2xl border p-6"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="ticket-subject">Subjek</Label>
                        <Input
                            id="ticket-subject"
                            value={data.subject}
                            onChange={(e) => setData('subject', e.target.value)}
                            required
                        />
                        <InputError message={errors.subject} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="ticket-order">
                                Terkait Pesanan (Opsional)
                            </Label>
                            <select
                                id="ticket-order"
                                value={data.order_id}
                                onChange={(e) =>
                                    setData('order_id', e.target.value)
                                }
                                className="border-input bg-background h-10 rounded-xl border px-3 text-sm"
                            >
                                <option value="">-- Pilih Pesanan --</option>
                                {orders.map((o) => (
                                    <option key={o.id} value={o.id}>
                                        #{o.order_number}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="ticket-product">
                                Terkait Produk (Opsional)
                            </Label>
                            <select
                                id="ticket-product"
                                value={data.product_id}
                                onChange={(e) =>
                                    setData('product_id', e.target.value)
                                }
                                className="border-input bg-background h-10 rounded-xl border px-3 text-sm"
                            >
                                <option value="">-- Pilih Produk --</option>
                                {products.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.title}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="ticket-message">
                            Detail Kendala / Pertanyaan
                        </Label>
                        <textarea
                            id="ticket-message"
                            rows={4}
                            value={data.message}
                            onChange={(e) => setData('message', e.target.value)}
                            className="border-input bg-background rounded-xl border p-3 text-sm"
                            required
                        />
                        <InputError message={errors.message} />
                    </div>
                    <Button type="submit" disabled={processing}>
                        Kirim Tiket
                    </Button>
                </form>
            )}

            <div className="border-border bg-card divide-border divide-y rounded-2xl border">
                {tickets.data.length === 0 ? (
                    <div className="text-muted-foreground p-10 text-center text-sm">
                        Belum ada tiket bantuan.
                    </div>
                ) : (
                    tickets.data.map((ticket: any) => (
                        <Link
                            key={ticket.id}
                            href={`/member/tickets/${ticket.id}`}
                            className="hover:bg-accent/50 flex items-center justify-between p-4 transition-colors"
                        >
                            <div>
                                <p className="font-mono text-xs text-zinc-500">
                                    {ticket.ticket_number}
                                </p>
                                <p className="font-semibold">
                                    {ticket.subject}
                                </p>
                            </div>
                            <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold capitalize dark:bg-zinc-800">
                                {ticket.status}
                            </span>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}
