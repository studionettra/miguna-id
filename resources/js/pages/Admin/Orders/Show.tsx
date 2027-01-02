import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CreditCard,
    Download,
    User,
    Package,
    Calendar,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Send,
    RotateCcw,
    ShieldCheck,
    AlertTriangle,
    Key,
    Activity,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { OrderItemFulfillmentForm } from '@/components/admin/order-item-fulfillment-form';
import { PageHeader } from '@/components/page-header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDateTime, formatDateTimeWithSeconds } from '@/lib/date';
import admin from '@/routes/admin';

export default function OrdersShow({
    order,
    assignableStaff = [],
}: {
    order: any;
    assignableStaff?: Array<{ id: number; name: string }>;
}) {
    const { can } = usePermissions();
    const canFinance = can('manage-finance');
    const canFulfillment = can('manage-order-fulfillment');
    const canMembers = can('manage-members');
    const [processingAction, setProcessingAction] = useState<string | null>(
        null,
    );
    const [googleEmailInput, setGoogleEmailInput] = useState<string>(
        order.google_email || order.customer_email || '',
    );
    const [showRefundForm, setShowRefundForm] = useState(false);
    const [refundAmount, setRefundAmount] = useState<string>(
        String(order.total_amount ?? 0),
    );
    const [refundReason, setRefundReason] = useState('');
    const [confirmState, setConfirmState] = useState<{
        title: string;
        description: string;
        confirmLabel?: string;
        variant?: 'destructive' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const executeRefund = () => {
        setProcessingAction('refund');
        router.post(
            `/admin/orders/${order.id}/refund`,
            {
                refund_amount: refundAmount,
                refund_reason: refundReason,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShowRefundForm(false);
                    setRefundReason('');
                },
                onFinish: () => setProcessingAction(null),
            },
        );
    };

    const handleRefundSubmit = () => {
        if (!refundReason.trim()) {
            return;
        }
        setConfirmState({
            title: 'Proses Refund Pesanan?',
            description:
                'Seluruh hak akses unduhan, lisensi, dan izin Google Drive pada pesanan ini akan dicabut otomatis.',
            confirmLabel: 'Ya, Proses Refund',
            variant: 'destructive',
            onConfirm: executeRefund,
        });
    };

    const hasRestrictedDriveItem = order.items?.some(
        (i: any) =>
            i.product_variation?.access_strategy === 'gdrive_restricted',
    );

    const runAction = (
        actionKey: string,
        url: string,
        confirmMessage?: string,
    ) => {
        const execute = () => {
            setProcessingAction(actionKey);
            router.post(
                url,
                {},
                {
                    preserveScroll: true,
                    onFinish: () => setProcessingAction(null),
                },
            );
        };

        if (confirmMessage) {
            setConfirmState({
                title: 'Konfirmasi Tindakan',
                description: confirmMessage,
                confirmLabel: 'Ya, Lanjutkan',
                variant: 'destructive',
                onConfirm: execute,
            });
            return;
        }

        execute();
    };

    const runPatchAction = (
        actionKey: string,
        url: string,
        confirmMessage?: string,
    ) => {
        const execute = () => {
            setProcessingAction(actionKey);
            router.patch(
                url,
                {},
                {
                    preserveScroll: true,
                    onFinish: () => setProcessingAction(null),
                },
            );
        };

        if (confirmMessage) {
            setConfirmState({
                title: 'Konfirmasi Tindakan',
                description: confirmMessage,
                confirmLabel: 'Ya, Lanjutkan',
                variant: 'destructive',
                onConfirm: execute,
            });
            return;
        }

        execute();
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Pesanan', href: admin.orders.index() },
        { title: order.order_number, href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Pesanan ${order.order_number} | Admin`} />

            <div className="space-y-6">
                <PageHeader
                    title={`Pesanan #${order.order_number}`}
                    badge={
                        <OrderStatusBadge
                            status={order.status}
                            className="px-3 py-1 text-xs"
                        />
                    }
                    description={
                        <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-4" />
                            {formatDateTime(order.created_at)}
                        </span>
                    }
                >
                    {(order.status === 'paid' ||
                        order.status === 'refunded') && (
                        <a
                            href={`/admin/orders/${order.id}/invoice`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#313A2E] px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                        >
                            <Download className="size-4" />
                            Unduh Invoice PDF
                        </a>
                    )}
                    <Link
                        href={admin.orders.index()}
                        className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="size-4" />
                        Kembali
                    </Link>
                </PageHeader>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Main Info */}
                    <div className="min-w-0 space-y-6 lg:col-span-2">
                        {/* Items */}
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h3 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Package className="size-4" /> Produk Dibeli
                                </h3>
                            </div>
                            <div className="divide-border divide-y">
                                {order.items.map((item: any) => (
                                    <div
                                        key={item.id}
                                        className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                                    >
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <span className="text-foreground font-medium">
                                                {item.product?.title ||
                                                    'Produk Digital'}
                                                {item.quantity > 1
                                                    ? ` (x${item.quantity})`
                                                    : ''}
                                            </span>
                                            {item.product_variation?.name && (
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-muted-foreground text-sm">
                                                        {
                                                            item
                                                                .product_variation
                                                                .name
                                                        }
                                                    </span>
                                                    {item.upgrade_from_variation
                                                        ?.name && (
                                                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                            Upgrade dari:{' '}
                                                            {
                                                                item
                                                                    .upgrade_from_variation
                                                                    .name
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                            {(order.status === 'paid' ||
                                                order.status ===
                                                    'refunded') && (
                                                <div className="text-muted-foreground mt-2 space-y-1.5 text-xs">
                                                    <div className="flex flex-wrap items-center gap-2.5">
                                                        <span>
                                                            Total Akses:{' '}
                                                            <strong className="text-foreground">
                                                                {item.download_count ??
                                                                    0}{' '}
                                                                kali
                                                            </strong>
                                                        </span>
                                                        {item.suspicious_flagged_at && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                                <AlertTriangle className="h-3 w-3" />
                                                                Akses
                                                                Mencurigakan
                                                            </span>
                                                        )}
                                                        {canFulfillment &&
                                                            ((item.download_count ??
                                                                0) > 0 ||
                                                                item.suspicious_flagged_at) && (
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        processingAction !==
                                                                        null
                                                                    }
                                                                    onClick={() =>
                                                                        runAction(
                                                                            `reset-item-${item.id}`,
                                                                            `/admin/orders/${order.id}/items/${item.id}/reset-downloads`,
                                                                            'Reset hitungan unduhan dan tanda akses mencurigakan item ini menjadi 0?',
                                                                        )
                                                                    }
                                                                    className="border-border bg-muted/50 text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:opacity-50"
                                                                >
                                                                    <RotateCcw className="h-3 w-3" />
                                                                    Reset
                                                                    Unduhan
                                                                </button>
                                                            )}
                                                    </div>

                                                    {item.license && (
                                                        <div className="space-y-1.5 text-[11px]">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="text-foreground/90 inline-flex items-center gap-1 font-mono font-semibold">
                                                                    <Key className="h-3 w-3 text-amber-600" />
                                                                    {
                                                                        item
                                                                            .license
                                                                            .license_key
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                                        item
                                                                            .license
                                                                            .is_active
                                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                                            : 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                                                                    }`}
                                                                >
                                                                    {item
                                                                        .license
                                                                        .is_active
                                                                        ? 'Aktif'
                                                                        : 'Dicabut'}
                                                                </span>
                                                                <span>
                                                                    (
                                                                    {
                                                                        item
                                                                            .license
                                                                            .activations_count
                                                                    }
                                                                    /
                                                                    {
                                                                        item
                                                                            .license
                                                                            .max_activations
                                                                    }{' '}
                                                                    aktivasi)
                                                                </span>
                                                                {canMembers && (
                                                                    <div className="inline-flex items-center gap-1.5">
                                                                        <button
                                                                            type="button"
                                                                            disabled={
                                                                                processingAction !==
                                                                                null
                                                                            }
                                                                            onClick={() =>
                                                                                runPatchAction(
                                                                                    `toggle-license-${item.license.id}`,
                                                                                    `/admin/licenses/${item.license.id}/toggle`,
                                                                                    item
                                                                                        .license
                                                                                        .is_active
                                                                                        ? 'Cabut lisensi ini? Pembeli tidak akan bisa mengaktifkan atau memakai lisensinya lagi.'
                                                                                        : 'Aktifkan kembali lisensi ini?',
                                                                                )
                                                                            }
                                                                            className="border-border bg-muted/50 text-foreground/90 hover:bg-accent cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:opacity-50"
                                                                        >
                                                                            {item
                                                                                .license
                                                                                .is_active
                                                                                ? 'Cabut Lisensi'
                                                                                : 'Aktifkan Lisensi'}
                                                                        </button>
                                                                        {item
                                                                            .license
                                                                            .activations_count >
                                                                            0 && (
                                                                            <button
                                                                                type="button"
                                                                                disabled={
                                                                                    processingAction !==
                                                                                    null
                                                                                }
                                                                                onClick={() =>
                                                                                    runAction(
                                                                                        `reset-license-${item.license.id}`,
                                                                                        `/admin/licenses/${item.license.id}/reset-activations`,
                                                                                        'Reset seluruh perangkat yang teraktivasi pada lisensi ini?',
                                                                                    )
                                                                                }
                                                                                className="border-border bg-muted/50 text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:opacity-50"
                                                                            >
                                                                                <RotateCcw className="h-3 w-3" />
                                                                                Reset
                                                                                Aktivasi
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {item.license
                                                                .bound_instances &&
                                                                item.license
                                                                    .bound_instances
                                                                    .length >
                                                                    0 && (
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {item.license.bound_instances.map(
                                                                            (
                                                                                instanceId: string,
                                                                            ) => (
                                                                                <code
                                                                                    key={
                                                                                        instanceId
                                                                                    }
                                                                                    className="bg-muted text-foreground/90 rounded px-1.5 py-0.5 font-mono text-[10px]"
                                                                                >
                                                                                    {
                                                                                        instanceId
                                                                                    }
                                                                                </code>
                                                                            ),
                                                                        )}
                                                                    </div>
                                                                )}
                                                        </div>
                                                    )}

                                                    {item.product_variation
                                                        ?.access_strategy ===
                                                        'gdrive_restricted' && (
                                                        <div className="text-[11px] text-blue-700 dark:text-blue-300">
                                                            Izin Drive:{' '}
                                                            <strong>
                                                                {item.drive_access_email ||
                                                                    order.google_email ||
                                                                    order.customer_email}
                                                            </strong>{' '}
                                                            {item.drive_permission_id
                                                                ? '(Aktif)'
                                                                : '(Belum Diberikan)'}
                                                        </div>
                                                    )}

                                                    {item.downloads &&
                                                        item.downloads.length >
                                                            0 && (
                                                            <div className="pt-0.5 text-[11px] text-zinc-400">
                                                                IP Terbaru:{' '}
                                                                {item.downloads
                                                                    .slice(0, 4)
                                                                    .map(
                                                                        (
                                                                            d: any,
                                                                        ) =>
                                                                            d.ip_address ||
                                                                            '-',
                                                                    )
                                                                    .join(', ')}
                                                            </div>
                                                        )}

                                                    {(item.has_booking_deliverable ||
                                                        item.fulfillment_status) && (
                                                        <OrderItemFulfillmentForm
                                                            orderId={order.id}
                                                            item={item}
                                                            canEdit={
                                                                canFulfillment
                                                            }
                                                            assignableStaff={
                                                                assignableStaff
                                                            }
                                                        />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <span className="shrink-0 font-medium tabular-nums">
                                            Rp{' '}
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(
                                                item.price *
                                                    (item.quantity || 1),
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="border-border mt-6 space-y-2 border-t pt-4">
                                <div className="text-muted-foreground flex justify-between text-sm">
                                    <span>Subtotal</span>
                                    <span>
                                        Rp{' '}
                                        {new Intl.NumberFormat('id-ID').format(
                                            order.subtotal,
                                        )}
                                    </span>
                                </div>
                                {order.discount_amount > 0 && (
                                    <div className="flex justify-between text-sm text-red-600 dark:text-red-400">
                                        <span>
                                            Diskon{' '}
                                            {order.coupon_code
                                                ? `(${order.coupon_code})`
                                                : ''}
                                        </span>
                                        <span>
                                            - Rp{' '}
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(order.discount_amount)}
                                        </span>
                                    </div>
                                )}
                                <div className="text-foreground flex justify-between pt-2 text-lg font-medium">
                                    <span>Total Pembayaran</span>
                                    <span>
                                        Rp{' '}
                                        {new Intl.NumberFormat('id-ID').format(
                                            order.total_amount,
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Webhook Events */}
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h3 className="text-foreground text-base font-semibold">
                                    Riwayat Konfirmasi Pembayaran
                                </h3>
                            </div>
                            {order.webhook_events &&
                            order.webhook_events.length > 0 ? (
                                <div className="space-y-4">
                                    {order.webhook_events.map((event: any) => (
                                        <div
                                            key={event.id}
                                            className="border-border border-l-2 py-1 pl-4 text-sm"
                                        >
                                            <div className="text-foreground flex items-center justify-between font-medium">
                                                <span className="uppercase">
                                                    {event.event_type}
                                                </span>
                                                <span className="text-muted-foreground text-xs font-normal">
                                                    {formatDateTimeWithSeconds(
                                                        event.created_at,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="text-muted-foreground mt-1 text-xs">
                                                Layanan: {event.provider} |
                                                Status: {event.status}
                                                {event.request_id
                                                    ? ` | ID Referensi: ${event.request_id}`
                                                    : ''}
                                            </div>
                                            {event.payload &&
                                                Object.keys(event.payload)
                                                    .length > 0 && (
                                                    <details className="mt-2">
                                                        <summary className="text-primary cursor-pointer text-xs font-medium select-none hover:underline">
                                                            Lihat Log Teknis
                                                            (Untuk Tim IT)
                                                        </summary>
                                                        <pre className="border-border bg-muted/40 text-foreground mt-2 max-h-60 overflow-auto rounded-xl border p-3 font-mono text-[11px] leading-relaxed">
                                                            {JSON.stringify(
                                                                event.payload,
                                                                null,
                                                                2,
                                                            )}
                                                        </pre>
                                                    </details>
                                                )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-sm">
                                    Belum ada konfirmasi pembayaran otomatis
                                    dari DOKU.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Sidebar Info */}
                    <div className="space-y-6">
                        {/* Operational Actions */}
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h3 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <ShieldCheck className="size-4" /> Aksi
                                    Pesanan
                                </h3>
                            </div>
                            <div className="flex flex-col gap-2.5">
                                {order.status === 'pending' &&
                                    order.external_id && (
                                        <button
                                            type="button"
                                            disabled={processingAction !== null}
                                            onClick={() =>
                                                runAction(
                                                    'sync',
                                                    `/admin/orders/${order.id}/sync-status`,
                                                )
                                            }
                                            className="border-border bg-muted/50 text-foreground hover:bg-accent inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
                                        >
                                            <RefreshCw
                                                className={`h-3.5 w-3.5 ${processingAction === 'sync' ? 'animate-spin' : ''}`}
                                            />
                                            Cek Status di DOKU
                                        </button>
                                    )}

                                {canFinance &&
                                    (order.status === 'pending' ||
                                        order.status === 'failed' ||
                                        order.status === 'expired') && (
                                        <button
                                            type="button"
                                            disabled={processingAction !== null}
                                            onClick={() =>
                                                runAction(
                                                    'mark-paid',
                                                    `/admin/orders/${order.id}/mark-paid`,
                                                    'Yakin menandai pesanan ini LUNAS secara manual? Hak akses produk dan notifikasi akan langsung dikirim ke pembeli.',
                                                )
                                            }
                                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-50"
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Tandai Lunas Manual
                                        </button>
                                    )}

                                {order.status === 'pending' && (
                                    <button
                                        type="button"
                                        disabled={processingAction !== null}
                                        onClick={() =>
                                            runAction(
                                                'cancel',
                                                `/admin/orders/${order.id}/cancel`,
                                                'Batalkan pesanan ini? Kupon yang terpakai (jika ada) akan dipulihkan.',
                                            )
                                        }
                                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/50"
                                    >
                                        <XCircle className="h-3.5 w-3.5" />
                                        Batalkan Pesanan
                                    </button>
                                )}

                                {order.status === 'paid' && (
                                    <>
                                        {canFulfillment &&
                                            order.items?.some(
                                                (i: any) =>
                                                    i.product_variation
                                                        ?.access_strategy ===
                                                    'gdrive_restricted',
                                            ) && (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        processingAction !==
                                                        null
                                                    }
                                                    onClick={() =>
                                                        runAction(
                                                            'sync-drive',
                                                            `/admin/orders/${order.id}/sync-drive-access`,
                                                        )
                                                    }
                                                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
                                                >
                                                    <RefreshCw
                                                        className={`h-3.5 w-3.5 ${processingAction === 'sync-drive' ? 'animate-spin' : ''}`}
                                                    />
                                                    Kirim Ulang Akses Drive
                                                </button>
                                            )}
                                        {canFulfillment && (
                                            <button
                                                type="button"
                                                disabled={
                                                    processingAction !== null
                                                }
                                                onClick={() =>
                                                    runAction(
                                                        'resend',
                                                        `/admin/orders/${order.id}/resend-notification`,
                                                    )
                                                }
                                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#313A2E] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 disabled:opacity-50 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                            >
                                                <Send className="h-3.5 w-3.5" />
                                                Kirim Ulang Email &amp; WA
                                            </button>
                                        )}
                                        {canFulfillment &&
                                            order.meta_consent_granted &&
                                            !order.meta_capi_sent_at && (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        processingAction !==
                                                        null
                                                    }
                                                    onClick={() =>
                                                        runAction(
                                                            'resend-meta-capi',
                                                            `/admin/orders/${order.id}/resend-meta-capi`,
                                                        )
                                                    }
                                                    className="border-border bg-muted/50 text-foreground hover:bg-accent inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
                                                >
                                                    <Activity
                                                        className={`h-3.5 w-3.5 ${processingAction === 'resend-meta-capi' ? 'animate-pulse' : ''}`}
                                                    />
                                                    Kirim Ulang Laporan Iklan
                                                    Meta
                                                </button>
                                            )}
                                        {canFulfillment &&
                                            order.meta_consent_granted &&
                                            !order.ga4_purchase_sent_at && (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        processingAction !==
                                                        null
                                                    }
                                                    onClick={() =>
                                                        runAction(
                                                            'resend-ga4-purchase',
                                                            `/admin/orders/${order.id}/resend-ga4-purchase`,
                                                        )
                                                    }
                                                    className="border-border bg-muted/50 text-foreground hover:bg-accent inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
                                                >
                                                    <Activity
                                                        className={`h-3.5 w-3.5 ${processingAction === 'resend-ga4-purchase' ? 'animate-pulse' : ''}`}
                                                    />
                                                    Kirim Ulang Laporan Google
                                                    Analytics
                                                </button>
                                            )}
                                        {canFinance && (
                                            <div
                                                className={
                                                    canFulfillment
                                                        ? 'border-border/70 border-t pt-3'
                                                        : ''
                                                }
                                            >
                                                {!showRefundForm ? (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            processingAction !==
                                                            null
                                                        }
                                                        onClick={() =>
                                                            setShowRefundForm(
                                                                true,
                                                            )
                                                        }
                                                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-semibold text-purple-700 transition-colors hover:bg-purple-100 disabled:opacity-50 dark:border-purple-900/50 dark:bg-purple-950/30 dark:text-purple-300 dark:hover:bg-purple-950/50"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                        Proses Refund
                                                    </button>
                                                ) : (
                                                    <div className="space-y-2.5 rounded-xl border border-purple-200 bg-purple-50/60 p-3 dark:border-purple-900/40 dark:bg-purple-950/20">
                                                        <p className="text-xs font-semibold text-purple-900 dark:text-purple-200">
                                                            Formulir Refund
                                                        </p>
                                                        <div className="space-y-1">
                                                            <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                                                                Nominal Refund
                                                                (Rp)
                                                            </label>
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                max={
                                                                    order.total_amount
                                                                }
                                                                value={
                                                                    refundAmount
                                                                }
                                                                onChange={(e) =>
                                                                    setRefundAmount(
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="border-input bg-background text-foreground w-full rounded-lg border px-2.5 py-1.5 text-xs"
                                                            />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                                                                Alasan Refund
                                                            </label>
                                                            <textarea
                                                                rows={2}
                                                                value={
                                                                    refundReason
                                                                }
                                                                onChange={(e) =>
                                                                    setRefundReason(
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="Jelaskan alasan refund..."
                                                                className="border-input bg-background text-foreground w-full rounded-lg border px-2.5 py-1.5 text-xs"
                                                            />
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    processingAction !==
                                                                        null ||
                                                                    !refundReason.trim()
                                                                }
                                                                onClick={
                                                                    handleRefundSubmit
                                                                }
                                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                                                            >
                                                                Konfirmasi
                                                                Refund
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setShowRefundForm(
                                                                        false,
                                                                    )
                                                                }
                                                                className="border-border text-muted-foreground rounded-lg border px-3 py-1.5 text-xs font-medium"
                                                            >
                                                                Batal
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}

                                {order.status === 'refunded' && (
                                    <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3 text-xs text-purple-900 dark:border-purple-900/40 dark:bg-purple-950/30 dark:text-purple-200">
                                        <p className="font-semibold">
                                            Refund telah diproses (Rp
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(
                                                order.refund_amount ??
                                                    order.total_amount,
                                            )}
                                            )
                                        </p>
                                        {order.refund_reason && (
                                            <p className="mt-1 opacity-90">
                                                Alasan: {order.refund_reason}
                                            </p>
                                        )}
                                    </div>
                                )}

                                {order.status === 'cancelled' && (
                                    <p className="text-muted-foreground text-xs">
                                        Pesanan sudah dibatalkan. Tidak ada aksi
                                        lanjutan yang tersedia.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Customer */}
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h3 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <User className="size-4" /> Data Pelanggan
                                </h3>
                            </div>
                            <dl className="space-y-3 text-sm">
                                <div>
                                    <dt className="text-muted-foreground">
                                        Nama Lengkap
                                    </dt>
                                    <dd className="text-foreground mt-1 font-medium">
                                        {order.customer_name}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Email
                                    </dt>
                                    <dd className="text-foreground mt-1 font-medium break-all">
                                        {order.customer_email}
                                    </dd>
                                </div>
                                {hasRestrictedDriveItem && (
                                    <div className="border-border border-t pt-3">
                                        <dt className="text-muted-foreground">
                                            Email Google Drive
                                        </dt>
                                        <dd className="mt-1.5 space-y-2">
                                            {canFulfillment ? (
                                                <form
                                                    onSubmit={(e) => {
                                                        e.preventDefault();
                                                        setProcessingAction(
                                                            'google-email',
                                                        );
                                                        router.patch(
                                                            `/admin/orders/${order.id}/google-email`,
                                                            {
                                                                google_email:
                                                                    googleEmailInput,
                                                            },
                                                            {
                                                                preserveScroll: true,
                                                                onFinish: () =>
                                                                    setProcessingAction(
                                                                        null,
                                                                    ),
                                                            },
                                                        );
                                                    }}
                                                    className="space-y-2"
                                                >
                                                    <input
                                                        type="email"
                                                        required
                                                        value={googleEmailInput}
                                                        onChange={(e) =>
                                                            setGoogleEmailInput(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="nama@gmail.com"
                                                        className="border-border bg-muted/50 text-foreground w-full rounded-xl border px-3 py-1.5 text-xs"
                                                    />
                                                    <button
                                                        type="submit"
                                                        disabled={
                                                            processingAction !==
                                                            null
                                                        }
                                                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300"
                                                    >
                                                        <RefreshCw
                                                            className={`h-3 w-3 ${processingAction === 'google-email' ? 'animate-spin' : ''}`}
                                                        />
                                                        Simpan &amp; Beri Akses
                                                        Drive
                                                    </button>
                                                </form>
                                            ) : (
                                                <span className="text-foreground text-xs font-medium">
                                                    {order.google_email ||
                                                        order.customer_email ||
                                                        '-'}
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                )}
                                <div>
                                    <dt className="text-muted-foreground">
                                        No. WhatsApp
                                    </dt>
                                    <dd className="text-foreground mt-1 font-medium">
                                        {order.customer_phone || '-'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Status Akun
                                    </dt>
                                    <dd className="mt-1">
                                        {order.user_id &&
                                        order.user?.role === 'member' ? (
                                            canMembers ? (
                                                <Link
                                                    href={`/admin/members/${order.user_id}/edit`}
                                                    className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-700/10 transition-colors ring-inset hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400"
                                                >
                                                    Terdaftar Member
                                                </Link>
                                            ) : (
                                                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-700/10 ring-inset dark:bg-blue-900/30 dark:text-blue-400">
                                                    Terdaftar Member
                                                </span>
                                            )
                                        ) : order.user_id ? (
                                            <span className="inline-flex items-center rounded-md bg-purple-50 px-2 py-1 text-xs font-medium text-purple-700 ring-1 ring-purple-700/10 ring-inset dark:bg-purple-900/30 dark:text-purple-400">
                                                Administrator
                                            </span>
                                        ) : (
                                            <span className="bg-muted text-muted-foreground inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-zinc-500/10 ring-inset">
                                                Tanpa Akun
                                            </span>
                                        )}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {/* Payment */}
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h3 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <CreditCard className="size-4" /> Informasi
                                    Pembayaran
                                </h3>
                            </div>
                            <dl className="space-y-3 text-sm">
                                <div>
                                    <dt className="text-muted-foreground">
                                        Metode
                                    </dt>
                                    <dd className="text-foreground mt-1 font-medium uppercase">
                                        {order.payment_method ||
                                            'DOKU Checkout'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        ID Pembayaran DOKU
                                    </dt>
                                    <dd className="text-foreground mt-1 font-mono text-xs font-medium break-all">
                                        {order.external_id || '-'}
                                    </dd>
                                </div>
                                {order.paid_at && (
                                    <div>
                                        <dt className="text-muted-foreground">
                                            Tanggal Lunas
                                        </dt>
                                        <dd className="text-foreground mt-1 font-medium">
                                            {formatDateTime(order.paid_at)}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        </div>

                        {/* Meta Tracking & CAPI */}
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h3 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Activity className="size-4" /> Pelacakan
                                    Iklan Meta
                                </h3>
                            </div>
                            <dl className="space-y-3 text-sm">
                                <div>
                                    <dt className="text-muted-foreground">
                                        Izin Pelacakan
                                    </dt>
                                    <dd className="mt-1">
                                        {order.meta_consent_granted ? (
                                            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20 ring-inset dark:bg-emerald-950/40 dark:text-emerald-300">
                                                Disetujui
                                            </span>
                                        ) : (
                                            <span className="bg-muted text-muted-foreground inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-zinc-500/20 ring-inset">
                                                Tidak Disetujui
                                            </span>
                                        )}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Status Laporan ke Meta
                                    </dt>
                                    <dd className="text-foreground mt-1 font-medium">
                                        {order.meta_capi_sent_at ? (
                                            <span className="text-xs text-emerald-700 dark:text-emerald-400">
                                                Terkirim pada{' '}
                                                {formatDateTimeWithSeconds(
                                                    order.meta_capi_sent_at,
                                                )}
                                            </span>
                                        ) : !order.meta_consent_granted ? (
                                            <span className="text-muted-foreground text-xs">
                                                Dilewati (tanpa izin pelacakan)
                                            </span>
                                        ) : order.status !== 'paid' ? (
                                            <span className="text-muted-foreground text-xs">
                                                Menunggu pembayaran lunas
                                            </span>
                                        ) : (
                                            <span className="text-xs text-amber-700 dark:text-amber-400">
                                                Belum terkirim
                                            </span>
                                        )}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Status Laporan Google Analytics
                                    </dt>
                                    <dd className="text-foreground mt-1 font-medium">
                                        {order.ga4_purchase_sent_at ? (
                                            <span className="text-xs text-emerald-700 dark:text-emerald-400">
                                                Terkirim pada{' '}
                                                {formatDateTimeWithSeconds(
                                                    order.ga4_purchase_sent_at,
                                                )}
                                            </span>
                                        ) : !order.meta_consent_granted ? (
                                            <span className="text-muted-foreground text-xs">
                                                Dilewati (tanpa izin pelacakan)
                                            </span>
                                        ) : order.status !== 'paid' ? (
                                            <span className="text-muted-foreground text-xs">
                                                Menunggu pembayaran lunas
                                            </span>
                                        ) : (
                                            <span className="text-xs text-amber-700 dark:text-amber-400">
                                                Belum terkirim
                                            </span>
                                        )}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmState !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setConfirmState(null);
                    }
                }}
                title={confirmState?.title ?? ''}
                description={confirmState?.description ?? ''}
                confirmLabel={confirmState?.confirmLabel ?? 'Ya, Lanjutkan'}
                variant={confirmState?.variant ?? 'destructive'}
                processing={processingAction !== null}
                onConfirm={() => {
                    const action = confirmState?.onConfirm;
                    setConfirmState(null);
                    action?.();
                }}
            />
        </AdminLayout>
    );
}
