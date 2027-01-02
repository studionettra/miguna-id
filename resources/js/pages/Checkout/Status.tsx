import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import GuestLayout from '@/layouts/GuestLayout';
import {
    CheckCircle,
    XCircle,
    Clock,
    ArrowRight,
    FileText,
    Download,
    ExternalLink,
    Star,
    Ban,
    Copy,
    Key,
    RefreshCw,
    Lock,
    UserPlus,
    X,
    Gift,
    Share2,
} from 'lucide-react';
import StarRating from '@/components/StarRating';
import {
    DeliverableList,
    ServiceFulfillmentCard,
} from '@/components/deliverable-list';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { unbind } from '@/routes/checkout/licenses';
import { toast } from 'sonner';
import { pushDataLayerEvent } from '@/lib/analytics';
import { trackMetaEvent } from '@/lib/meta-pixel';
import { formatDateTime } from '@/lib/date';

export default function CheckoutStatus({
    order,
    purchaseEvent,
    guestAccessExpired = false,
    guestAccessExpiresAt = null,
    referralInvite = null,
}: {
    order: any;
    purchaseEvent?: boolean;
    guestAccessExpired?: boolean;
    guestAccessExpiresAt?: string | null;
    referralInvite?: {
        code: string;
        share_url: string;
        friend_discount_percentage: number;
        referrer_discount_percentage: number;
        min_purchase: number;
    } | null;
}) {
    const isGuest = !order.user_id;
    const { errors, site_settings } = usePage<any>().props;
    const isGa4ServerActive = Boolean(site_settings?.ga4_mp_active);

    const [reviewingItemId, setReviewingItemId] = useState<number | null>(
        () => {
            if (typeof window === 'undefined') return null;
            const param = new URLSearchParams(window.location.search).get(
                'review',
            );
            const parsed = param ? Number(param) : NaN;
            return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
        },
    );
    const [rating, setRating] = useState<number>(5);
    const [comment, setComment] = useState<string>('');
    const [submittingReview, setSubmittingReview] = useState<boolean>(false);
    const [checkingStatus, setCheckingStatus] = useState<boolean>(false);
    const [cancellingOrder, setCancellingOrder] = useState<boolean>(false);
    const [cancelConfirmOpen, setCancelConfirmOpen] = useState<boolean>(false);

    const executeCancelPendingOrder = () => {
        const cancelUrl = order.access_token
            ? `/checkout/${order.id}/cancel/${encodeURIComponent(order.access_token)}`
            : `/checkout/${order.id}/cancel`;

        router.post(
            cancelUrl,
            {},
            {
                preserveScroll: true,
                onStart: () => setCancellingOrder(true),
                onFinish: () => {
                    setCancellingOrder(false);
                    setCancelConfirmOpen(false);
                },
            },
        );
    };

    const cancelPendingOrder = () => {
        setCancelConfirmOpen(true);
    };
    const [unbindingInstance, setUnbindingInstance] = useState<string | null>(
        null,
    );

    const unbindInstance = (licenseId: number, instanceId: string) => {
        router.delete(
            unbind.url({
                order: order.id,
                license: licenseId,
                token: order.access_token || undefined,
            }),
            {
                data: { instance_id: instanceId },
                preserveScroll: true,
                onStart: () => setUnbindingInstance(instanceId),
                onFinish: () => setUnbindingInstance(null),
            },
        );
    };

    const checkPaymentStatus = () => {
        router.reload({
            only: [
                'order',
                'purchaseEvent',
                'guestAccessExpired',
                'guestAccessExpiresAt',
            ],
            onStart: () => setCheckingStatus(true),
            onFinish: () => setCheckingStatus(false),
        });
    };

    const submitItemReview = (itemId: number) => {
        if (comment.trim().length < 5) return;
        router.post(
            '/reviews',
            {
                order_item_id: itemId,
                token: order.access_token,
                rating,
                comment,
            },
            {
                preserveScroll: true,
                onStart: () => setSubmittingReview(true),
                onSuccess: () => {
                    setReviewingItemId(null);
                    setComment('');
                },
                onFinish: () => {
                    setSubmittingReview(false);
                },
            },
        );
    };

    useEffect(() => {
        if (purchaseEvent && order.status === 'paid') {
            if (!isGa4ServerActive) {
                pushDataLayerEvent({
                    event: 'purchase',
                    ecommerce: {
                        transaction_id: order.order_number,
                        value: order.total_amount,
                        currency: 'IDR',
                        items:
                            order.items?.map((item: any) => ({
                                item_id: item.product?.slug || item.product_id,
                                item_name:
                                    item.product?.title || 'Produk Digital',
                                price: item.price,
                                quantity: item.quantity || 1,
                            })) || [],
                    },
                });
            }

            const isFreeOrder = Number(order.total_amount || 0) <= 0;
            const contentIds =
                order.items?.map((item: any) =>
                    String(item.product?.slug || item.product_id),
                ) || [];
            const contents =
                order.items?.map((item: any) => ({
                    id: String(item.product?.slug || item.product_id),
                    quantity: Number(item.quantity || 1),
                    item_price: Number(item.price || 0),
                })) || [];
            const numItems =
                order.items?.reduce(
                    (sum: number, item: any) => sum + (item.quantity || 1),
                    0,
                ) || 1;
            const eventId = `order_${order.order_number}`;

            if (isFreeOrder) {
                trackMetaEvent(
                    'Lead',
                    {
                        content_ids: contentIds,
                        content_name:
                            order.items?.[0]?.product?.title || 'Produk Gratis',
                        content_type: 'product',
                        currency: 'IDR',
                        value: 0,
                        num_items: numItems,
                    },
                    eventId,
                );
            } else {
                trackMetaEvent(
                    'Purchase',
                    {
                        content_ids: contentIds,
                        contents,
                        content_type: 'product',
                        currency: 'IDR',
                        value: Number(order.total_amount || 0),
                        num_items: numItems,
                        order_id: order.order_number,
                    },
                    eventId,
                );
            }
        }
    }, [purchaseEvent, order, isGa4ServerActive]);

    const tokenQuery = order.access_token
        ? `?token=${encodeURIComponent(order.access_token)}`
        : '';

    return (
        <GuestLayout>
            <Head title="Status Pesanan" />

            <div className="mx-auto max-w-2xl px-4 pt-10 pb-16 text-center sm:px-6 md:pt-14 md:pb-20">
                <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-8 md:p-12 dark:border-white/10 dark:bg-[#141c13]">
                    {/* Background decoration */}
                    <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-[#ED2144] to-[#F85A89]"></div>

                    {order.status === 'paid' ? (
                        <>
                            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-green-50 ring-8 ring-green-50/50 dark:bg-green-900/20 dark:ring-green-900/10">
                                <CheckCircle className="h-12 w-12 text-green-500 dark:text-green-400" />
                            </div>
                            <h1 className="mb-3 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                                Pembayaran Berhasil!
                            </h1>
                            <p className="mx-auto mb-8 max-w-md text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                Terima kasih telah berbelanja di Miguna. Pesanan{' '}
                                <span className="font-semibold text-zinc-900 dark:text-zinc-300">
                                    #{order.order_number}
                                </span>{' '}
                                Anda telah lunas.
                            </p>

                            {/* Product List */}
                            <div className="mx-auto mt-8 max-w-lg space-y-4 text-left">
                                {order.items?.map((item: any) => {
                                    const isUrlDelivery =
                                        item.product_variation
                                            ?.delivery_type === 'url';

                                    return (
                                        <div
                                            key={item.id}
                                            id={`item-${item.id}`}
                                            className="space-y-3 rounded-2xl border border-zinc-100 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#1e281d]"
                                        >
                                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                <div className="min-w-0">
                                                    <h4 className="font-semibold break-words text-zinc-900 dark:text-white">
                                                        {item.product?.title ||
                                                            'Produk Digital'}
                                                    </h4>
                                                    <span className="text-xs font-medium text-[#ED2144] dark:text-[#F85A89]">
                                                        {
                                                            item
                                                                .product_variation
                                                                ?.name
                                                        }
                                                    </span>
                                                </div>
                                                {isGuest &&
                                                guestAccessExpired ? (
                                                    <span className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-xs font-semibold text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                                                        <Lock className="h-3.5 w-3.5" />
                                                        Link Kedaluwarsa
                                                    </span>
                                                ) : !(
                                                      Array.isArray(
                                                          item.resolved_deliverables,
                                                      ) &&
                                                      item.resolved_deliverables
                                                          .length > 0
                                                  ) ? (
                                                    <a
                                                        href={`/orders/${order.id}/download/${item.id}${tokenQuery}`}
                                                        target={
                                                            isUrlDelivery
                                                                ? '_blank'
                                                                : undefined
                                                        }
                                                        rel={
                                                            isUrlDelivery
                                                                ? 'noopener noreferrer'
                                                                : undefined
                                                        }
                                                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#ED2144] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#d4193b]"
                                                    >
                                                        {isUrlDelivery ? (
                                                            <>
                                                                <ExternalLink className="h-3.5 w-3.5" />
                                                                Buka Akses
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Download className="h-3.5 w-3.5" />
                                                                Unduh File
                                                            </>
                                                        )}
                                                    </a>
                                                ) : null}
                                            </div>

                                            {!(isGuest && guestAccessExpired) &&
                                                item.service_fulfillment && (
                                                    <ServiceFulfillmentCard
                                                        fulfillment={
                                                            item.service_fulfillment
                                                        }
                                                    />
                                                )}

                                            {Array.isArray(
                                                item.resolved_deliverables,
                                            ) &&
                                                item.resolved_deliverables
                                                    .length > 0 && (
                                                    <DeliverableList
                                                        deliverables={
                                                            item.resolved_deliverables
                                                        }
                                                        postPurchaseNote={
                                                            item
                                                                .product_variation
                                                                ?.post_purchase_note
                                                        }
                                                        disabled={
                                                            isGuest &&
                                                            guestAccessExpired
                                                        }
                                                    />
                                                )}

                                            {item.license?.license_key && (
                                                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
                                                            <Key className="h-3.5 w-3.5 shrink-0" />
                                                            <span>
                                                                Kunci Lisensi
                                                            </span>
                                                        </div>
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                                item.license
                                                                    .is_active
                                                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                                    : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                                            }`}
                                                        >
                                                            {item.license
                                                                .is_active
                                                                ? `Aktif (${item.license.activations_count ?? 0}/${item.license.max_activations ?? 1} aktivasi)`
                                                                : 'Nonaktif'}
                                                        </span>
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-white px-2.5 py-1.5 dark:border-amber-900/60 dark:bg-[#141c13]">
                                                        <code className="min-w-0 font-mono font-bold break-all text-zinc-900 dark:text-zinc-100">
                                                            {
                                                                item.license
                                                                    .license_key
                                                            }
                                                        </code>
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                try {
                                                                    await navigator.clipboard?.writeText(
                                                                        item
                                                                            .license
                                                                            .license_key,
                                                                    );
                                                                    toast.success(
                                                                        'Kunci lisensi disalin.',
                                                                    );
                                                                } catch {
                                                                    toast.error(
                                                                        'Gagal menyalin kunci lisensi.',
                                                                    );
                                                                }
                                                            }}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-200 px-2 py-0.5 font-medium text-amber-900 transition hover:bg-amber-100 dark:border-white/15 dark:bg-[#141c13] dark:text-amber-200 dark:hover:bg-[#1e281d]"
                                                        >
                                                            <Copy className="h-3 w-3" />
                                                            Salin
                                                        </button>
                                                    </div>

                                                    <div className="space-y-1.5 border-t border-amber-200/70 pt-2 dark:border-amber-900/50">
                                                        <p className="text-[11px] font-semibold tracking-wide text-amber-900 uppercase dark:text-amber-200">
                                                            Perangkat / Domain
                                                            Aktif
                                                        </p>
                                                        {Array.isArray(
                                                            item.license
                                                                .bound_instances,
                                                        ) &&
                                                        item.license
                                                            .bound_instances
                                                            .length > 0 ? (
                                                            <div className="space-y-1.5">
                                                                {item.license.bound_instances.map(
                                                                    (
                                                                        instanceId: string,
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                instanceId
                                                                            }
                                                                            className="flex items-center justify-between gap-2 rounded-lg border border-amber-200/70 bg-white/90 px-2.5 py-1.5 dark:border-amber-900/50 dark:bg-[#141c13]/90"
                                                                        >
                                                                            <code className="truncate font-mono text-zinc-700 dark:text-zinc-200">
                                                                                {
                                                                                    instanceId
                                                                                }
                                                                            </code>
                                                                            {item
                                                                                .license
                                                                                .is_active && (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={
                                                                                        unbindingInstance ===
                                                                                        instanceId
                                                                                    }
                                                                                    onClick={() =>
                                                                                        unbindInstance(
                                                                                            item
                                                                                                .license
                                                                                                .id,
                                                                                            instanceId,
                                                                                        )
                                                                                    }
                                                                                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                                                                                >
                                                                                    <X className="h-3 w-3" />
                                                                                    {unbindingInstance ===
                                                                                    instanceId
                                                                                        ? 'Melepas...'
                                                                                        : 'Lepas'}
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    ),
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <p className="text-amber-800/80 dark:text-amber-300/80">
                                                                Belum ada
                                                                perangkat yang
                                                                diaktifkan.
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {item.product_variation
                                                ?.access_strategy ===
                                                'gdrive_restricted' && (
                                                <div
                                                    className={`rounded-xl border px-3 py-2 text-xs ${
                                                        item.drive_permission_id
                                                            ? 'border-blue-200 bg-blue-50/70 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200'
                                                            : 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
                                                    }`}
                                                >
                                                    {item.drive_permission_id ? (
                                                        <>
                                                            Akses Google Drive
                                                            aktif untuk email:{' '}
                                                            <strong className="break-all">
                                                                {item.drive_access_email ||
                                                                    order.google_email ||
                                                                    order.customer_email}
                                                            </strong>
                                                            . Pastikan Anda
                                                            membuka link dengan
                                                            akun Google
                                                            tersebut.
                                                        </>
                                                    ) : (
                                                        <>
                                                            Akses Google Drive
                                                            untuk email{' '}
                                                            <strong className="break-all">
                                                                {item.drive_access_email ||
                                                                    order.google_email ||
                                                                    order.customer_email}
                                                            </strong>{' '}
                                                            sedang diproses.
                                                            Muat ulang halaman
                                                            beberapa saat lagi
                                                            jika akses belum
                                                            terbuka.
                                                        </>
                                                    )}
                                                </div>
                                            )}

                                            {/* Review Section */}
                                            {item.review ? (
                                                <div className="flex items-center justify-between border-t border-zinc-200/60 pt-3 text-xs dark:border-white/10">
                                                    <div className="flex items-center gap-1.5">
                                                        <StarRating
                                                            rating={
                                                                item.review
                                                                    .rating
                                                            }
                                                            size="sm"
                                                        />
                                                        <span className="font-medium text-zinc-600 dark:text-zinc-400">
                                                            Ulasan Anda Terkirim
                                                        </span>
                                                    </div>
                                                    <span className="flex items-center gap-1 text-[11px] font-semibold text-green-600 dark:text-green-400">
                                                        <CheckCircle className="h-3.5 w-3.5" />{' '}
                                                        Terverifikasi
                                                    </span>
                                                </div>
                                            ) : reviewingItemId === item.id ? (
                                                <div className="space-y-3 border-t border-zinc-200/60 pt-3 dark:border-white/10">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                                                            Beri Rating:
                                                        </span>
                                                        <StarRating
                                                            rating={rating}
                                                            size="md"
                                                            interactive
                                                            onChange={setRating}
                                                        />
                                                    </div>
                                                    <textarea
                                                        rows={2}
                                                        value={comment}
                                                        onChange={(e) =>
                                                            setComment(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Bagikan ulasan singkat minimal 5 karakter..."
                                                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 placeholder-zinc-400 focus:ring-1 focus:ring-[#ED2144] focus:outline-hidden sm:text-xs dark:border-white/15 dark:bg-[#141c13] dark:text-[#f4f7f3]"
                                                    />
                                                    {comment.trim().length >
                                                        0 &&
                                                        comment.trim().length <
                                                            5 && (
                                                            <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                                                                Ulasan minimal 5
                                                                karakter.
                                                            </p>
                                                        )}
                                                    {errors?.comment && (
                                                        <p className="text-[11px] font-medium text-red-500">
                                                            {errors.comment}
                                                        </p>
                                                    )}
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setReviewingItemId(
                                                                    null,
                                                                )
                                                            }
                                                            className="cursor-pointer px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                                                        >
                                                            Batal
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                submittingReview ||
                                                                comment.trim()
                                                                    .length < 5
                                                            }
                                                            onClick={() =>
                                                                submitItemReview(
                                                                    item.id,
                                                                )
                                                            }
                                                            className="cursor-pointer rounded-lg bg-[#ED2144] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#d4193b] disabled:opacity-50"
                                                        >
                                                            {submittingReview
                                                                ? 'Mengirim...'
                                                                : 'Kirim Ulasan'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex justify-end border-t border-zinc-200/40 pt-2 dark:border-white/10">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setReviewingItemId(
                                                                item.id,
                                                            );
                                                            setRating(5);
                                                            setComment('');
                                                        }}
                                                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                                    >
                                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                                        Beri Ulasan Produk
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Guest 24-hour Access Notice / Claim CTA */}
                            {isGuest && (
                                <div
                                    className={`mx-auto mt-6 max-w-lg rounded-2xl border p-4 text-left ${
                                        guestAccessExpired
                                            ? 'border-amber-300 bg-amber-50 dark:border-amber-800/70 dark:bg-amber-950/30'
                                            : 'border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-[#1e281d]'
                                    }`}
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="space-y-1 text-xs">
                                            <p className="font-bold text-zinc-900 dark:text-zinc-100">
                                                {guestAccessExpired
                                                    ? 'Masa Akses Sementara 24 Jam Telah Berakhir'
                                                    : 'Link Akses Sementara Berlaku 24 Jam'}
                                            </p>
                                            <p className="leading-relaxed text-zinc-600 dark:text-zinc-400">
                                                {guestAccessExpired
                                                    ? order.customer_email
                                                        ? `Link akses langsung hanya aktif selama 24 jam setelah pembayaran lunas. Daftar atau masuk dengan email ${order.customer_email} untuk mengakses produk Anda secara permanen di Dashboard Member.`
                                                        : 'Link akses langsung hanya aktif selama 24 jam setelah pembayaran lunas. Daftar atau masuk dengan email yang Anda gunakan saat pemesanan untuk mengakses produk Anda secara permanen di Dashboard Member.'
                                                    : guestAccessExpiresAt
                                                      ? `Berlaku hingga ${formatDateTime(guestAccessExpiresAt)}. Daftar dengan email ${order.customer_email || 'pemesanan Anda'} untuk akses permanen di Dashboard Member.`
                                                      : `Daftar atau masuk dengan email ${order.customer_email || 'pemesanan Anda'} untuk akses permanen di Dashboard Member.`}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 flex-wrap gap-2">
                                            <Link
                                                href="/register"
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                                            >
                                                <UserPlus className="h-3.5 w-3.5" />
                                                Daftar
                                            </Link>
                                            <Link
                                                href="/login"
                                                className="inline-flex items-center rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-white/15 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                            >
                                                Masuk
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Official Invoice PDF Card */}
                            {(!isGuest || !guestAccessExpired) && (
                                <div className="mx-auto mt-4 flex max-w-lg flex-col items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50/70 p-4 sm:flex-row dark:border-rose-900/40 dark:bg-rose-950/30">
                                    <div className="flex w-full items-center gap-3 text-left sm:w-auto">
                                        <div className="shrink-0 rounded-xl bg-rose-100 p-2 text-[#ED2144] dark:bg-rose-900/50 dark:text-[#F85A89]">
                                            <FileText className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                                Invoice Resmi
                                            </h4>
                                            <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                                                Bukti pembayaran lunas Anda
                                            </p>
                                        </div>
                                    </div>
                                    <a
                                        href={`/checkout/${order.id}/invoice${order.access_token ? `/${encodeURIComponent(order.access_token)}` : ''}`}
                                        className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-[#ED2144] shadow-xs transition-colors hover:bg-rose-50 sm:w-auto dark:border-rose-800 dark:bg-[#1e281d] dark:text-[#F85A89] dark:hover:bg-[#273425]"
                                    >
                                        <Download className="h-3.5 w-3.5" />
                                        Unduh Invoice PDF
                                    </a>
                                </div>
                            )}

                            {/* Next Steps Guide */}
                            <div className="mx-auto mt-6 max-w-lg space-y-3 rounded-2xl border border-zinc-200/60 bg-zinc-50 p-5 text-left dark:border-white/10 dark:bg-[#1e281d]">
                                <h4 className="text-xs font-bold tracking-wider text-zinc-700 uppercase dark:text-zinc-300">
                                    Langkah Selanjutnya
                                </h4>
                                <ol className="list-inside list-decimal space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                                    <li>
                                        Klik tombol <strong>Buka Akses</strong>{' '}
                                        di atas untuk menuju link Google Drive,
                                        template Google Sheet, template Canva,
                                        atau web app Anda.
                                    </li>
                                    <li>
                                        Untuk template Google Sheet atau Canva,
                                        salin ke akun Anda sebelum mulai
                                        mengedit.
                                    </li>
                                    <li>
                                        Jika produk memiliki{' '}
                                        <strong>Kunci Lisensi</strong>, salin
                                        kunci tersebut untuk aktivasi pertama.
                                    </li>
                                    <li>
                                        Unduh <strong>Invoice PDF</strong>{' '}
                                        sebagai bukti pembelian resmi, dan
                                        simpan nomor pesanan{' '}
                                        <strong>#{order.order_number}</strong>{' '}
                                        bila membutuhkan bantuan.
                                    </li>
                                </ol>
                            </div>

                            {referralInvite && (
                                <div className="mx-auto mt-6 max-w-lg rounded-2xl border border-rose-200/70 bg-rose-50/70 p-5 text-left dark:border-rose-900/40 dark:bg-rose-950/20">
                                    <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                        <Gift className="h-3.5 w-3.5" />
                                        Ajak Teman, Dapat Diskon{' '}
                                        {
                                            referralInvite.referrer_discount_percentage
                                        }
                                        %
                                    </div>
                                    <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                                        Bagikan link referral Anda. Teman
                                        mendapat diskon{' '}
                                        <strong>
                                            {
                                                referralInvite.friend_discount_percentage
                                            }
                                            %
                                        </strong>{' '}
                                        pada pembelian pertama, dan Anda
                                        menerima kupon diskon{' '}
                                        <strong>
                                            {
                                                referralInvite.referrer_discount_percentage
                                            }
                                            %
                                        </strong>{' '}
                                        setelah transaksinya lunas.
                                    </p>
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (navigator.clipboard) {
                                                    void navigator.clipboard.writeText(
                                                        referralInvite.share_url,
                                                    );
                                                    toast.success(
                                                        'Link referral berhasil disalin.',
                                                    );
                                                }
                                            }}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900"
                                        >
                                            <Copy className="h-3.5 w-3.5" />
                                            Salin Link ({referralInvite.code})
                                        </button>
                                        <a
                                            href={`https://wa.me/?text=${encodeURIComponent(
                                                `Saya baru saja membeli produk digital di Miguna. Gunakan link referral saya untuk diskon ${referralInvite.friend_discount_percentage}% pada pembelian pertama: ${referralInvite.share_url}`,
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                                        >
                                            <Share2 className="h-3.5 w-3.5" />
                                            Bagikan ke WhatsApp
                                        </a>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : order.status === 'expired' ? (
                        <>
                            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-orange-50 ring-8 ring-orange-50/50 dark:bg-orange-900/20 dark:ring-orange-900/10">
                                <Clock className="h-12 w-12 text-orange-500 dark:text-orange-400" />
                            </div>
                            <h1 className="mb-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                                Pesanan Kedaluwarsa
                            </h1>
                            <p className="mx-auto mb-8 max-w-sm text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
                                Batas waktu pembayaran untuk pesanan{' '}
                                <span className="font-semibold text-zinc-900 dark:text-zinc-300">
                                    #{order.order_number}
                                </span>{' '}
                                telah berakhir. Silakan buat pesanan baru bila
                                Anda masih ingin membeli produk terkait.
                            </p>
                            <Link
                                href="/products"
                                className="inline-flex items-center justify-center rounded-full bg-[#ED2144] px-8 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#d4193b]"
                            >
                                Lihat Katalog Produk
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </>
                    ) : order.status === 'failed' ? (
                        <>
                            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-red-50 ring-8 ring-red-50/50 dark:bg-red-900/20 dark:ring-red-900/10">
                                <XCircle className="h-12 w-12 text-red-500 dark:text-red-400" />
                            </div>
                            <h1 className="mb-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                                Pembayaran Gagal
                            </h1>
                            <p className="mx-auto mb-8 max-w-sm text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
                                Transaksi pembayaran untuk pesanan{' '}
                                <span className="font-semibold text-zinc-900 dark:text-zinc-300">
                                    #{order.order_number}
                                </span>{' '}
                                gagal diproses.
                            </p>
                        </>
                    ) : order.status === 'cancelled' ? (
                        <>
                            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-zinc-100 ring-8 ring-zinc-100/60 dark:bg-[#1e281d] dark:ring-white/5">
                                <Ban className="h-12 w-12 text-zinc-500 dark:text-zinc-400" />
                            </div>
                            <h1 className="mb-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                                Pesanan Dibatalkan
                            </h1>
                            <p className="mx-auto mb-8 max-w-sm text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
                                Transaksi untuk pesanan{' '}
                                <span className="font-semibold text-zinc-900 dark:text-zinc-300">
                                    #{order.order_number}
                                </span>{' '}
                                telah dibatalkan.
                            </p>
                        </>
                    ) : (
                        <>
                            <div className="mx-auto mb-6 flex h-24 w-24 animate-pulse items-center justify-center rounded-full bg-yellow-50 ring-8 ring-yellow-50/50 dark:bg-yellow-900/20 dark:ring-yellow-900/10">
                                <Clock className="h-12 w-12 text-yellow-500 dark:text-yellow-400" />
                            </div>
                            <h1 className="mb-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                                Menunggu Pembayaran
                            </h1>
                            <p className="mx-auto mb-8 max-w-sm text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
                                Silakan selesaikan pembayaran untuk pesanan{' '}
                                <span className="font-semibold text-zinc-900 dark:text-zinc-300">
                                    #{order.order_number}
                                </span>{' '}
                                Anda.
                            </p>
                            <div className="flex flex-col items-center gap-3">
                                {order.payment_url && (
                                    <a
                                        href={order.payment_url}
                                        className="inline-flex items-center justify-center rounded-full bg-[#ED2144] px-8 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-[0.98]"
                                    >
                                        Bayar Sekarang
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={checkPaymentStatus}
                                    disabled={checkingStatus}
                                    className="inline-flex cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-zinc-700 shadow-xs transition-all hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                >
                                    <RefreshCw
                                        className={`mr-2 h-4 w-4 ${checkingStatus ? 'animate-spin' : ''}`}
                                    />
                                    {checkingStatus
                                        ? 'Memeriksa Status...'
                                        : 'Periksa Status Pembayaran'}
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelPendingOrder}
                                    disabled={cancellingOrder}
                                    className="inline-flex cursor-pointer items-center justify-center rounded-full border border-red-200 bg-red-50 px-6 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50"
                                >
                                    {cancellingOrder
                                        ? 'Membatalkan...'
                                        : 'Batalkan Pesanan'}
                                </button>
                            </div>
                        </>
                    )}

                    <div className="mt-12 flex flex-col items-center justify-center gap-4 border-t border-zinc-100 pt-8 dark:border-white/10">
                        {isGuest && order.status !== 'paid' ? (
                            <div className="w-full max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-800/50 dark:bg-amber-900/20">
                                <h3 className="mb-2 text-lg font-bold text-amber-800 dark:text-amber-200">
                                    Buat Akun untuk Menyimpan Pesanan
                                </h3>
                                <p className="mb-6 text-sm text-amber-700 dark:text-amber-300">
                                    Pesanan ini belum terhubung ke akun mana
                                    pun. Buat akun dengan email{' '}
                                    <strong className="break-all">
                                        {order.customer_email}
                                    </strong>{' '}
                                    agar riwayat transaksi dan akses produk
                                    tersimpan permanen.
                                </p>
                                <div className="flex flex-col justify-center gap-3 sm:flex-row">
                                    <Link
                                        href="/register"
                                        className="inline-flex items-center justify-center rounded-full bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-amber-700 active:scale-[0.98]"
                                    >
                                        Buat Akun Sekarang
                                    </Link>
                                    <Link
                                        href="/"
                                        className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-6 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:bg-zinc-50 active:scale-[0.98] dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                    >
                                        Kembali ke Beranda
                                    </Link>
                                </div>
                            </div>
                        ) : isGuest ? (
                            <Link
                                href="/"
                                className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-8 py-3 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:bg-zinc-50 active:scale-[0.98] dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                            >
                                Kembali ke Beranda
                            </Link>
                        ) : (
                            <Link
                                href="/member/dashboard"
                                className="inline-flex items-center justify-center rounded-full bg-zinc-900 px-8 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                            >
                                Ke Dashboard
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={cancelConfirmOpen}
                onOpenChange={setCancelConfirmOpen}
                title="Batalkan Pesanan?"
                description={`Pesanan #${order.order_number} akan dibatalkan dan tagihan pembayaran tidak dapat digunakan lagi.`}
                confirmLabel="Ya, Batalkan"
                processing={cancellingOrder}
                onConfirm={executeCancelPendingOrder}
            />
        </GuestLayout>
    );
}
