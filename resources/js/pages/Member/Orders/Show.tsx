import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Copy,
    CreditCard,
    Download,
    Key,
    LifeBuoy,
    Package,
    RotateCcw,
    ShieldCheck,
    Star,
    User,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { PageHeader } from '@/components/page-header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatDateTime } from '@/lib/date';
import member from '@/routes/member';

type OrderItemReview = {
    id: number;
    rating: number;
    comment: string;
    is_approved?: boolean;
    admin_reply?: string | null;
    admin_replied_at?: string | null;
};

type OrderItem = {
    id: number;
    price: number;
    quantity: number;
    entitlement_id?: number | null;
    drive_permission_id?: string | null;
    drive_access_email?: string | null;
    review?: OrderItemReview | null;
    license?: {
        id: number;
        license_key: string;
        is_active: boolean;
        activations_count: number;
        max_activations: number;
    } | null;
    product: {
        id: number;
        title: string;
        slug: string;
        cover_image: string | null;
    } | null;
    product_variation?: {
        id: number;
        name: string;
        access_strategy?: string;
    } | null;
};

function OrderItemReviewBox({ item }: { item: OrderItem }) {
    const [open, setOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        order_item_id: item.id,
        rating: 5,
        comment: '',
    });

    if (item.review) {
        const isApproved = item.review.is_approved !== false;

        return (
            <div className="mt-3 space-y-2 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        <span>Ulasan Anda ({item.review.rating}/5)</span>
                    </div>
                    <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            isApproved
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                    >
                        {isApproved ? 'Dipublikasikan' : 'Sedang ditinjau'}
                    </span>
                </div>
                <p className="text-muted-foreground text-xs">
                    {item.review.comment}
                </p>
                {item.review.admin_reply && (
                    <div className="border-border bg-card rounded-lg border p-2.5 text-xs">
                        <p className="text-foreground font-semibold">
                            Balasan Tim Miguna
                        </p>
                        <p className="text-muted-foreground mt-0.5 whitespace-pre-line">
                            {item.review.admin_reply}
                        </p>
                    </div>
                )}
            </div>
        );
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/reviews', {
            preserveScroll: true,
            onSuccess: () => {
                reset('comment');
                setOpen(false);
            },
        });
    };

    return (
        <div className="mt-3">
            {!open ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="border-border bg-muted/50 text-foreground/90 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors hover:border-[#ED2144]/40 hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                >
                    <Star className="size-3.5" />
                    Tulis Ulasan
                </button>
            ) : (
                <form
                    onSubmit={handleSubmit}
                    className="border-border bg-muted/40 mt-2 space-y-3 rounded-xl border p-3.5"
                >
                    <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setData('rating', star)}
                                className="cursor-pointer p-0.5"
                                aria-label={`Beri ${star} bintang`}
                            >
                                <Star
                                    className={`size-5 ${
                                        star <= data.rating
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-zinc-300 dark:text-zinc-600'
                                    }`}
                                />
                            </button>
                        ))}
                        <span className="text-muted-foreground ml-2 text-xs font-medium">
                            {data.rating} / 5
                        </span>
                    </div>

                    <div>
                        <textarea
                            rows={2}
                            value={data.comment}
                            onChange={(e) => setData('comment', e.target.value)}
                            placeholder="Bagikan pengalaman Anda menggunakan produk ini..."
                            required
                            className="border-input bg-card text-foreground w-full rounded-xl border px-3 py-2 text-base focus:border-[#ED2144] focus:outline-hidden sm:text-xs"
                        />
                        {errors.comment && (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                {errors.comment}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-xl bg-[#ED2144] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#d4193b] disabled:opacity-50"
                        >
                            {processing ? 'Mengirim...' : 'Kirim Ulasan'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-muted-foreground cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium hover:text-zinc-800 dark:hover:text-zinc-200"
                        >
                            Batal
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}

type Order = {
    id: number;
    order_number: string;
    access_token?: string | null;
    customer_name?: string | null;
    customer_email?: string;
    customer_phone?: string | null;
    google_email?: string | null;
    subtotal: number;
    discount_amount: number;
    total_amount: number;
    coupon_code?: string | null;
    referral_code?: string | null;
    payment_url?: string | null;
    payment_method?: string | null;
    status: string;
    created_at: string;
    paid_at: string | null;
    refunded_at?: string | null;
    refund_amount?: number | null;
    refund_reason?: string | null;
    user: {
        name: string;
        email: string;
        phone: string;
    } | null;
    items: OrderItem[];
};

export default function OrderShow({ order }: { order: Order }) {
    const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    return (
        <>
            <Head title={`Pesanan ${order.order_number}`} />

            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        <span>Pesanan {order.order_number}</span>
                        <OrderStatusBadge status={order.status} />
                    </span>
                }
                description={`Dibuat pada ${formatDateTime(order.created_at)}`}
            >
                <Link
                    href="/member/orders"
                    className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Kembali ke Riwayat</span>
                </Link>

                <Link
                    href={`/member/tickets?order_id=${order.id}`}
                    className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xs transition-colors"
                >
                    <LifeBuoy className="size-3.5" />
                    <span>Buat Tiket Bantuan</span>
                </Link>

                {order.status === 'paid' && (
                    <a
                        href={`/member/orders/${order.id}/invoice`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ED2144] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                    >
                        <Download className="size-3.5" />
                        <span>Unduh Invoice PDF</span>
                    </a>
                )}

                {order.status === 'pending' && (
                    <Link
                        href={`/checkout/${order.id}/status`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ED2144] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                    >
                        <CreditCard className="size-3.5" />
                        <span>Lanjutkan Pembayaran</span>
                    </Link>
                )}
            </PageHeader>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Main Column: Items & Price Summary */}
                <div className="min-w-0 space-y-6 xl:col-span-2">
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                        <h2 className="text-foreground mb-4 flex items-center gap-2 text-base font-semibold">
                            <Package className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            Daftar Produk
                        </h2>

                        <div className="divide-border border-border divide-y rounded-xl border">
                            {order.items.map((item) => (
                                <div key={item.id} className="space-y-3 p-4">
                                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                        <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                            <div className="bg-muted size-16 shrink-0 overflow-hidden rounded-xl sm:size-18">
                                                {item.product?.cover_image ? (
                                                    <img
                                                        src={`/storage/${item.product.cover_image}`}
                                                        alt={item.product.title}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-400">
                                                        Tidak ada gambar
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                {item.product ? (
                                                    <Link
                                                        href={`/products/${item.product.slug}`}
                                                        className="text-foreground text-sm font-semibold break-words transition-colors hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                                                    >
                                                        {item.product.title}
                                                    </Link>
                                                ) : (
                                                    <span className="text-foreground text-sm font-semibold">
                                                        Produk Digital
                                                    </span>
                                                )}
                                                {item.product_variation
                                                    ?.name && (
                                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                                        {
                                                            item
                                                                .product_variation
                                                                .name
                                                        }
                                                    </p>
                                                )}
                                                {order.status === 'paid' && (
                                                    <Link
                                                        href={
                                                            item.entitlement_id
                                                                ? `/member/products/${item.entitlement_id}`
                                                                : '/member/products'
                                                        }
                                                        className="mt-2 inline-block text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                                    >
                                                        Lihat &amp; Unduh Produk
                                                        &rarr;
                                                    </Link>
                                                )}
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-left sm:text-right">
                                            <p className="text-foreground text-sm font-semibold tabular-nums">
                                                Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(item.price)}
                                            </p>
                                        </div>
                                    </div>

                                    {order.status === 'paid' &&
                                        (item.license?.license_key ||
                                            item.product_variation
                                                ?.access_strategy ===
                                                'gdrive_restricted' ||
                                            item.product) && (
                                            <div className="space-y-2.5 sm:pl-[4.875rem]">
                                                {item.license?.license_key && (
                                                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                                        <Key className="size-3.5 shrink-0" />
                                                        <code className="font-mono font-bold break-all">
                                                            {
                                                                item.license
                                                                    .license_key
                                                            }
                                                        </code>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                void navigator.clipboard?.writeText(
                                                                    item
                                                                        .license!
                                                                        .license_key,
                                                                );
                                                                toast.success(
                                                                    'Kode lisensi disalin.',
                                                                );
                                                            }}
                                                            className="bg-card text-card-foreground inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium text-amber-900 shadow-2xs hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/50"
                                                        >
                                                            <Copy className="size-3" />
                                                            Salin
                                                        </button>
                                                    </div>
                                                )}

                                                {item.product_variation
                                                    ?.access_strategy ===
                                                    'gdrive_restricted' && (
                                                    <div className="inline-flex max-w-full items-start gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-[11px] text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                                                        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                                                        <span className="min-w-0 break-all">
                                                            {item.drive_permission_id
                                                                ? `Akses Google Drive aktif untuk: ${item.drive_access_email || order.google_email || order.customer_email}`
                                                                : `Akses Google Drive untuk ${order.google_email || order.customer_email} sedang disiapkan`}
                                                        </span>
                                                    </div>
                                                )}

                                                {item.product && (
                                                    <OrderItemReviewBox
                                                        item={item}
                                                    />
                                                )}
                                            </div>
                                        )}
                                </div>
                            ))}
                        </div>

                        <div className="border-border mt-5 space-y-2 border-t pt-4 text-sm">
                            <div className="text-muted-foreground flex justify-between gap-2">
                                <span>Subtotal</span>
                                <span className="shrink-0 tabular-nums">
                                    Rp{' '}
                                    {new Intl.NumberFormat('id-ID').format(
                                        order.subtotal,
                                    )}
                                </span>
                            </div>
                            {order.discount_amount > 0 && (
                                <div className="flex justify-between gap-2 text-rose-600 dark:text-rose-400">
                                    <span className="min-w-0 break-words">
                                        Diskon
                                        {order.coupon_code
                                            ? ` (${order.coupon_code})`
                                            : order.referral_code
                                              ? ` (Referral ${order.referral_code})`
                                              : ''}
                                    </span>
                                    <span className="shrink-0 tabular-nums">
                                        - Rp{' '}
                                        {new Intl.NumberFormat('id-ID').format(
                                            order.discount_amount,
                                        )}
                                    </span>
                                </div>
                            )}
                            <div className="border-border text-foreground flex justify-between gap-2 border-t pt-2 text-base font-bold">
                                <span>Total</span>
                                <span className="shrink-0 tabular-nums">
                                    Rp{' '}
                                    {new Intl.NumberFormat('id-ID').format(
                                        order.total_amount,
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Column: Customer & Payment Info */}
                <div className="min-w-0 space-y-6">
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                        <h2 className="text-foreground mb-4 flex items-center gap-2 text-base font-semibold">
                            <User className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            Informasi Pelanggan
                        </h2>
                        <dl className="space-y-3 text-sm">
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Nama
                                </dt>
                                <dd className="text-foreground mt-0.5 font-medium">
                                    {order.customer_name ||
                                        order.user?.name ||
                                        '-'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Email
                                </dt>
                                <dd className="text-foreground mt-0.5 font-medium break-all">
                                    {order.customer_email ||
                                        order.user?.email ||
                                        '-'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Nomor WhatsApp
                                </dt>
                                <dd className="text-foreground mt-0.5 font-medium">
                                    {order.customer_phone ||
                                        order.user?.phone ||
                                        '-'}
                                </dd>
                            </div>
                            {order.google_email && (
                                <div>
                                    <dt className="text-muted-foreground text-xs">
                                        Email Google Drive
                                    </dt>
                                    <dd className="text-foreground mt-0.5 font-medium break-all">
                                        {order.google_email}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>

                    {order.status === 'refunded' && (
                        <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-5 shadow-2xs sm:p-6 dark:border-purple-900/50 dark:bg-purple-950/25">
                            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-purple-900 dark:text-purple-200">
                                <RotateCcw className="size-4" />
                                Refund
                            </h2>
                            <dl className="space-y-2.5 text-sm">
                                {order.refunded_at && (
                                    <div>
                                        <dt className="text-xs text-purple-800/80 dark:text-purple-300/80">
                                            Tanggal Refund
                                        </dt>
                                        <dd className="mt-0.5 font-medium text-purple-950 dark:text-purple-100">
                                            {formatDateTime(order.refunded_at)}
                                        </dd>
                                    </div>
                                )}
                                {order.refund_amount !== null &&
                                    order.refund_amount !== undefined && (
                                        <div>
                                            <dt className="text-xs text-purple-800/80 dark:text-purple-300/80">
                                                Nominal Refund
                                            </dt>
                                            <dd className="mt-0.5 font-semibold text-purple-950 dark:text-purple-100">
                                                Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(order.refund_amount)}
                                            </dd>
                                        </div>
                                    )}
                                {order.refund_reason && (
                                    <div>
                                        <dt className="text-xs text-purple-800/80 dark:text-purple-300/80">
                                            Catatan
                                        </dt>
                                        <dd className="mt-0.5 text-xs leading-relaxed text-purple-950 dark:text-purple-100">
                                            {order.refund_reason}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        </div>
                    )}

                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                        <h2 className="text-foreground mb-4 flex items-center gap-2 text-base font-semibold">
                            <CreditCard className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            Informasi Pembayaran
                        </h2>
                        <dl className="space-y-3 text-sm">
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Metode Pembayaran
                                </dt>
                                <dd className="text-foreground mt-0.5 font-medium uppercase">
                                    {order.payment_method === 'free'
                                        ? 'Gratis'
                                        : order.payment_method || 'DOKU'}
                                </dd>
                            </div>
                            {order.paid_at && (
                                <div>
                                    <dt className="text-muted-foreground text-xs">
                                        Tanggal Lunas
                                    </dt>
                                    <dd className="text-foreground mt-0.5 font-medium">
                                        {formatDateTime(order.paid_at)}
                                    </dd>
                                </div>
                            )}
                            {order.coupon_code && (
                                <div>
                                    <dt className="text-muted-foreground text-xs">
                                        Kode Kupon
                                    </dt>
                                    <dd className="text-foreground mt-0.5 font-mono text-xs font-semibold">
                                        {order.coupon_code}
                                    </dd>
                                </div>
                            )}
                            {order.referral_code && (
                                <div>
                                    <dt className="text-muted-foreground text-xs">
                                        Kode Referral
                                    </dt>
                                    <dd className="text-foreground mt-0.5 font-mono text-xs font-semibold">
                                        {order.referral_code}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        {order.status === 'pending' && (
                            <div className="border-border mt-5 flex flex-col gap-2 border-t pt-4">
                                {order.payment_url && (
                                    <a
                                        href={order.payment_url}
                                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#ED2144] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                                    >
                                        Lanjutkan Pembayaran
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setCancelConfirmOpen(true)}
                                    className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50"
                                >
                                    Batalkan Pesanan
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={cancelConfirmOpen}
                onOpenChange={setCancelConfirmOpen}
                title="Batalkan Pesanan?"
                description={`Pesanan ${order.order_number} akan dibatalkan dan tagihan pembayaran tidak dapat digunakan lagi.`}
                confirmLabel="Ya, Batalkan"
                processing={cancelling}
                onConfirm={() => {
                    router.post(
                        `/member/orders/${order.id}/cancel`,
                        {},
                        {
                            preserveScroll: true,
                            onStart: () => setCancelling(true),
                            onFinish: () => {
                                setCancelling(false);
                                setCancelConfirmOpen(false);
                            },
                        },
                    );
                }}
            />
        </>
    );
}

OrderShow.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
        {
            title: 'Riwayat Pesanan',
            href: member.orders.index(),
        },
        {
            title: 'Detail Pesanan',
            href: '#',
        },
    ],
};
