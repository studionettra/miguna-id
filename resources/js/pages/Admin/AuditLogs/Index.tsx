import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    History,
    Info,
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
import { AppSelect } from '@/components/ui/app-select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateInput } from '@/components/ui/date-input';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDateTimeWithSeconds } from '@/lib/date';
import admin from '@/routes/admin';

type OperationsTab = 'alerts' | 'anomalies' | 'audit';
type SemanticTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedData<T> = {
    data: T[];
    links?: PaginationLink[];
};

type AlertContextItem = {
    label: string;
    value: string;
};

type AlertItem = {
    id: number;
    type: string;
    type_label?: string;
    severity: string;
    severity_label?: string;
    severity_tone?: SemanticTone;
    title: string;
    message: string;
    context?: Record<string, unknown> | null;
    context_items?: AlertContextItem[];
    ticket_id?: number | string | null;
    order_id?: number | string | null;
    resolved_at?: string | null;
    resolver?: { id: number; name: string } | null;
    created_at: string;
};

type AuditLogItem = {
    id: number;
    action: string;
    action_label?: string;
    action_category?: string;
    action_tone?: SemanticTone;
    description: string;
    details?: string[];
    admin?: { id: number; name: string; email?: string | null } | null;
    ip_address?: string | null;
    ip_label?: string;
    created_at: string;
};

type ActionFilterOption = {
    value: string;
    label: string;
    category: string;
};

type FailedJobItem = {
    id: number;
    uuid: string;
    connection: string;
    queue: string;
    queue_label?: string;
    job_name: string;
    job_label?: string;
    exception: string;
    error_summary?: string;
    failed_at: string;
};

function resolveTab(raw?: string): OperationsTab {
    if (raw === 'audit') return 'audit';
    if (raw === 'anomalies') return 'anomalies';
    return 'alerts';
}

function getToneBadgeClass(tone: SemanticTone = 'neutral'): string {
    switch (tone) {
        case 'success':
            return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-500/30';
        case 'info':
            return 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-500/30';
        case 'warning':
            return 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-500/30';
        case 'danger':
            return 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-500/30';
        default:
            return 'bg-muted text-foreground/80 ring-1 ring-inset ring-border';
    }
}

