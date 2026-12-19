import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    History,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    Trash2,
    X,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { AdminTabBar, type AdminTabItem } from '@/components/admin-tab-bar';
import { PageHeader } from '@/components/page-header';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDateTimeWithSeconds } from '@/lib/date';
import admin from '@/routes/admin';

type OperationsTab = 'alerts' | 'anomalies' | 'audit';

function resolveTab(raw?: string): OperationsTab {
    if (raw === 'audit') return 'audit';
    if (raw === 'anomalies') return 'anomalies';
    return 'alerts';
}

export default function OperationsIndex({
    tab = 'alerts',
    alerts,
    auditLogs,
    failedJobs = [],
    suspiciousOrderItems = [],
    suspiciousEntitlements = [],
    distinctActions = [],
    summary = { unresolved_alerts: 0, failed_jobs: 0, suspicious_items: 0 },
    filters = {},
}: {
    tab?: string;
    alerts: any;
    auditLogs: any;
    failedJobs?: Array<{
        id: number;
        uuid: string;
        connection: string;
        queue: string;
        job_name: string;
        exception: string;
        failed_at: string;
    }>;
    suspiciousOrderItems?: Array<{
        id: number;
        order_id: number;
        download_count: number;
        suspicious_flagged_at: string;
        order?: {
            id: number;
            order_number: string;
            customer_name?: string | null;
            customer_email?: string | null;
        } | null;
        product?: { id: number; title: string } | null;
    }>;
    suspiciousEntitlements?: Array<{
        id: number;
        user_id: number;
        download_count: number;
        suspicious_flagged_at: string;
        user?: { id: number; name: string; email: string } | null;
        product?: { id: number; title: string } | null;
    }>;
    distinctActions?: string[];
    summary?: {
        unresolved_alerts: number;
        failed_jobs: number;
        suspicious_items: number;
    };
    filters?: {
        tab?: string;
        alert_status?: string;
        search?: string;
        action?: string;
    };
}) {
    const { can } = usePermissions();
    const canFulfillment = can('manage-order-fulfillment');
    const canMembers = can('manage-members');

    const [activeTab, setActiveTab] = useState<OperationsTab>(resolveTab(tab));
    const [search, setSearch] = useState(filters.search || '');
    const [actionFilter, setActionFilter] = useState(filters.action || '');

    useEffect(() => {
        setActiveTab(resolveTab(tab));
    }, [tab]);

    const switchTab = (nextTab: OperationsTab) => {
        setActiveTab(nextTab);
        router.get(
            '/admin/operations',
            { tab: nextTab },
            { preserveState: true, replace: true },
        );
    };

    const resetOrderItemAnomaly = (orderId: number, itemId: number) => {
        if (
            confirm(
                'Reset statistik unduhan dan tanda anomali item pesanan ini?',
            )
        ) {
            router.post(
                `/admin/orders/${orderId}/items/${itemId}/reset-downloads`,
                {},
                { preserveScroll: true },
            );
        }
    };

    const resetEntitlementAnomaly = (entitlementId: number) => {
        if (
            confirm(
                'Reset statistik unduhan dan tanda anomali hak akses member ini?',
            )
        ) {
            router.post(
                `/admin/entitlements/${entitlementId}/reset-downloads`,
                {},
                { preserveScroll: true },
            );
        }
    };

    const resolveAlert = (id: number) => {
        router.post(
            `/admin/alerts/${id}/resolve`,
            {},
            { preserveScroll: true },
        );
    };

    const retryFailedJob = (uuid: string) => {
        router.post(
            `/admin/failed-jobs/${uuid}/retry`,
            {},
            { preserveScroll: true },
        );
    };

    const retryAllFailedJobs = () => {
        if (
            confirm(
                `Jalankan ulang seluruh ${failedJobs.length} job gagal di antrean?`,
            )
        ) {
            router.post(
                '/admin/failed-jobs/retry-all',
                {},
                { preserveScroll: true },
            );
        }
    };

    const forgetFailedJob = (uuid: string) => {
        if (confirm('Hapus catatan job gagal ini dari antrean?')) {
            router.delete(`/admin/failed-jobs/${uuid}`, {
                preserveScroll: true,
            });
        }
    };

    const applyAuditFilters = (
        nextSearch = search,
        nextAction = actionFilter,
    ) => {
        router.get(
            '/admin/operations',
            {
                tab: 'audit',
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextAction ? { action: nextAction } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Log & Peringatan', href: '/admin/operations' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Log & Peringatan Sistem | Admin" />

            <PageHeader
                title="Log Audit & Peringatan Sistem"
                description="Pantau kegagalan antrean, anomali akses IP, dan riwayat tindakan sensitif admin."
            />

            {/* Summary Badges */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <p className="text-muted-foreground text-xs font-medium">
                        Peringatan Belum Selesai
                    </p>
                    <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
                        {summary.unresolved_alerts}
                    </p>
                </div>
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <p className="text-muted-foreground text-xs font-medium">
                        Antrean Gagal (Failed Jobs)
                    </p>
                    <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
                        {summary.failed_jobs}
                    </p>
                </div>
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <p className="text-muted-foreground text-xs font-medium">
                        Item Ditandai Anomali IP
                    </p>
                    <p className="text-foreground mt-1 text-2xl font-bold">
                        {summary.suspicious_items}
                    </p>
                </div>
            </div>

            {/* Tabs */}
            <AdminTabBar<OperationsTab>
                tabs={
                    [
                        {
                            key: 'alerts',
                            label: 'Peringatan & Antrean Gagal',
                            icon: ShieldAlert,
                            badge:
                                summary.unresolved_alerts +
                                    summary.failed_jobs >
                                0
                                    ? summary.unresolved_alerts +
                                      summary.failed_jobs
                                    : undefined,
                        },
                        {
                            key: 'anomalies',
                            label: 'Anomali Unduhan',
                            icon: AlertTriangle,
                            badge:
                                summary.suspicious_items > 0
                                    ? summary.suspicious_items
                                    : undefined,
                        },
                        {
                            key: 'audit',
                            label: 'Audit Log Admin',
                            icon: History,
                        },
                    ] satisfies AdminTabItem<OperationsTab>[]
                }
                activeTab={activeTab}
                onChange={switchTab}
                ariaLabel="Tab operasional dan log admin"
            />

            {activeTab === 'alerts' ? (
                <div className="space-y-6">
                    {/* Admin Alerts List */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border flex items-center justify-between border-b px-6 py-4">
                            <h2 className="text-foreground text-sm font-semibold">
                                Daftar Peringatan Operasional
                            </h2>
                            <select
                                value={filters.alert_status || ''}
                                onChange={(e) =>
                                    router.get(
                                        '/admin/operations',
                                        {
                                            tab: 'alerts',
                                            ...(e.target.value
                                                ? {
                                                      alert_status:
                                                          e.target.value,
                                                  }
                                                : {}),
                                        },
                                        { preserveState: true, replace: true },
                                    )
                                }
                                className="border-border bg-muted/50 rounded-xl border px-3 py-1.5 text-xs"
                            >
                                <option value="">Semua Status</option>
                                <option value="unresolved">
                                    Belum Selesai
                                </option>
                                <option value="resolved">Sudah Selesai</option>
                            </select>
                        </div>

                        <div className="divide-border divide-y">
                            {alerts.data.length === 0 ? (
                                <p className="text-muted-foreground px-6 py-12 text-center text-sm">
                                    Tidak ada peringatan operasional saat ini.
                                </p>
                            ) : (
                                alerts.data.map((alert: any) => (
                                    <div
                                        key={alert.id}
                                        className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-start"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        alert.severity ===
                                                        'critical'
                                                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                                    }`}
                                                >
                                                    <AlertTriangle className="size-3" />
                                                    {alert.severity.toUpperCase()}
                                                </span>
                                                <span className="font-mono text-[11px] text-zinc-400">
                                                    {alert.type}
                                                </span>
                                                <span className="text-xs text-zinc-400">
                                                    {formatDateTimeWithSeconds(
                                                        alert.created_at,
                                                    )}
                                                </span>
                                            </div>
                                            <p className="text-foreground text-sm font-semibold">
                                                {alert.title}
                                            </p>
                                            <p className="text-muted-foreground text-xs">
                                                {alert.message}
                                            </p>
                                            {alert.context &&
                                                typeof alert.context ===
                                                    'object' &&
                                                Object.keys(alert.context)
                                                    .length > 0 && (
                                                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                                                        {Object.entries(
                                                            alert.context,
                                                        )
                                                            .slice(0, 5)
                                                            .map(
                                                                ([
                                                                    key,
                                                                    value,
                                                                ]) => (
                                                                    <span
                                                                        key={
                                                                            key
                                                                        }
                                                                        className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 font-mono"
                                                                    >
                                                                        {key}:{' '}
                                                                        {value ===
                                                                            null ||
                                                                        value ===
                                                                            undefined
                                                                            ? '-'
                                                                            : typeof value ===
                                                                                    'string' ||
                                                                                typeof value ===
                                                                                    'number' ||
                                                                                typeof value ===
                                                                                    'boolean'
                                                                              ? String(
                                                                                    value,
                                                                                )
                                                                              : JSON.stringify(
                                                                                    value,
                                                                                )}
                                                                    </span>
                                                                ),
                                                            )}
                                                        {alert.context
                                                            .ticket_id && (
                                                            <Link
                                                                href={`/admin/tickets/${alert.context.ticket_id}`}
                                                                className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                                            >
                                                                Buka Tiket
                                                                &rarr;
                                                            </Link>
                                                        )}
                                                        {alert.context
                                                            .order_id && (
                                                            <Link
                                                                href={`/admin/orders/${alert.context.order_id}`}
                                                                className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                                            >
                                                                Buka Pesanan
                                                                &rarr;
                                                            </Link>
                                                        )}
                                                    </div>
                                                )}
                                        </div>

                                        <div className="shrink-0 text-right">
                                            {alert.resolved_at ? (
                                                <div className="space-y-1">
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                        <CheckCircle2 className="size-3.5" />
                                                        Selesai
                                                    </span>
                                                    <p className="text-muted-foreground text-[11px]">
                                                        {alert.resolver?.name
                                                            ? `Oleh ${alert.resolver.name}`
                                                            : 'Diselesaikan'}
                                                    </p>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        resolveAlert(alert.id)
                                                    }
                                                    className="border-border bg-muted/50 text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                                                >
                                                    <CheckCircle2 className="size-3.5 text-emerald-600" />
                                                    Tandai Selesai
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {alerts.links && alerts.links.length > 3 && (
                            <div className="border-border border-t p-4">
                                <AdminPagination
                                    links={alerts.links}
                                    className="flex flex-wrap items-center justify-center gap-1 text-xs"
                                />
                            </div>
                        )}
                    </div>

                    {/* Failed Jobs Table */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
                            <h2 className="text-foreground text-sm font-semibold">
                                Antrean Gagal (failed_jobs)
                            </h2>
                            {failedJobs.length > 0 && (
                                <button
                                    type="button"
                                    onClick={retryAllFailedJobs}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#313A2E] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                >
                                    <RefreshCw className="size-3.5" />
                                    Coba Ulang Semua
                                </button>
                            )}
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs">
                                <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Job</th>
                                        <th className="px-6 py-3">Antrean</th>
                                        <th className="px-6 py-3">
                                            Ringkasan Error
                                        </th>
                                        <th className="px-6 py-3">
                                            Waktu Gagal
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {failedJobs.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-6 py-10 text-center"
                                            >
                                                Tidak ada job gagal di antrean.
                                            </td>
                                        </tr>
                                    ) : (
                                        failedJobs.map((job) => (
                                            <tr key={job.uuid}>
                                                <td className="text-foreground px-6 py-3 font-mono font-semibold">
                                                    {job.job_name}
                                                </td>
                                                <td className="px-6 py-3">
                                                    {job.queue}
                                                </td>
                                                <td className="max-w-md px-6 py-3 font-mono text-[11px] break-words text-rose-600 dark:text-rose-400">
                                                    {job.exception}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {job.failed_at}
                                                </td>
                                                <td className="px-6 py-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                retryFailedJob(
                                                                    job.uuid,
                                                                )
                                                            }
                                                            className="border-border text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                                                        >
                                                            <RefreshCw className="size-3" />
                                                            Coba Ulang
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                forgetFailedJob(
                                                                    job.uuid,
                                                                )
                                                            }
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                                        >
                                                            <Trash2 className="size-3" />
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : activeTab === 'anomalies' ? (
                <div className="space-y-6">
                    {/* Suspicious Order Items */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border border-b px-6 py-4">
                            <h2 className="text-foreground text-sm font-semibold">
                                Item Pesanan Ditandai Anomali IP (
                                {suspiciousOrderItems.length})
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs">
                                <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Pesanan</th>
                                        <th className="px-6 py-3">Pelanggan</th>
                                        <th className="px-6 py-3">Produk</th>
                                        <th className="px-6 py-3">
                                            Total Unduhan
                                        </th>
                                        <th className="px-6 py-3">
                                            Waktu Ditandai
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {suspiciousOrderItems.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="text-muted-foreground px-6 py-10 text-center"
                                            >
                                                Tidak ada item pesanan yang
                                                ditandai anomali IP.
                                            </td>
                                        </tr>
                                    ) : (
                                        suspiciousOrderItems.map((item) => (
                                            <tr key={item.id}>
                                                <td className="px-6 py-3 font-mono font-semibold">
                                                    <Link
                                                        href={`/admin/orders/${item.order_id}`}
                                                        className="text-primary hover:underline"
                                                    >
                                                        {item.order
                                                            ?.order_number ||
                                                            `#${item.order_id}`}
                                                    </Link>
                                                </td>
                                                <td className="px-6 py-3">
                                                    <div className="text-foreground font-medium">
                                                        {item.order
                                                            ?.customer_name ||
                                                            'Tamu'}
                                                    </div>
                                                    <div className="text-[11px]">
                                                        {item.order
                                                            ?.customer_email ||
                                                            '-'}
                                                    </div>
                                                </td>
                                                <td className="text-foreground px-6 py-3 font-medium">
                                                    {item.product?.title ||
                                                        'Produk Digital'}
                                                </td>
                                                <td className="px-6 py-3 font-semibold">
                                                    {item.download_count} kali
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {formatDateTimeWithSeconds(
                                                        item.suspicious_flagged_at,
                                                    )}
                                                </td>
                                                <td className="px-6 py-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-2">
                                                        <Link
                                                            href={`/admin/orders/${item.order_id}`}
                                                            className="border-border text-foreground/90 hover:bg-accent rounded-lg border px-2.5 py-1 text-xs font-medium"
                                                        >
                                                            Detail
                                                        </Link>
                                                        {canFulfillment && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    resetOrderItemAnomaly(
                                                                        item.order_id,
                                                                        item.id,
                                                                    )
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#313A2E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007]"
                                                            >
                                                                <RotateCcw className="size-3" />
                                                                Reset Anomali
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Suspicious Member Entitlements */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border border-b px-6 py-4">
                            <h2 className="text-foreground text-sm font-semibold">
                                Hak Akses Member Ditandai Anomali IP (
                                {suspiciousEntitlements.length})
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs">
                                <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Member</th>
                                        <th className="px-6 py-3">Produk</th>
                                        <th className="px-6 py-3">
                                            Total Unduhan
                                        </th>
                                        <th className="px-6 py-3">
                                            Waktu Ditandai
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {suspiciousEntitlements.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-6 py-10 text-center"
                                            >
                                                Tidak ada hak akses member yang
                                                ditandai anomali IP.
                                            </td>
                                        </tr>
                                    ) : (
                                        suspiciousEntitlements.map((ent) => (
                                            <tr key={ent.id}>
                                                <td className="px-6 py-3">
                                                    <div className="text-foreground font-medium">
                                                        {ent.user?.name ||
                                                            `Member #${ent.user_id}`}
                                                    </div>
                                                    <div className="text-[11px]">
                                                        {ent.user?.email || '-'}
                                                    </div>
                                                </td>
                                                <td className="text-foreground px-6 py-3 font-medium">
                                                    {ent.product?.title ||
                                                        'Produk Digital'}
                                                </td>
                                                <td className="px-6 py-3 font-semibold">
                                                    {ent.download_count} kali
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {formatDateTimeWithSeconds(
                                                        ent.suspicious_flagged_at,
                                                    )}
                                                </td>
                                                <td className="px-6 py-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-2">
                                                        <Link
                                                            href={`/admin/members/${ent.user_id}/edit`}
                                                            className="border-border text-foreground/90 hover:bg-accent rounded-lg border px-2.5 py-1 text-xs font-medium"
                                                        >
                                                            Lihat Member
                                                        </Link>
                                                        {canMembers && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    resetEntitlementAnomaly(
                                                                        ent.id,
                                                                    )
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#313A2E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007]"
                                                            >
                                                                <RotateCcw className="size-3" />
                                                                Reset Anomali
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyAuditFilters();
                            }}
                            className="flex flex-col items-stretch gap-3 md:flex-row md:items-center"
                        >
                            <div className="relative flex-1">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <Search className="size-4 text-zinc-400" />
                                </div>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari deskripsi atau aksi audit..."
                                    className="border-border bg-muted/40 text-foreground block w-full rounded-xl border py-2 pr-3 pl-9 text-sm"
                                />
                            </div>
                            <select
                                value={actionFilter}
                                onChange={(e) => {
                                    setActionFilter(e.target.value);
                                    applyAuditFilters(search, e.target.value);
                                }}
                                className="border-border bg-muted/40 rounded-xl border px-3 py-2 text-sm"
                            >
                                <option value="">Semua Aksi</option>
                                {distinctActions.map((act) => (
                                    <option key={act} value={act}>
                                        {act}
                                    </option>
                                ))}
                            </select>
                            <div className="flex items-center gap-2">
                                <button
                                    type="submit"
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                >
                                    <Search className="size-3.5" />
                                    Cari
                                </button>
                                {(filters.search || filters.action) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            setActionFilter('');
                                            applyAuditFilters('', '');
                                        }}
                                        className="border-border text-muted-foreground hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                                    >
                                        <X className="size-3.5" />
                                        Reset
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs">
                                <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3.5">Waktu</th>
                                        <th className="px-6 py-3.5">Admin</th>
                                        <th className="px-6 py-3.5">Aksi</th>
                                        <th className="px-6 py-3.5">
                                            Deskripsi
                                        </th>
                                        <th className="px-6 py-3.5">IP</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {auditLogs.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-6 py-12 text-center"
                                            >
                                                Belum ada catatan audit admin.
                                            </td>
                                        </tr>
                                    ) : (
                                        auditLogs.data.map((log: any) => (
                                            <tr key={log.id}>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {formatDateTimeWithSeconds(
                                                        log.created_at,
                                                    )}
                                                </td>
                                                <td className="text-foreground px-6 py-3 font-medium">
                                                    {log.admin?.name ||
                                                        'Sistem'}
                                                </td>
                                                <td className="px-6 py-3">
                                                    <span className="bg-muted text-foreground/90 rounded px-2 py-0.5 font-mono text-[11px]">
                                                        {log.action}
                                                    </span>
                                                </td>
                                                <td className="text-foreground px-6 py-3 text-sm">
                                                    {log.description}
                                                </td>
                                                <td className="px-6 py-3 font-mono">
                                                    {log.ip_address || '-'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {auditLogs.links && auditLogs.links.length > 3 && (
                            <div className="border-border border-t p-4">
                                <AdminPagination
                                    links={auditLogs.links}
                                    className="flex flex-wrap items-center justify-center gap-1 text-xs"
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
