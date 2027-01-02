import { FormEvent, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import MemberLayout from '@/layouts/MemberLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { TicketStatusBadge } from '@/components/ticket-status-badge';
import { AppSelect } from '@/components/ui/app-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { formatDateTime } from '@/lib/date';
import member from '@/routes/member';

export default function MemberTicketsIndex({
    tickets,
    orders,
    products,
    filters = { search: '', status: '' },
    prefill = { order_id: '', product_id: '' },
}: {
    tickets: any;
    orders: any[];
    products: any[];
    filters?: { search?: string; status?: string };
    prefill?: { order_id?: string; product_id?: string };
}) {
    const hasPrefill = Boolean(prefill?.order_id || prefill?.product_id);
    const [showForm, setShowForm] = useState(hasPrefill);
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');

    const { data, setData, post, processing, errors, reset } = useForm({
        subject: '',
        order_id: prefill?.order_id || '',
        product_id: prefill?.product_id || '',
        priority: 'normal',
        message: '',
    });

    const applyFilters = (nextSearch: string, nextStatus: string) => {
        router.get(
            '/member/tickets',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleFilterSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters(search, status);
    };

    const handleResetFilters = () => {
        setSearch('');
        setStatus('');
        applyFilters('', '');
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/member/tickets', {
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    const hasActiveFilters = Boolean(filters.search || filters.status);

    const breadcrumbs = [
        { title: 'Dashboard Member', href: member.dashboard() },
        { title: 'Tiket Bantuan', href: member.tickets.index() },
    ];

    return (
        <MemberLayout breadcrumbs={breadcrumbs}>
            <div className="space-y-6">
                <Head title="Tiket Bantuan" />
                <PageHeader
                    title="Tiket Bantuan"
                    description="Ajukan pertanyaan atau kendala terkait pesanan dan produk Anda."
                >
                    <Button
                        type="button"
                        variant="primary"
                        onClick={() => setShowForm((v) => !v)}
                        className="rounded-xl"
                    >
                        {showForm ? 'Batal' : 'Buat Tiket Baru'}
                    </Button>
                </PageHeader>

                {showForm && (
                    <form
                        onSubmit={handleSubmit}
                        className="border-border bg-card space-y-4 rounded-2xl border p-6"
                    >
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="ticket-subject">Subjek</Label>
                                <Input
                                    id="ticket-subject"
                                    value={data.subject}
                                    onChange={(e) =>
                                        setData('subject', e.target.value)
                                    }
                                    placeholder="Ringkasan kendala atau pertanyaan Anda"
                                    required
                                />
                                <InputError message={errors.subject} />
                            </div>
                            <div className="grid min-w-0 grid-cols-1 gap-2">
                                <Label htmlFor="ticket-priority">
                                    Prioritas
                                </Label>
                                <AppSelect
                                    id="ticket-priority"
                                    value={data.priority}
                                    onChange={(val) => setData('priority', val)}
                                    options={[
                                        { value: 'normal', label: 'Normal' },
                                        { value: 'high', label: 'Tinggi' },
                                    ]}
                                />
                                <InputError message={errors.priority} />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid min-w-0 grid-cols-1 gap-2">
                                <Label htmlFor="ticket-order">
                                    Pesanan Terkait
                                </Label>
                                <AppSelect
                                    id="ticket-order"
                                    value={String(data.order_id ?? '')}
                                    onChange={(val) => setData('order_id', val)}
                                    searchable
                                    searchPlaceholder="Cari nomor pesanan..."
                                    emptyMessage="Pesanan tidak ditemukan."
                                    options={[
                                        { value: '', label: 'Pilih pesanan' },
                                        ...orders.map((o) => ({
                                            value: String(o.id),
                                            label: `#${o.order_number}`,
                                        })),
                                    ]}
                                />
                            </div>
                            <div className="grid min-w-0 grid-cols-1 gap-2">
                                <Label htmlFor="ticket-product">
                                    Produk Terkait
                                </Label>
                                <AppSelect
                                    id="ticket-product"
                                    value={String(data.product_id ?? '')}
                                    onChange={(val) =>
                                        setData('product_id', val)
                                    }
                                    searchable
                                    searchPlaceholder="Cari nama produk..."
                                    emptyMessage="Produk tidak ditemukan."
                                    options={[
                                        { value: '', label: 'Pilih produk' },
                                        ...products.map((p) => ({
                                            value: String(p.id),
                                            label: p.title,
                                        })),
                                    ]}
                                />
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
                                onChange={(e) =>
                                    setData('message', e.target.value)
                                }
                                placeholder="Jelaskan kendala atau pertanyaan Anda secara rinci..."
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 rounded-xl border p-3 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                                required
                            />
                            <p className="text-muted-foreground text-xs">
                                Minimal 10 karakter.
                            </p>
                            <InputError message={errors.message} />
                        </div>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                            className="rounded-xl"
                        >
                            {processing ? 'Mengirim...' : 'Kirim Tiket'}
                        </Button>
                    </form>
                )}

                {/* Filter & Search Toolbar */}
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <form
                        onSubmit={handleFilterSubmit}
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
                                placeholder="Cari nomor tiket atau subjek..."
                                aria-label="Cari tiket bantuan"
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
                                aria-label="Filter status tiket"
                                tone="muted"
                                className="w-full sm:w-44"
                                options={[
                                    { value: '', label: 'Semua Status' },
                                    {
                                        value: 'open',
                                        label: 'Menunggu Balasan',
                                    },
                                    {
                                        value: 'answered',
                                        label: 'Sudah Dibalas',
                                    },
                                    { value: 'closed', label: 'Selesai' },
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
                                    onClick={handleResetFilters}
                                    className="border-border bg-card text-muted-foreground hover:bg-accent inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                                >
                                    <X className="size-3.5" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                <div className="border-border bg-card divide-border divide-y rounded-2xl border">
                    {tickets.data.length === 0 ? (
                        <div className="text-muted-foreground p-10 text-center text-sm">
                            {hasActiveFilters
                                ? 'Tidak ada tiket yang sesuai filter.'
                                : 'Belum ada tiket bantuan.'}
                        </div>
                    ) : (
                        tickets.data.map((ticket: any) => (
                            <Link
                                key={ticket.id}
                                href={`/member/tickets/${ticket.id}`}
                                className="hover:bg-accent/50 flex flex-wrap items-center justify-between gap-3 p-4 transition-colors"
                            >
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-xs text-zinc-500">
                                            {ticket.ticket_number}
                                        </span>
                                        {ticket.priority === 'high' && (
                                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                                                Prioritas Tinggi
                                            </span>
                                        )}
                                        {ticket.order?.order_number && (
                                            <span className="text-muted-foreground text-xs">
                                                &bull; Pesanan #
                                                {ticket.order.order_number}
                                            </span>
                                        )}
                                        {ticket.product?.title && (
                                            <span className="text-muted-foreground max-w-full truncate text-xs">
                                                &bull; {ticket.product.title}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-foreground font-semibold break-words">
                                        {ticket.subject}
                                    </p>
                                    {ticket.updated_at && (
                                        <p className="text-muted-foreground text-[11px]">
                                            Diperbarui{' '}
                                            {formatDateTime(ticket.updated_at)}
                                        </p>
                                    )}
                                </div>
                                <TicketStatusBadge status={ticket.status} />
                            </Link>
                        ))
                    )}
                </div>

                {tickets.links && tickets.links.length > 3 && (
                    <div className="pt-2">
                        <AdminPagination links={tickets.links} />
                    </div>
                )}
            </div>
        </MemberLayout>
    );
}