export default function OperationsIndex({
    tab = 'alerts',
    alerts,
    auditLogs,
    failedJobs = [],
    suspiciousOrderItems = [],
    suspiciousEntitlements = [],
    distinctActions = [],
    actionOptions = [],
    summary = { unresolved_alerts: 0, failed_jobs: 0, suspicious_items: 0 },
    filters = {},
}: {
    tab?: string;
    alerts: PaginatedData<AlertItem>;
    auditLogs: PaginatedData<AuditLogItem>;
    failedJobs?: FailedJobItem[];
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
    actionOptions?: ActionFilterOption[];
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
        start_date?: string;
        end_date?: string;
    };
}) {
    const { can } = usePermissions();
    const canFulfillment = can('manage-order-fulfillment');
    const canMembers = can('manage-members');

    const [activeTab, setActiveTab] = useState<OperationsTab>(resolveTab(tab));
    const [search, setSearch] = useState(filters.search || '');
    const [actionFilter, setActionFilter] = useState(filters.action || '');
    const [startDate, setStartDate] = useState(filters.start_date || '');
    const [endDate, setEndDate] = useState(filters.end_date || '');

    useEffect(() => {
        setActiveTab(resolveTab(tab));
    }, [tab]);

    const groupedActionOptions = useMemo(() => {
        const normalized: ActionFilterOption[] =
            actionOptions.length > 0
                ? actionOptions
                : distinctActions.map((act) => ({
                      value: act,
                      label: act,
                      category: 'Lainnya',
                  }));

        const groups = new Map<string, ActionFilterOption[]>();
        for (const opt of normalized) {
            const existing = groups.get(opt.category) ?? [];
            existing.push(opt);
            groups.set(opt.category, existing);
        }

        return Array.from(groups.entries());
    }, [actionOptions, distinctActions]);

    const switchTab = (nextTab: OperationsTab) => {
        setActiveTab(nextTab);
        router.get(
            '/admin/operations',
            { tab: nextTab },
            { preserveState: true, replace: true },
        );
    };

    const [confirmState, setConfirmState] = useState<{
        title: string;
        description: string;
        confirmLabel: string;
        variant?: 'destructive' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const resetOrderItemAnomaly = (orderId: number, itemId: number) => {
        setConfirmState({
            title: 'Reset Unduhan Item Pesanan?',
            description:
                'Tanda unduhan mencurigakan akan dihapus dan jumlah unduhan item pesanan ini direset ke 0.',
            confirmLabel: 'Ya, Reset',
            variant: 'primary',
            onConfirm: () => {
                router.post(
                    `/admin/orders/${orderId}/items/${itemId}/reset-downloads`,
                    {},
                    { preserveScroll: true },
                );
            },
        });
    };

    const resetEntitlementAnomaly = (entitlementId: number) => {
        setConfirmState({
            title: 'Reset Unduhan Akses Member?',
            description:
                'Tanda unduhan mencurigakan akan dihapus dan jumlah unduhan untuk akses member ini direset ke 0.',
            confirmLabel: 'Ya, Reset',
            variant: 'primary',
            onConfirm: () => {
                router.post(
                    `/admin/entitlements/${entitlementId}/reset-downloads`,
                    {},
                    { preserveScroll: true },
                );
            },
        });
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
        setConfirmState({
            title: 'Jalankan Ulang Semua Tugas?',
            description: `Seluruh ${failedJobs.length} tugas otomatis yang gagal akan dimasukkan kembali ke antrean untuk diproses ulang.`,
            confirmLabel: 'Ya, Jalankan Ulang',
            variant: 'primary',
            onConfirm: () => {
                router.post(
                    '/admin/failed-jobs/retry-all',
                    {},
                    { preserveScroll: true },
                );
            },
        });
    };

    const forgetFailedJob = (uuid: string) => {
        setConfirmState({
            title: 'Hapus Catatan Tugas Gagal?',
            description:
                'Catatan tugas otomatis yang gagal ini akan dihapus permanen dari daftar.',
            confirmLabel: 'Ya, Hapus',
            variant: 'destructive',
            onConfirm: () => {
                router.delete(`/admin/failed-jobs/${uuid}`, {
                    preserveScroll: true,
                });
            },
        });
    };

    const applyAuditFilters = (
        nextSearch = search,
        nextAction = actionFilter,
        nextStartDate = startDate,
        nextEndDate = endDate,
    ) => {
        router.get(
            '/admin/operations',
            {
                tab: 'audit',
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextAction ? { action: nextAction } : {}),
                ...(nextStartDate ? { start_date: nextStartDate } : {}),
                ...(nextEndDate ? { end_date: nextEndDate } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        {
            title: 'Riwayat Aktivitas & Peringatan',
            href: '/admin/operations',
        },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Riwayat Aktivitas & Peringatan | Admin" />

            <PageHeader
                title="Riwayat Aktivitas & Peringatan"
                description="Pantau peringatan operasional, unduhan mencurigakan, dan riwayat aktivitas admin."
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
                        Tugas Otomatis Gagal
                    </p>
                    <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
                        {summary.failed_jobs}
                    </p>
                </div>
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <p className="text-muted-foreground text-xs font-medium">
                        Unduhan Mencurigakan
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
                            label: 'Peringatan & Tugas Gagal',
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
                            label: 'Unduhan Mencurigakan',
                            icon: AlertTriangle,
                            badge:
                                summary.suspicious_items > 0
                                    ? summary.suspicious_items
                                    : undefined,
                        },
                        {
                            key: 'audit',
                            label: 'Riwayat Aktivitas Admin',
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
                        <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-6 py-4">
                            <h2 className="text-foreground text-sm font-semibold">
                                Daftar Peringatan Operasional
                            </h2>
                            <AppSelect
                                value={filters.alert_status || ''}
                                onChange={(val) =>
                                    router.get(
                                        '/admin/operations',
                                        {
                                            tab: 'alerts',
                                            ...(val
                                                ? {
                                                      alert_status: val,
                                                  }
                                                : {}),
                                        },
                                        { preserveState: true, replace: true },
                                    )
                                }
                                aria-label="Filter status peringatan"
                                size="sm"
                                tone="muted"
                                className="w-40"
                                options={[
                                    { value: '', label: 'Semua Status' },
                                    {
                                        value: 'unresolved',
                                        label: 'Belum Selesai',
                                    },
                                    {
                                        value: 'resolved',
                                        label: 'Sudah Selesai',
                                    },
                                ]}
                            />
                        </div>

                        <div className="divide-border divide-y">
                            {alerts.data.length === 0 ? (
                                <p className="text-muted-foreground px-6 py-12 text-center text-sm">
                                    Tidak ada peringatan operasional saat ini.
                                </p>
                            ) : (
                                alerts.data.map((alert) => {
                                    const severityTone: SemanticTone =
                                        alert.severity_tone ??
                                        (alert.severity === 'critical'
                                            ? 'danger'
                                            : alert.severity === 'info'
                                              ? 'info'
                                              : 'warning');
                                    const severityLabel =
                                        alert.severity_label ?? alert.severity;
                                    const typeLabel =
                                        alert.type_label ?? alert.type;
                                    const contextItems =
                                        alert.context_items ?? [];
                                    const ticketId =
                                        alert.ticket_id ??
                                        (alert.context?.ticket_id as
                                            | number
                                            | string
                                            | undefined);
                                    const orderId =
                                        alert.order_id ??
                                        (alert.context?.order_id as
                                            | number
                                            | string
                                            | undefined);

                                    return (
                                        <div
                                            key={alert.id}
                                            className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-start"
                                        >
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getToneBadgeClass(severityTone)}`}
                                                    >
                                                        {severityTone ===
                                                        'info' ? (
                                                            <Info className="size-3" />
                                                        ) : (
                                                            <AlertTriangle className="size-3" />
                                                        )}
                                                        {severityLabel}
                                                    </span>
                                                    <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                                                        {typeLabel}
                                                    </span>
                                                    <span className="text-muted-foreground text-xs">
                                                        {formatDateTimeWithSeconds(
                                                            alert.created_at,
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="text-foreground text-sm font-semibold">
                                                    {alert.title}
                                                </p>
                                                <p className="text-muted-foreground text-xs leading-relaxed">
                                                    {alert.message}
                                                </p>
                                                {(contextItems.length > 0 ||
                                                    ticketId ||
                                                    orderId) && (
                                                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                                                        {contextItems.map(
                                                            (item, idx) => (
                                                                <span
                                                                    key={`${item.label}-${idx}`}
                                                                    className="bg-muted text-muted-foreground rounded-md px-2 py-0.5"
                                                                >
                                                                    <span className="text-foreground/80 font-medium">
                                                                        {
                                                                            item.label
                                                                        }
                                                                        :
                                                                    </span>{' '}
                                                                    {item.value}
                                                                </span>
                                                            ),
                                                        )}
                                                        {ticketId && (
                                                            <Link
                                                                href={`/admin/tickets/${ticketId}`}
                                                                className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                                            >
                                                                Buka Tiket
                                                                &rarr;
                                                            </Link>
                                                        )}
                                                        {orderId && (
                                                            <Link
                                                                href={`/admin/orders/${orderId}`}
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
                                                            {alert.resolver
                                                                ?.name
                                                                ? `Oleh ${alert.resolver.name}`
                                                                : 'Diselesaikan'}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            resolveAlert(
                                                                alert.id,
                                                            )
                                                        }
                                                        className="border-border bg-muted/50 text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                                                    >
                                                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                                                        Tandai Selesai
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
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
                                Daftar Tugas Otomatis Gagal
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
                                        <th className="px-6 py-3">
                                            Jenis Tugas
                                        </th>
                                        <th className="px-6 py-3">Kategori</th>
                                        <th className="px-6 py-3">
                                            Penyebab Gagal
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
                                                Tidak ada tugas otomatis yang
                                                gagal.
                                            </td>
                                        </tr>
                                    ) : (
                                        failedJobs.map((job) => (
                                            <tr key={job.uuid}>
                                                <td className="text-foreground px-6 py-3 font-medium">
                                                    {job.job_label ||
                                                        job.job_name}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {job.queue_label ||
                                                        job.queue}
                                                </td>
                                                <td className="max-w-md px-6 py-3 break-words">
                                                    <p className="text-xs text-rose-600 dark:text-rose-400">
                                                        {job.error_summary ||
                                                            job.exception}
                                                    </p>
                                                    {job.exception &&
                                                        job.error_summary &&
                                                        job.exception !==
                                                            job.error_summary && (
                                                            <details className="mt-1">
                                                                <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-[11px]">
                                                                    Lihat detail
                                                                    teknis
                                                                </summary>
                                                                <p className="bg-muted text-muted-foreground mt-1 rounded-md p-2 font-mono text-[11px] break-all">
                                                                    {
                                                                        job.exception
                                                                    }
                                                                </p>
                                                            </details>
                                                        )}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {formatDateTimeWithSeconds(
                                                        job.failed_at,
                                                    )}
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
                                Unduhan Mencurigakan — Pesanan (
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
                                                Tidak ada pesanan dengan unduhan
                                                mencurigakan.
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
                                                                Hapus Tanda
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
                                Unduhan Mencurigakan — Akun Member (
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
                                                Tidak ada akun member dengan
                                                unduhan mencurigakan.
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
                                                                Hapus Tanda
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
                            className="flex flex-col flex-wrap items-stretch gap-3 md:flex-row md:items-center"
                        >
                            <div className="relative min-w-[200px] flex-1">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <Search className="size-4 text-zinc-400" />
                                </div>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari aktivitas, admin, atau keterangan..."
                                    className="border-border bg-muted/40 text-foreground block w-full rounded-xl border py-2 pr-3 pl-9 text-sm"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <DateInput
                                    value={startDate}
                                    onChange={setStartDate}
                                    aria-label="Tanggal mulai audit"
                                />
                                <span className="text-xs text-zinc-400">
                                    s/d
                                </span>
                                <DateInput
                                    value={endDate}
                                    onChange={setEndDate}
                                    aria-label="Tanggal akhir audit"
                                />
                            </div>
                            <AppSelect
                                value={actionFilter}
                                onChange={(val) => {
                                    setActionFilter(val);
                                    applyAuditFilters(
                                        search,
                                        val,
                                        startDate,
                                        endDate,
                                    );
                                }}
                                aria-label="Filter jenis aksi admin"
                                tone="muted"
                                searchable
                                searchPlaceholder="Cari jenis aksi..."
                                emptyMessage="Jenis aksi tidak ditemukan."
                                className="w-full sm:w-56"
                                popoverMinWidth={240}
                                options={[
                                    { value: '', label: 'Semua Aksi' },
                                    ...groupedActionOptions.flatMap(
                                        ([category, items]) =>
                                            items.map((opt) => ({
                                                value: opt.value,
                                                label: opt.label,
                                                subtitle:
                                                    groupedActionOptions.length >
                                                    1
                                                        ? category
                                                        : undefined,
                                            })),
                                    ),
                                ]}
                            />
                            <div className="flex items-center gap-2">
                                <button
                                    type="submit"
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                >
                                    <Search className="size-3.5" />
                                    Cari
                                </button>
                                {(filters.search ||
                                    filters.action ||
                                    filters.start_date ||
                                    filters.end_date) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            setActionFilter('');
                                            setStartDate('');
                                            setEndDate('');
                                            applyAuditFilters('', '', '', '');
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
                                            Keterangan
                                        </th>
                                        <th className="px-6 py-3.5">
                                            Alamat IP
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {auditLogs.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-6 py-12 text-center"
                                            >
                                                Belum ada catatan aktivitas
                                                admin.
                                            </td>
                                        </tr>
                                    ) : (
                                        auditLogs.data.map((log) => {
                                            const actionLabel =
                                                log.action_label || log.action;
                                            const showCategoryHint =
                                                Boolean(log.action_category) &&
                                                !actionLabel
                                                    .toLowerCase()
                                                    .includes(
                                                        (
                                                            log.action_category ||
                                                            ''
                                                        ).toLowerCase(),
                                                    );

                                            return (
                                                <tr key={log.id}>
                                                    <td className="px-6 py-3.5 whitespace-nowrap">
                                                        {formatDateTimeWithSeconds(
                                                            log.created_at,
                                                        )}
                                                    </td>
                                                    <td className="text-foreground px-6 py-3.5 font-medium whitespace-nowrap">
                                                        {log.admin?.name ||
                                                            'Sistem'}
                                                    </td>
                                                    <td className="px-6 py-3.5 whitespace-nowrap">
                                                        <div className="flex flex-col items-start gap-0.5">
                                                            <span
                                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getToneBadgeClass(log.action_tone)}`}
                                                            >
                                                                {actionLabel}
                                                            </span>
                                                            {showCategoryHint && (
                                                                <span className="text-muted-foreground pl-1 text-[11px]">
                                                                    {
                                                                        log.action_category
                                                                    }
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="text-foreground px-6 py-3.5 text-sm">
                                                        <p className="leading-snug">
                                                            {log.description}
                                                        </p>
                                                        {log.details &&
                                                            log.details.length >
                                                                0 && (
                                                                <p className="text-muted-foreground mt-0.5 text-xs">
                                                                    {log.details.join(
                                                                        ' · ',
                                                                    )}
                                                                </p>
                                                            )}
                                                    </td>
                                                    <td className="text-muted-foreground px-6 py-3.5 whitespace-nowrap tabular-nums">
                                                        {log.ip_label ||
                                                            log.ip_address ||
                                                            '-'}
                                                    </td>
                                                </tr>
                                            );
                                        })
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

            <ConfirmDialog
                open={confirmState !== null}
                onOpenChange={(open) => {
                    if (!open) setConfirmState(null);
                }}
                title={confirmState?.title ?? ''}
                description={confirmState?.description ?? ''}
                confirmLabel={confirmState?.confirmLabel ?? 'Ya, Lanjutkan'}
                variant={confirmState?.variant ?? 'destructive'}
                onConfirm={() => {
                    const action = confirmState?.onConfirm;
                    setConfirmState(null);
                    action?.();
                }}
            />
        </AdminLayout>
    );
}
