import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    BellRing,
    CreditCard,
    Download,
    Globe,
    Heart,
    Key,
    Layers,
    Link2,
    MonitorSmartphone,
    MousePointerClick,
    Search,
    Share2,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Webhook,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminTabBar, type AdminTabItem } from '@/components/admin-tab-bar';
import { PageHeader } from '@/components/page-header';
import { DateInput } from '@/components/ui/date-input';
import { formatDateTime } from '@/lib/date';
import admin from '@/routes/admin';

type AnalyticsTab =
    | 'sales'
    | 'marketing_seo'
    | 'referral_recovery'
    | 'products_downloads'
    | 'tracking_gateway';

interface Filters {
    range?: string;
    start_date?: string;
    end_date?: string;
}

const TAB_DEFINITIONS: Record<
    AnalyticsTab,
    { label: string; icon: typeof BarChart3 }
> = {
    sales: { label: 'Penjualan & Pembayaran', icon: CreditCard },
    marketing_seo: { label: 'Kanal Pemasaran & SEO', icon: Globe },
    referral_recovery: { label: 'Referral & Pemulihan', icon: Share2 },
    products_downloads: {
        label: 'Produk, Wishlist & Unduhan',
        icon: Download,
    },
    tracking_gateway: {
        label: 'Pelacakan Iklan & Pembayaran',
        icon: Webhook,
    },
};

const REFERRAL_STATUS_LABELS: Record<string, string> = {
    rewarded: 'Hadiah Terbit',
    pending: 'Menunggu',
    revoked: 'Dibatalkan',
    expired: 'Kedaluwarsa',
    cancelled: 'Dibatalkan',
};

const WEBHOOK_STATUS_LABELS: Record<string, string> = {
    processed: 'Diproses',
    received: 'Diterima',
    already_paid: 'Sudah Lunas',
    ignored: 'Diabaikan',
    ignored_terminal: 'Diabaikan',
    failed: 'Gagal',
    not_found: 'Tidak Ditemukan',
    amount_mismatch: 'Nominal Berbeda',
};

const WEBHOOK_EVENT_TYPE_LABELS: Record<string, string> = {
    success: 'Pembayaran Berhasil',
    paid: 'Pembayaran Lunas',
    pending: 'Menunggu Pembayaran',
    failed: 'Pembayaran Gagal',
    expired: 'Kedaluwarsa',
    cancelled: 'Dibatalkan',
    refunded: 'Refund',
    charge_succeeded: 'Pembayaran Berhasil',
    charge_failed: 'Pembayaran Gagal',
};

const formatStatusLabel = (
    status: string | null | undefined,
    map: Record<string, string>,
): string => {
    if (!status) return '-';
    const key = String(status).toLowerCase();
    return map[key] || status;
};

export default function AdminAnalyticsIndex({
    tab = 'sales',
    allowedTabs = ['products_downloads'],
    salesAnalytics = null,
    marketingSeoAnalytics = null,
    referralRecoveryAnalytics = null,
    productDownloadAnalytics = null,
    trackingWebhookAnalytics = null,
    filters = {},
}: {
    tab?: string;
    allowedTabs?: string[];
    salesAnalytics?: any;
    marketingSeoAnalytics?: any;
    referralRecoveryAnalytics?: any;
    productDownloadAnalytics?: any;
    trackingWebhookAnalytics?: any;
    filters?: Filters;
}) {
    const activeTab = (
        allowedTabs.includes(tab)
            ? tab
            : (allowedTabs[0] ?? 'products_downloads')
    ) as AnalyticsTab;

    const [startDate, setStartDate] = useState(filters.start_date || '');
    const [endDate, setEndDate] = useState(filters.end_date || '');
    const [activeTrendIndex, setActiveTrendIndex] = useState<number | null>(
        null,
    );

    useEffect(() => {
        setStartDate(filters.start_date || '');
        setEndDate(filters.end_date || '');
        setActiveTrendIndex(null);
    }, [filters.start_date, filters.end_date, filters.range, activeTab]);

    const activeRange = filters.range || '30d';

    const formatNumber = (val: number | null | undefined) =>
        new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(
            Number(val || 0),
        );

    const navigateWithFilters = (
        nextTab: AnalyticsTab,
        nextParams: Record<string, string>,
    ) => {
        router.get(
            '/admin/analytics',
            { tab: nextTab, ...nextParams },
            { preserveState: true, replace: true },
        );
    };

    const switchTab = (nextTab: AnalyticsTab) => {
        const params: Record<string, string> = {};
        if (activeRange === 'custom') {
            if (filters.start_date) params.start_date = filters.start_date;
            if (filters.end_date) params.end_date = filters.end_date;
        } else {
            params.range = activeRange;
        }
        navigateWithFilters(nextTab, params);
    };

    const selectPresetRange = (range: string) => {
        setStartDate('');
        setEndDate('');
        navigateWithFilters(activeTab, { range });
    };

    const applyCustomDate = (e: React.FormEvent) => {
        e.preventDefault();
        navigateWithFilters(activeTab, {
            start_date: startDate,
            end_date: endDate,
        });
    };

    const visibleTabs: AdminTabItem<AnalyticsTab>[] = allowedTabs
        .filter((key): key is AnalyticsTab => key in TAB_DEFINITIONS)
        .map((key) => ({
            key,
            label: TAB_DEFINITIONS[key].label,
            icon: TAB_DEFINITIONS[key].icon,
        }));

    const presets = [
        { key: '7d', label: '7 Hari' },
        { key: '30d', label: '30 Hari' },
        { key: '90d', label: '90 Hari' },
        { key: 'all', label: 'Semua' },
    ];

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Laporan & Analitik', href: '/admin/analytics' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Laporan & Analitik Lanjutan | Admin" />

            <PageHeader
                title="Laporan & Analitik Lanjutan"
                description="Pantau performa penjualan, referral, unduhan, dan pelacakan iklan."
            />

            {/* Global Period Filter Bar */}
            <div className="border-border bg-card text-card-foreground flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-2xs lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-1.5">
                    {presets.map((p) => (
                        <button
                            key={p.key}
                            type="button"
                            onClick={() => selectPresetRange(p.key)}
                            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                activeRange === p.key
                                    ? 'bg-[#313A2E] text-white dark:bg-[#f4f7f3] dark:text-[#081007]'
                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>

                <form
                    onSubmit={applyCustomDate}
                    className="flex flex-wrap items-center gap-2"
                >
                    <DateInput
                        value={startDate}
                        onChange={setStartDate}
                        aria-label="Tanggal mulai"
                        align="right"
                    />
                    <span className="text-xs text-zinc-400">s/d</span>
                    <DateInput
                        value={endDate}
                        onChange={setEndDate}
                        aria-label="Tanggal akhir"
                        align="right"
                    />
                    <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#ED2144] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#d4193b]"
                    >
                        Terapkan
                    </button>
                </form>
            </div>

            {/* Tabs */}
            <AdminTabBar<AnalyticsTab>
                tabs={visibleTabs}
                activeTab={activeTab}
                onChange={switchTab}
                ariaLabel="Kategori laporan analitik"
            />

            {/* TAB 1: PENJUALAN & PEMBAYARAN */}
            {activeTab === 'sales' && salesAnalytics && (
                <div className="space-y-6">
                    {/* Bundle vs Standalone & Order Bump */}
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-4 flex items-center justify-between border-b pb-3">
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Layers className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Bundle vs Produk Satuan
                                </h2>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div className="border-border bg-muted/25 rounded-xl border p-4">
                                    <span className="text-muted-foreground font-medium">
                                        Bundle
                                    </span>
                                    <p className="text-foreground mt-1 text-xl font-bold tabular-nums">
                                        {formatNumber(
                                            salesAnalytics.bundle_vs_standalone
                                                .bundle.items_count,
                                        )}{' '}
                                        item
                                    </p>
                                    <p className="text-muted-foreground mt-0.5">
                                        {formatNumber(
                                            salesAnalytics.bundle_vs_standalone
                                                .bundle.orders_count,
                                        )}{' '}
                                        pesanan
                                    </p>
                                    {salesAnalytics.bundle_vs_standalone.bundle
                                        .revenue !== null && (
                                        <p className="mt-2 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                            Rp{' '}
                                            {formatNumber(
                                                salesAnalytics
                                                    .bundle_vs_standalone.bundle
                                                    .revenue,
                                            )}
                                        </p>
                                    )}
                                </div>
                                <div className="border-border bg-muted/25 rounded-xl border p-4">
                                    <span className="text-muted-foreground font-medium">
                                        Produk Satuan
                                    </span>
                                    <p className="text-foreground mt-1 text-xl font-bold tabular-nums">
                                        {formatNumber(
                                            salesAnalytics.bundle_vs_standalone
                                                .standalone.items_count,
                                        )}{' '}
                                        item
                                    </p>
                                    <p className="text-muted-foreground mt-0.5">
                                        {formatNumber(
                                            salesAnalytics.bundle_vs_standalone
                                                .standalone.orders_count,
                                        )}{' '}
                                        pesanan
                                    </p>
                                    {salesAnalytics.bundle_vs_standalone
                                        .standalone.revenue !== null && (
                                        <p className="text-foreground mt-2 font-mono font-semibold">
                                            Rp{' '}
                                            {formatNumber(
                                                salesAnalytics
                                                    .bundle_vs_standalone
                                                    .standalone.revenue,
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {salesAnalytics.bundle_vs_standalone.top_bundles
                                .length > 0 && (
                                <div className="border-border/70 mt-4 space-y-2 border-t pt-4 text-xs">
                                    <p className="text-muted-foreground font-semibold uppercase">
                                        Bundle Terlaris
                                    </p>
                                    {salesAnalytics.bundle_vs_standalone.top_bundles.map(
                                        (b: any) => (
                                            <div
                                                key={b.id}
                                                className="flex items-center justify-between gap-2"
                                            >
                                                <span className="text-foreground font-medium">
                                                    {b.name} ({b.orders_count}{' '}
                                                    pesanan)
                                                </span>
                                                {b.gross_revenue !== null && (
                                                    <span className="font-mono font-semibold">
                                                        Rp{' '}
                                                        {formatNumber(
                                                            b.gross_revenue,
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        ),
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Sparkles className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Performa Penawaran Tambahan
                                </h2>
                                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                    Tingkat Pembelian:{' '}
                                    {salesAnalytics.order_bumps.take_rate}%
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                                <div className="border-border bg-muted/25 rounded-xl border p-3.5">
                                    <span className="text-muted-foreground block">
                                        Terjual Bersama
                                    </span>
                                    <span className="text-foreground mt-1 block text-lg font-bold tabular-nums">
                                        {formatNumber(
                                            salesAnalytics.order_bumps
                                                .orders_count,
                                        )}
                                    </span>
                                </div>
                                <div className="border-border bg-muted/25 rounded-xl border p-3.5">
                                    <span className="text-muted-foreground block">
                                        Pesanan Memenuhi Syarat
                                    </span>
                                    <span className="text-foreground mt-1 block text-lg font-bold tabular-nums">
                                        {formatNumber(
                                            salesAnalytics.order_bumps
                                                .eligible_source_orders,
                                        )}
                                    </span>
                                </div>
                                {salesAnalytics.order_bumps.revenue !==
                                    null && (
                                    <div className="border-border bg-muted/25 rounded-xl border p-3.5">
                                        <span className="text-muted-foreground block">
                                            Omzet Tambahan
                                        </span>
                                        <span className="mt-1 block font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                            Rp{' '}
                                            {formatNumber(
                                                salesAnalytics.order_bumps
                                                    .revenue,
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {salesAnalytics.order_bumps.top_bumps.length > 0 ? (
                                <div className="border-border/70 mt-4 space-y-2 border-t pt-4 text-xs">
                                    <p className="text-muted-foreground font-semibold uppercase">
                                        Penawaran Tambahan Terlaris
                                    </p>
                                    {salesAnalytics.order_bumps.top_bumps.map(
                                        (bump: any, i: number) => (
                                            <div
                                                key={`${bump.bump_title}-${i}`}
                                                className="flex items-center justify-between gap-2"
                                            >
                                                <div className="min-w-0">
                                                    <span className="text-foreground block truncate font-medium">
                                                        {bump.bump_title}
                                                    </span>
                                                    {bump.source_title && (
                                                        <span className="text-muted-foreground text-[11px]">
                                                            Pemicu:{' '}
                                                            {bump.source_title}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="shrink-0 font-semibold tabular-nums">
                                                    {bump.units_sold}x
                                                    {bump.revenue !== null
                                                        ? ` · Rp ${formatNumber(bump.revenue)}`
                                                        : ''}
                                                </span>
                                            </div>
                                        ),
                                    )}
                                </div>
                            ) : (
                                <p className="text-muted-foreground mt-4 text-xs">
                                    Belum ada pembelian penawaran tambahan pada
                                    periode ini.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Payment Methods */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border border-b px-6 py-4">
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <CreditCard className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Distribusi Metode Pembayaran
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs whitespace-nowrap">
                                <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Metode</th>
                                        <th className="px-6 py-3 text-right">
                                            Total Pesanan
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Lunas
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Gagal / Kedaluwarsa
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Rasio Sukses
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Total Omzet
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {salesAnalytics.payment_methods.length ===
                                    0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-6 py-8 text-center"
                                            >
                                                Belum ada data transaksi
                                                berbayar pada periode ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        salesAnalytics.payment_methods.map(
                                            (pm: any) => (
                                                <tr key={pm.method}>
                                                    <td className="text-foreground px-6 py-3 font-mono font-semibold uppercase">
                                                        {pm.method}
                                                    </td>
                                                    <td className="px-6 py-3 text-right tabular-nums">
                                                        {formatNumber(
                                                            pm.total_orders,
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-3 text-right font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                                                        {formatNumber(
                                                            pm.paid_orders,
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-3 text-right text-rose-600 tabular-nums dark:text-rose-400">
                                                        {formatNumber(
                                                            pm.failed_orders,
                                                        )}
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 text-right font-semibold tabular-nums">
                                                        {pm.success_rate}%
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 text-right font-mono font-semibold">
                                                        {pm.revenue !== null
                                                            ? `Rp ${formatNumber(pm.revenue)}`
                                                            : '-'}
                                                    </td>
                                                </tr>
                                            ),
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Top Variations */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border border-b px-6 py-4">
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <ShoppingBag className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Varian / Paket Lisensi Terlaris
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs whitespace-nowrap">
                                <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Produk</th>
                                        <th className="px-6 py-3">Varian</th>
                                        <th className="px-6 py-3">Platform</th>
                                        <th className="px-6 py-3 text-right">
                                            Terjual
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Omzet Item
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {salesAnalytics.top_variations.length ===
                                    0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-6 py-8 text-center"
                                            >
                                                Belum ada penjualan varian pada
                                                periode ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        salesAnalytics.top_variations.map(
                                            (v: any) => (
                                                <tr key={v.id}>
                                                    <td className="px-6 py-3">
                                                        <Link
                                                            href={`/products/${v.product_slug}`}
                                                            className="text-foreground font-medium hover:text-[#ED2144]"
                                                        >
                                                            {v.product_title}
                                                        </Link>
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 font-medium">
                                                        {v.variation_name}
                                                    </td>
                                                    <td className="px-6 py-3 uppercase">
                                                        {v.platform_type}
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 text-right font-semibold tabular-nums">
                                                        {formatNumber(
                                                            v.units_sold,
                                                        )}
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 text-right font-mono font-semibold">
                                                        {v.revenue !== null
                                                            ? `Rp ${formatNumber(v.revenue)}`
                                                            : '-'}
                                                    </td>
                                                </tr>
                                            ),
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: REFERRAL & PEMULIHAN */}
            {activeTab === 'referral_recovery' && referralRecoveryAnalytics && (
                <div className="space-y-6">
                    {/* Recovery & Reminder Cards */}
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs font-semibold uppercase">
                                    Pengingat Keranjang Belum Dibayar
                                </span>
                                <BellRing className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-foreground text-2xl font-bold tabular-nums">
                                    {
                                        referralRecoveryAnalytics.abandoned_cart
                                            .recovery_rate
                                    }
                                    %
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    berhasil lunas
                                </span>
                            </div>
                            <div className="text-muted-foreground mt-3 space-y-1 text-xs">
                                <p>
                                    Pengingat terkirim:{' '}
                                    <strong className="text-foreground">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .abandoned_cart.reminders_sent,
                                        )}
                                    </strong>
                                </p>
                                <p>
                                    Berhasil lunas:{' '}
                                    <strong className="text-emerald-600 dark:text-emerald-400">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .abandoned_cart
                                                .recovered_orders,
                                        )}
                                    </strong>
                                    {referralRecoveryAnalytics.abandoned_cart
                                        .recovered_revenue !== null &&
                                        ` (Rp ${formatNumber(referralRecoveryAnalytics.abandoned_cart.recovered_revenue)})`}
                                </p>
                                <p>
                                    Keranjang belum dibayar:{' '}
                                    <strong className="text-foreground">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .abandoned_cart
                                                .active_abandoned_carts,
                                        )}
                                    </strong>
                                </p>
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs font-semibold uppercase">
                                    Pengingat Pembayaran Menunggu
                                </span>
                                <CreditCard className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-foreground text-2xl font-bold tabular-nums">
                                    {
                                        referralRecoveryAnalytics
                                            .payment_reminder.recovery_rate
                                    }
                                    %
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    menjadi lunas
                                </span>
                            </div>
                            <div className="text-muted-foreground mt-3 space-y-1 text-xs">
                                <p>
                                    Total diingatkan:{' '}
                                    <strong className="text-foreground">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .payment_reminder
                                                .reminded_total,
                                        )}
                                    </strong>
                                </p>
                                <p>
                                    Lunas:{' '}
                                    <strong className="text-emerald-600 dark:text-emerald-400">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .payment_reminder
                                                .recovered_paid,
                                        )}
                                    </strong>
                                    {referralRecoveryAnalytics.payment_reminder
                                        .recovered_revenue !== null &&
                                        ` (Rp ${formatNumber(referralRecoveryAnalytics.payment_reminder.recovered_revenue)})`}
                                </p>
                                <p>
                                    Menunggu:{' '}
                                    {
                                        referralRecoveryAnalytics
                                            .payment_reminder.still_pending
                                    }{' '}
                                    · Gagal/Kedaluwarsa:{' '}
                                    {
                                        referralRecoveryAnalytics
                                            .payment_reminder.expired_or_failed
                                    }
                                </p>
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs font-semibold uppercase">
                                    Pengingat Ulasan Pembeli
                                </span>
                                <Activity className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-foreground text-2xl font-bold tabular-nums">
                                    {
                                        referralRecoveryAnalytics
                                            .review_reminder.conversion_rate
                                    }
                                    %
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    konversi ulasan
                                </span>
                            </div>
                            <div className="text-muted-foreground mt-3 space-y-1 text-xs">
                                <p>
                                    Pengingat terkirim:{' '}
                                    <strong className="text-foreground">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .review_reminder.reminded_total,
                                        )}
                                    </strong>
                                </p>
                                <p>
                                    Menghasilkan ulasan:{' '}
                                    <strong className="text-emerald-600 dark:text-emerald-400">
                                        {formatNumber(
                                            referralRecoveryAnalytics
                                                .review_reminder
                                                .converted_orders,
                                        )}
                                    </strong>{' '}
                                    pesanan
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Referral Leaderboard & Status */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
                            <div>
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Share2 className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Peringkat Referral
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Hadiah Terbit:{' '}
                                    {
                                        referralRecoveryAnalytics.referrals
                                            .status_counts.rewarded
                                    }{' '}
                                    · Menunggu:{' '}
                                    {
                                        referralRecoveryAnalytics.referrals
                                            .status_counts.pending
                                    }{' '}
                                    · Dibatalkan:{' '}
                                    {
                                        referralRecoveryAnalytics.referrals
                                            .status_counts.revoked
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs whitespace-nowrap">
                                <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Pengajak</th>
                                        <th className="px-6 py-3">Kode</th>
                                        <th className="px-6 py-3 text-right">
                                            Total Referral
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Hadiah Terbit
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Kupon Terpakai
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Omzet Dihasilkan
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {referralRecoveryAnalytics.referrals
                                        .top_referrers.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-6 py-8 text-center"
                                            >
                                                Belum ada data referral pada
                                                periode ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        referralRecoveryAnalytics.referrals.top_referrers.map(
                                            (r: any) => (
                                                <tr key={r.id}>
                                                    <td className="px-6 py-3">
                                                        <div className="text-foreground font-medium">
                                                            {r.name}
                                                        </div>
                                                        <div className="text-[11px]">
                                                            {r.email}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-3 font-mono font-semibold">
                                                        {r.referral_code}
                                                    </td>
                                                    <td className="px-6 py-3 text-right tabular-nums">
                                                        {r.total_referrals}
                                                    </td>
                                                    <td className="px-6 py-3 text-right font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                                                        {r.rewarded_count}
                                                    </td>
                                                    <td className="px-6 py-3 text-right tabular-nums">
                                                        {r.used_rewards_count}
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 text-right font-mono font-semibold">
                                                        {r.revenue !== null
                                                            ? `Rp ${formatNumber(r.revenue)}`
                                                            : '-'}
                                                    </td>
                                                </tr>
                                            ),
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Referrals */}
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="border-border border-b px-6 py-4">
                            <h3 className="text-foreground text-sm font-semibold">
                                Aktivitas Referral Terbaru
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="text-muted-foreground w-full text-left text-xs whitespace-nowrap">
                                <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Pengajak</th>
                                        <th className="px-6 py-3">
                                            Email Pembeli
                                        </th>
                                        <th className="px-6 py-3">Pesanan</th>
                                        <th className="px-6 py-3">Status</th>
                                        <th className="px-6 py-3 text-right">
                                            Waktu
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {referralRecoveryAnalytics.referrals
                                        .recent_referrals.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-6 py-8 text-center"
                                            >
                                                Belum ada aktivitas referral.
                                            </td>
                                        </tr>
                                    ) : (
                                        referralRecoveryAnalytics.referrals.recent_referrals.map(
                                            (item: any) => (
                                                <tr key={item.id}>
                                                    <td className="text-foreground px-6 py-3 font-medium">
                                                        {item.referrer_name} (
                                                        <span className="font-mono">
                                                            {item.referral_code}
                                                        </span>
                                                        )
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        {item.referred_email}
                                                    </td>
                                                    <td className="px-6 py-3 font-mono">
                                                        {item.order_number ? (
                                                            <Link
                                                                href={`/admin/orders/${item.order_id}`}
                                                                className="text-primary hover:underline"
                                                            >
                                                                #
                                                                {
                                                                    item.order_number
                                                                }
                                                            </Link>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        {formatStatusLabel(
                                                            item.status,
                                                            REFERRAL_STATUS_LABELS,
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-3 text-right">
                                                        {item.created_at
                                                            ? formatDateTime(
                                                                  item.created_at,
                                                              )
                                                            : '-'}
                                                    </td>
                                                </tr>
                                            ),
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 3: PRODUK, WISHLIST & UNDUHAN */}
            {activeTab === 'products_downloads' && productDownloadAnalytics && (
                <div className="space-y-6">
                    {/* Download Trend SVG */}
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Download className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Tren Unduhan Harian / Periode
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Total aktivitas pengunduhan file produk
                                    (Member vs Tanpa Akun).
                                </p>
                            </div>
                            {activeTrendIndex !== null &&
                                productDownloadAnalytics.download_trend[
                                    activeTrendIndex
                                ] && (
                                    <div className="text-foreground rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium dark:border-rose-900/50 dark:bg-rose-950/30">
                                        <strong>
                                            {
                                                productDownloadAnalytics
                                                    .download_trend[
                                                    activeTrendIndex
                                                ].label
                                            }
                                        </strong>
                                        :{' '}
                                        {
                                            productDownloadAnalytics
                                                .download_trend[
                                                activeTrendIndex
                                            ].total
                                        }{' '}
                                        unduhan (Member:{' '}
                                        {
                                            productDownloadAnalytics
                                                .download_trend[
                                                activeTrendIndex
                                            ].member
                                        }
                                        , Tanpa Akun:{' '}
                                        {
                                            productDownloadAnalytics
                                                .download_trend[
                                                activeTrendIndex
                                            ].guest
                                        }
                                        )
                                    </div>
                                )}
                        </div>

                        {(() => {
                            const series =
                                productDownloadAnalytics.download_trend || [];
                            const hasData = series.some(
                                (p: any) => Number(p.total || 0) > 0,
                            );
                            if (series.length === 0 || !hasData) {
                                return (
                                    <p className="text-muted-foreground py-8 text-center text-xs">
                                        Belum ada aktivitas unduhan pada periode
                                        ini.
                                    </p>
                                );
                            }

                            const maxVal = Math.max(
                                ...series.map((p: any) => Number(p.total || 0)),
                                1,
                            );
                            const totalWidth = Math.max(
                                series.length * 28,
                                540,
                            );
                            const slotWidth = totalWidth / series.length;

                            return (
                                <div className="w-full overflow-x-auto">
                                    <svg
                                        viewBox={`0 0 ${totalWidth} 170`}
                                        className="h-44 w-full min-w-[520px]"
                                        role="img"
                                        aria-label="Grafik tren unduhan"
                                    >
                                        {series.map((pt: any, idx: number) => {
                                            const barWidth = Math.max(
                                                Math.min(slotWidth * 0.6, 26),
                                                6,
                                            );
                                            const x =
                                                idx * slotWidth +
                                                (slotWidth - barWidth) / 2;
                                            const height =
                                                pt.total > 0
                                                    ? Math.max(
                                                          (pt.total / maxVal) *
                                                              120,
                                                          4,
                                                      )
                                                    : 2;
                                            const y = 140 - height;
                                            const showLabel =
                                                series.length <= 15 ||
                                                idx %
                                                    Math.ceil(
                                                        series.length / 10,
                                                    ) ===
                                                    0 ||
                                                idx === series.length - 1;

                                            return (
                                                <g
                                                    key={pt.key}
                                                    onMouseEnter={() =>
                                                        setActiveTrendIndex(idx)
                                                    }
                                                    onClick={() =>
                                                        setActiveTrendIndex(
                                                            (prev) =>
                                                                prev === idx
                                                                    ? null
                                                                    : idx,
                                                        )
                                                    }
                                                    className="cursor-pointer"
                                                >
                                                    <rect
                                                        x={x}
                                                        y={y}
                                                        width={barWidth}
                                                        height={height}
                                                        rx={3}
                                                        className={
                                                            activeTrendIndex ===
                                                            idx
                                                                ? 'fill-[#d4193b]'
                                                                : pt.total > 0
                                                                  ? 'fill-[#313A2E] dark:fill-[#a1ae9e]'
                                                                  : 'fill-zinc-200 dark:fill-zinc-800'
                                                        }
                                                    />
                                                    {showLabel && (
                                                        <text
                                                            x={x + barWidth / 2}
                                                            y={160}
                                                            textAnchor="middle"
                                                            className="fill-zinc-400 text-[9px]"
                                                        >
                                                            {pt.label}
                                                        </text>
                                                    )}
                                                </g>
                                            );
                                        })}
                                    </svg>
                                </div>
                            );
                        })()}
                    </div>

                    {/* Device, Browser, License Summary */}
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <h3 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                                <MonitorSmartphone className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Perangkat Pengunduh
                            </h3>
                            <div className="space-y-2 text-xs">
                                {productDownloadAnalytics.device_breakdown.map(
                                    (d: any) => (
                                        <div
                                            key={d.label}
                                            className="flex items-center justify-between"
                                        >
                                            <span className="text-muted-foreground">
                                                {d.label}
                                            </span>
                                            <span className="text-foreground font-semibold tabular-nums">
                                                {formatNumber(d.count)}
                                            </span>
                                        </div>
                                    ),
                                )}
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <h3 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                                <Activity className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Browser Pengunduh
                            </h3>
                            <div className="space-y-2 text-xs">
                                {productDownloadAnalytics.browser_breakdown.map(
                                    (b: any) => (
                                        <div
                                            key={b.label}
                                            className="flex items-center justify-between"
                                        >
                                            <span className="text-muted-foreground">
                                                {b.label}
                                            </span>
                                            <span className="text-foreground font-semibold tabular-nums">
                                                {formatNumber(b.count)}
                                            </span>
                                        </div>
                                    ),
                                )}
                            </div>
                        </div>

                        {productDownloadAnalytics.license_summary && (
                            <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                                <h3 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                                    <Key className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Status Lisensi Produk
                                </h3>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div>
                                        <span className="text-muted-foreground block">
                                            Lisensi Aktif
                                        </span>
                                        <span className="mt-0.5 block text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                            {formatNumber(
                                                productDownloadAnalytics
                                                    .license_summary.active,
                                            )}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground block">
                                            Dicabut
                                        </span>
                                        <span className="mt-0.5 block text-lg font-bold text-rose-600 tabular-nums dark:text-rose-400">
                                            {formatNumber(
                                                productDownloadAnalytics
                                                    .license_summary.revoked,
                                            )}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground block">
                                            Kuota Penuh
                                        </span>
                                        <span className="text-foreground mt-0.5 block text-base font-bold tabular-nums">
                                            {formatNumber(
                                                productDownloadAnalytics
                                                    .license_summary.full_quota,
                                            )}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground block">
                                            Verifikasi 30 Hari
                                        </span>
                                        <span className="text-foreground mt-0.5 block text-base font-bold tabular-nums">
                                            {formatNumber(
                                                productDownloadAnalytics
                                                    .license_summary
                                                    .verified_30d,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Top Downloaded & Top Wishlist */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                            <div className="border-border border-b px-6 py-4">
                                <h3 className="text-foreground text-sm font-semibold">
                                    Produk Paling Sering Diunduh
                                </h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="text-muted-foreground w-full text-left text-xs">
                                    <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                        <tr>
                                            <th className="px-6 py-3">
                                                Produk
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Member
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Tanpa Akun
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Total
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {productDownloadAnalytics
                                            .top_downloaded_products.length ===
                                        0 ? (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className="px-6 py-8 text-center"
                                                >
                                                    Belum ada data unduhan.
                                                </td>
                                            </tr>
                                        ) : (
                                            productDownloadAnalytics.top_downloaded_products.map(
                                                (p: any) => (
                                                    <tr key={p.id}>
                                                        <td className="px-6 py-3">
                                                            <Link
                                                                href={`/products/${p.slug}`}
                                                                className="text-foreground font-medium hover:text-[#ED2144]"
                                                            >
                                                                {p.title}
                                                            </Link>
                                                        </td>
                                                        <td className="px-6 py-3 text-right tabular-nums">
                                                            {formatNumber(
                                                                p.member_downloads,
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-3 text-right tabular-nums">
                                                            {formatNumber(
                                                                p.guest_downloads,
                                                            )}
                                                        </td>
                                                        <td className="text-foreground px-6 py-3 text-right font-bold tabular-nums">
                                                            {formatNumber(
                                                                p.total_downloads,
                                                            )}
                                                        </td>
                                                    </tr>
                                                ),
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                            <div className="border-border flex items-center justify-between border-b px-6 py-4">
                                <h3 className="text-foreground flex items-center gap-1.5 text-sm font-semibold">
                                    <Heart className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Wishlist Terbanyak
                                </h3>
                                <span className="text-muted-foreground text-[11px]">
                                    Pengingat turun harga:{' '}
                                    {formatNumber(
                                        productDownloadAnalytics
                                            .wishlist_summary.notified_count,
                                    )}
                                </span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="text-muted-foreground w-full text-left text-xs">
                                    <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                        <tr>
                                            <th className="px-6 py-3">
                                                Produk
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Wishlist
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Total Pembeli
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {productDownloadAnalytics.top_wishlists
                                            .length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={3}
                                                    className="px-6 py-8 text-center"
                                                >
                                                    Belum ada data wishlist pada
                                                    periode ini.
                                                </td>
                                            </tr>
                                        ) : (
                                            productDownloadAnalytics.top_wishlists.map(
                                                (w: any) => (
                                                    <tr key={w.id}>
                                                        <td className="px-6 py-3">
                                                            <Link
                                                                href={`/products/${w.slug}`}
                                                                className="text-foreground font-medium hover:text-[#ED2144]"
                                                            >
                                                                {w.title}
                                                            </Link>
                                                        </td>
                                                        <td className="text-foreground px-6 py-3 text-right font-bold tabular-nums">
                                                            {formatNumber(
                                                                w.wishlist_count,
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-3 text-right tabular-nums">
                                                            {formatNumber(
                                                                w.paid_orders_count,
                                                            )}
                                                        </td>
                                                    </tr>
                                                ),
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 4: PELACAKAN & GATEWAY */}
            {activeTab === 'tracking_gateway' && trackingWebhookAnalytics && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Persetujuan Pelacakan Pengunjung
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {
                                    trackingWebhookAnalytics.meta_tracking
                                        .opt_in_rate
                                }
                                %
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                {formatNumber(
                                    trackingWebhookAnalytics.meta_tracking
                                        .consented_orders,
                                )}{' '}
                                dari{' '}
                                {formatNumber(
                                    trackingWebhookAnalytics.meta_tracking
                                        .total_orders,
                                )}{' '}
                                pesanan
                            </p>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Rasio Laporan Iklan Meta Terkirim
                            </p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {
                                    trackingWebhookAnalytics.meta_tracking
                                        .capi_success_rate
                                }
                                %
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                {formatNumber(
                                    trackingWebhookAnalytics.meta_tracking
                                        .capi_sent_count,
                                )}{' '}
                                terkirim dari{' '}
                                {formatNumber(
                                    trackingWebhookAnalytics.meta_tracking
                                        .paid_consented_orders,
                                )}{' '}
                                pesanan lunas yang menyetujui pelacakan
                            </p>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Laporan Iklan Meta Belum Terkirim
                            </p>
                            <p
                                className={`mt-1 text-2xl font-bold tabular-nums ${trackingWebhookAnalytics.meta_tracking.capi_pending_count > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}
                            >
                                {formatNumber(
                                    trackingWebhookAnalytics.meta_tracking
                                        .capi_pending_count,
                                )}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                Pesanan lunas yang perlu dikirim ulang
                            </p>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Rasio Laporan Google Analytics Terkirim
                            </p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {trackingWebhookAnalytics.ga4_tracking
                                    ?.success_rate ?? 0}
                                %
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                {formatNumber(
                                    trackingWebhookAnalytics.ga4_tracking
                                        ?.sent_count ?? 0,
                                )}{' '}
                                terkirim ·{' '}
                                {formatNumber(
                                    trackingWebhookAnalytics.ga4_tracking
                                        ?.pending_count ?? 0,
                                )}{' '}
                                menunggu
                            </p>
                        </div>

                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Total Notifikasi Pembayaran Diterima
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {formatNumber(
                                    trackingWebhookAnalytics.webhook_health.summary.reduce(
                                        (acc: number, row: any) =>
                                            acc + Number(row.count || 0),
                                        0,
                                    ),
                                )}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                                Pada periode terpilih
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                        <div className="border-border bg-card text-card-foreground min-w-0 overflow-hidden rounded-2xl border shadow-2xs">
                            <div className="border-border border-b px-6 py-4">
                                <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                    <ShieldCheck className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Pesanan Lunas Menunggu Laporan Iklan Meta
                                </h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="text-muted-foreground w-full text-left text-xs">
                                    <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                        <tr>
                                            <th className="px-6 py-3">
                                                No. Pesanan
                                            </th>
                                            <th className="px-6 py-3">
                                                Pelanggan
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Tanggal Lunas
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {trackingWebhookAnalytics.meta_tracking
                                            .pending_capi_orders.length ===
                                        0 ? (
                                            <tr>
                                                <td
                                                    colSpan={3}
                                                    className="px-6 py-8 text-center"
                                                >
                                                    Semua pesanan lunas sudah
                                                    dilaporkan ke pelacakan
                                                    iklan Meta.
                                                </td>
                                            </tr>
                                        ) : (
                                            trackingWebhookAnalytics.meta_tracking.pending_capi_orders.map(
                                                (o: any) => (
                                                    <tr key={o.id}>
                                                        <td className="px-6 py-3 font-mono font-semibold">
                                                            <Link
                                                                href={`/admin/orders/${o.id}`}
                                                                className="text-primary hover:underline"
                                                            >
                                                                #
                                                                {o.order_number}
                                                            </Link>
                                                        </td>
                                                        <td className="text-foreground px-6 py-3 font-medium">
                                                            {o.customer_name}
                                                        </td>
                                                        <td className="px-6 py-3 text-right">
                                                            {o.paid_at
                                                                ? formatDateTime(
                                                                      o.paid_at,
                                                                  )
                                                                : '-'}
                                                        </td>
                                                    </tr>
                                                ),
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                            <div className="border-border border-b px-6 py-4">
                                <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                    <Activity className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Pesanan Lunas Menunggu Laporan Google
                                    Analytics
                                </h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="text-muted-foreground w-full text-left text-xs">
                                    <thead className="border-border bg-muted/40 border-b text-[11px] font-semibold uppercase">
                                        <tr>
                                            <th className="px-6 py-3">
                                                No. Pesanan
                                            </th>
                                            <th className="px-6 py-3">
                                                Pelanggan
                                            </th>
                                            <th className="px-6 py-3 text-right">
                                                Tanggal Lunas
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {(
                                            trackingWebhookAnalytics
                                                .ga4_tracking?.pending_orders ??
                                            []
                                        ).length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={3}
                                                    className="px-6 py-8 text-center"
                                                >
                                                    Semua pesanan lunas sudah
                                                    dilaporkan ke Google
                                                    Analytics.
                                                </td>
                                            </tr>
                                        ) : (
                                            (
                                                trackingWebhookAnalytics
                                                    .ga4_tracking
                                                    ?.pending_orders ?? []
                                            ).map((o: any) => (
                                                <tr key={o.id}>
                                                    <td className="px-6 py-3 font-mono font-semibold">
                                                        <Link
                                                            href={`/admin/orders/${o.id}`}
                                                            className="text-primary hover:underline"
                                                        >
                                                            #{o.order_number}
                                                        </Link>
                                                    </td>
                                                    <td className="text-foreground px-6 py-3 font-medium">
                                                        {o.customer_name}
                                                    </td>
                                                    <td className="px-6 py-3 text-right">
                                                        {o.paid_at
                                                            ? formatDateTime(
                                                                  o.paid_at,
                                                              )
                                                            : '-'}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                            <div className="border-border border-b px-6 py-4">
                                <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                    <Webhook className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Status Notifikasi Pembayaran Otomatis
                                </h3>
                            </div>
                            <div className="space-y-4 p-6 text-xs">
                                {trackingWebhookAnalytics.webhook_health.summary
                                    .length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {trackingWebhookAnalytics.webhook_health.summary.map(
                                            (row: any, i: number) => (
                                                <span
                                                    key={`${row.provider}-${row.status}-${i}`}
                                                    className="border-border bg-muted/40 rounded-xl border px-3 py-1.5 font-medium"
                                                >
                                                    <strong className="uppercase">
                                                        {row.provider}
                                                    </strong>{' '}
                                                    ·{' '}
                                                    {formatStatusLabel(
                                                        row.status,
                                                        WEBHOOK_STATUS_LABELS,
                                                    )}
                                                    :{' '}
                                                    <strong>{row.count}</strong>
                                                </span>
                                            ),
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground">
                                        Belum ada notifikasi pembayaran tercatat
                                        pada periode ini.
                                    </p>
                                )}

                                {trackingWebhookAnalytics.webhook_health.recent
                                    .length > 0 && (
                                    <div className="divide-border border-border/70 divide-y border-t pt-3">
                                        {trackingWebhookAnalytics.webhook_health.recent.map(
                                            (ev: any) => (
                                                <div
                                                    key={ev.id}
                                                    className="flex items-center justify-between gap-2 py-2"
                                                >
                                                    <div>
                                                        <span className="text-foreground font-semibold">
                                                            <span className="uppercase">
                                                                {ev.provider}
                                                            </span>{' '}
                                                            ·{' '}
                                                            {formatStatusLabel(
                                                                ev.event_type,
                                                                WEBHOOK_EVENT_TYPE_LABELS,
                                                            )}
                                                        </span>
                                                        <span className="text-muted-foreground block text-[11px]">
                                                            {ev.external_id ||
                                                                '-'}
                                                        </span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-foreground font-medium">
                                                            {formatStatusLabel(
                                                                ev.status,
                                                                WEBHOOK_STATUS_LABELS,
                                                            )}
                                                        </span>
                                                        <span className="text-muted-foreground block text-[11px]">
                                                            {ev.created_at
                                                                ? formatDateTime(
                                                                      ev.created_at,
                                                                  )
                                                                : '-'}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'marketing_seo' && marketingSeoAnalytics && (
                <div className="space-y-6">
                    {/* Ringkasan Kanal Pemasaran dari Data Toko */}
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <div className="border-border bg-card rounded-2xl border p-5 shadow-2xs">
                            <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <MousePointerClick className="size-4" />
                                Klik Link Promosi
                            </div>
                            <p className="text-foreground mt-2 text-2xl font-bold">
                                {formatNumber(
                                    marketingSeoAnalytics.summary?.total_clicks,
                                )}
                            </p>
                        </div>
                        <div className="border-border bg-card rounded-2xl border p-5 shadow-2xs">
                            <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <ShoppingBag className="size-4" />
                                Pesanan dari Link
                            </div>
                            <p className="text-foreground mt-2 text-2xl font-bold">
                                {formatNumber(
                                    marketingSeoAnalytics.summary
                                        ?.attributed_paid_orders,
                                )}
                            </p>
                        </div>
                        {marketingSeoAnalytics.can_finance && (
                            <div className="border-border bg-card rounded-2xl border p-5 shadow-2xs">
                                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                    <CreditCard className="size-4" />
                                    Omzet dari Link
                                </div>
                                <p className="text-foreground mt-2 text-2xl font-bold">
                                    Rp{' '}
                                    {formatNumber(
                                        marketingSeoAnalytics.summary
                                            ?.attributed_revenue,
                                    )}
                                </p>
                            </div>
                        )}
                        <div className="border-border bg-card rounded-2xl border p-5 shadow-2xs">
                            <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <Activity className="size-4" />
                                Rasio Beli
                            </div>
                            <p className="text-foreground mt-2 text-2xl font-bold">
                                {marketingSeoAnalytics.summary
                                    ?.conversion_rate ?? 0}
                                %
                            </p>
                        </div>
                    </div>

                    {/* Performa per Platform */}
                    <section className="border-border bg-card rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Performa per Platform
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Sumber data langsung dari transaksi dan klik
                                    Link Promosi Miguna.
                                </p>
                            </div>
                            <Link
                                href="/admin/share-links"
                                className="border-border bg-muted/40 hover:bg-accent text-foreground inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                            >
                                <Link2 className="size-3.5" />
                                Kelola Link Promosi
                            </Link>
                        </div>

                        {marketingSeoAnalytics.platforms?.length === 0 ? (
                            <p className="text-muted-foreground py-6 text-center text-sm">
                                Belum ada data klik atau pesanan pada periode
                                ini.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-muted-foreground border-border border-b text-xs uppercase">
                                        <tr>
                                            <th className="py-2.5 pr-4">
                                                Platform
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Klik
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Pesanan Lunas
                                            </th>
                                            {marketingSeoAnalytics.can_finance && (
                                                <th className="px-4 py-2.5 text-right">
                                                    Omzet
                                                </th>
                                            )}
                                            <th className="py-2.5 pl-4 text-right">
                                                Rasio Beli
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {marketingSeoAnalytics.platforms.map(
                                            (row: any) => (
                                                <tr key={row.platform}>
                                                    <td className="text-foreground py-3 pr-4 font-semibold">
                                                        {row.label}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {formatNumber(
                                                            row.clicks,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-medium">
                                                        {formatNumber(
                                                            row.paid_orders,
                                                        )}
                                                    </td>
                                                    {marketingSeoAnalytics.can_finance && (
                                                        <td className="px-4 py-3 text-right font-semibold">
                                                            Rp{' '}
                                                            {formatNumber(
                                                                row.revenue,
                                                            )}
                                                        </td>
                                                    )}
                                                    <td className="py-3 pl-4 text-right">
                                                        {row.conversion_rate ===
                                                        null
                                                            ? '-'
                                                            : `${row.conversion_rate}%`}
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        {/* Link Promosi Teratas */}
                        <section className="border-border bg-card rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-4 border-b pb-3">
                                <h2 className="text-foreground text-base font-semibold">
                                    Link Promosi Teratas
                                </h2>
                            </div>
                            {marketingSeoAnalytics.top_share_links?.length ===
                            0 ? (
                                <p className="text-muted-foreground py-6 text-center text-sm">
                                    Belum ada Link Promosi dibuat.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {marketingSeoAnalytics.top_share_links.map(
                                        (link: any) => (
                                            <div
                                                key={link.id}
                                                className="border-border/70 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-foreground truncate font-semibold">
                                                        {link.name}
                                                    </p>
                                                    <p className="text-muted-foreground mt-0.5 truncate">
                                                        /go/{link.code} ·{' '}
                                                        {link.platform_label} ·{' '}
                                                        {link.placement_label}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <p className="text-foreground font-semibold">
                                                        {formatNumber(
                                                            link.paid_orders,
                                                        )}{' '}
                                                        lunas
                                                    </p>
                                                    <p className="text-muted-foreground">
                                                        {formatNumber(
                                                            link.clicks,
                                                        )}{' '}
                                                        klik
                                                        {marketingSeoAnalytics.can_finance
                                                            ? ` · Rp ${formatNumber(link.revenue)}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>
                            )}
                        </section>

                        {/* Hasil Tombol Bagikan Produk & Artikel */}
                        <section className="border-border bg-card rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-4 border-b pb-3">
                                <h2 className="text-foreground text-base font-semibold">
                                    Penjualan dari Tombol Bagikan
                                </h2>
                            </div>
                            {marketingSeoAnalytics.visitor_shares?.length ===
                            0 ? (
                                <p className="text-muted-foreground py-6 text-center text-sm">
                                    Belum ada pesanan dari tombol bagikan produk
                                    atau artikel.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {marketingSeoAnalytics.visitor_shares.map(
                                        (row: any, idx: number) => (
                                            <div
                                                key={`${row.platform_label}-${row.campaign}-${idx}`}
                                                className="border-border/70 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-foreground truncate font-semibold">
                                                        {row.platform_label} ·{' '}
                                                        {row.content_type_label}
                                                    </p>
                                                    <p className="text-muted-foreground mt-0.5 truncate">
                                                        {row.campaign}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <p className="text-foreground font-semibold">
                                                        {formatNumber(
                                                            row.paid_orders,
                                                        )}{' '}
                                                        lunas
                                                    </p>
                                                    {marketingSeoAnalytics.can_finance && (
                                                        <p className="text-muted-foreground">
                                                            Rp{' '}
                                                            {formatNumber(
                                                                row.revenue,
                                                            )}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Pencarian Google (Search Console) */}
                    <section className="border-border bg-card rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                            <div>
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Search className="size-4" />
                                    Pencarian Google
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    {marketingSeoAnalytics.google_insights?.gsc
                                        ?.synced_at
                                        ? `Terakhir diperbarui: ${formatDateTime(marketingSeoAnalytics.google_insights.gsc.synced_at)}`
                                        : 'Data berasal dari Google Search Console.'}
                                </p>
                            </div>
                            {marketingSeoAnalytics.google_insights
                                ?.can_manage_settings && (
                                <Link
                                    href="/admin/settings?tab=seo_analytics"
                                    className="text-primary text-xs font-semibold hover:underline"
                                >
                                    Atur Koneksi Google
                                </Link>
                            )}
                        </div>

                        {!marketingSeoAnalytics.google_insights?.connected &&
                        !marketingSeoAnalytics.google_insights?.gsc?.data ? (
                            <div className="text-muted-foreground py-8 text-center text-sm">
                                Akun Google belum dihubungkan. Hubungkan di{' '}
                                <Link
                                    href="/admin/settings?tab=seo_analytics"
                                    className="text-primary font-semibold hover:underline"
                                >
                                    Pengaturan Toko
                                </Link>{' '}
                                agar kata kunci Google tampil di sini.
                            </div>
                        ) : !marketingSeoAnalytics.google_insights?.gsc
                              ?.data ? (
                            <p className="text-muted-foreground py-6 text-center text-sm">
                                Data Pencarian Google belum tersedia. Tunggu
                                proses sinkronisasi berikutnya atau sinkronkan
                                manual di Pengaturan Toko.
                            </p>
                        ) : (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                                    <div className="bg-muted/30 rounded-xl p-4">
                                        <span className="text-muted-foreground text-xs">
                                            Klik dari Google
                                        </span>
                                        <p className="text-foreground mt-1 text-xl font-bold">
                                            {formatNumber(
                                                marketingSeoAnalytics
                                                    .google_insights.gsc.data
                                                    .summary?.clicks,
                                            )}
                                        </p>
                                    </div>
                                    <div className="bg-muted/30 rounded-xl p-4">
                                        <span className="text-muted-foreground text-xs">
                                            Tayangan
                                        </span>
                                        <p className="text-foreground mt-1 text-xl font-bold">
                                            {formatNumber(
                                                marketingSeoAnalytics
                                                    .google_insights.gsc.data
                                                    .summary?.impressions,
                                            )}
                                        </p>
                                    </div>
                                    <div className="bg-muted/30 rounded-xl p-4">
                                        <span className="text-muted-foreground text-xs">
                                            Rasio Klik
                                        </span>
                                        <p className="text-foreground mt-1 text-xl font-bold">
                                            {marketingSeoAnalytics
                                                .google_insights.gsc.data
                                                .summary?.ctr ?? 0}
                                            %
                                        </p>
                                    </div>
                                    <div className="bg-muted/30 rounded-xl p-4">
                                        <span className="text-muted-foreground text-xs">
                                            Rata-rata Posisi
                                        </span>
                                        <p className="text-foreground mt-1 text-xl font-bold">
                                            {marketingSeoAnalytics
                                                .google_insights.gsc.data
                                                .summary?.position ?? 0}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                    <div>
                                        <h3 className="text-foreground mb-3 text-sm font-semibold">
                                            Kata Kunci Teratas
                                        </h3>
                                        {marketingSeoAnalytics.google_insights
                                            .gsc.data.queries?.length === 0 ? (
                                            <p className="text-muted-foreground text-xs">
                                                Belum ada data kata kunci.
                                            </p>
                                        ) : (
                                            <div className="divide-border divide-y text-xs">
                                                {marketingSeoAnalytics.google_insights.gsc.data.queries.map(
                                                    (q: any) => (
                                                        <div
                                                            key={q.query}
                                                            className="flex items-center justify-between gap-3 py-2"
                                                        >
                                                            <span className="text-foreground truncate font-medium">
                                                                {q.query}
                                                            </span>
                                                            <span className="text-muted-foreground shrink-0">
                                                                {formatNumber(
                                                                    q.clicks,
                                                                )}{' '}
                                                                klik · Posisi{' '}
                                                                {q.position}
                                                            </span>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="text-foreground mb-3 text-sm font-semibold">
                                            Halaman Teratas
                                        </h3>
                                        {marketingSeoAnalytics.google_insights
                                            .gsc.data.pages?.length === 0 ? (
                                            <p className="text-muted-foreground text-xs">
                                                Belum ada data halaman.
                                            </p>
                                        ) : (
                                            <div className="divide-border divide-y text-xs">
                                                {marketingSeoAnalytics.google_insights.gsc.data.pages.map(
                                                    (p: any) => (
                                                        <div
                                                            key={p.page}
                                                            className="flex items-center justify-between gap-3 py-2"
                                                        >
                                                            <span className="text-foreground truncate font-medium">
                                                                {String(
                                                                    p.page,
                                                                ).replace(
                                                                    /^https?:\/\/[^/]+/,
                                                                    '',
                                                                ) || '/'}
                                                            </span>
                                                            <span className="text-muted-foreground shrink-0">
                                                                {formatNumber(
                                                                    p.clicks,
                                                                )}{' '}
                                                                klik ·{' '}
                                                                {formatNumber(
                                                                    p.impressions,
                                                                )}{' '}
                                                                tayang
                                                            </span>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Profil Pengunjung (Google Analytics) */}
                    <section className="border-border bg-card rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-3">
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <MonitorSmartphone className="size-4" />
                                Profil Pengunjung
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Ringkasan perangkat dan kota dari pengunjung
                                yang menyetujui cookie analitik.
                            </p>
                        </div>

                        {!marketingSeoAnalytics.google_insights?.ga4?.data ? (
                            <p className="text-muted-foreground py-6 text-center text-sm">
                                Data Profil Pengunjung belum tersedia.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div>
                                    <h3 className="text-foreground mb-3 text-sm font-semibold">
                                        Perangkat
                                    </h3>
                                    <div className="space-y-3">
                                        {(
                                            marketingSeoAnalytics
                                                .google_insights.ga4.data
                                                .devices || []
                                        ).map((device: any) => (
                                            <div key={device.device}>
                                                <div className="mb-1 flex items-center justify-between text-xs">
                                                    <span className="text-foreground font-medium">
                                                        {device.label}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {formatNumber(
                                                            device.active_users,
                                                        )}{' '}
                                                        pengunjung ·{' '}
                                                        {device.share}%
                                                    </span>
                                                </div>
                                                <div className="bg-muted h-2 overflow-hidden rounded-full">
                                                    <div
                                                        className="bg-primary h-full rounded-full"
                                                        style={{
                                                            width: `${Math.min(100, Number(device.share || 0))}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-foreground mb-3 text-sm font-semibold">
                                        Kota Teratas
                                    </h3>
                                    {(
                                        marketingSeoAnalytics.google_insights
                                            .ga4.data.cities || []
                                    ).length === 0 ? (
                                        <p className="text-muted-foreground text-xs">
                                            Belum ada data kota.
                                        </p>
                                    ) : (
                                        <div className="divide-border divide-y text-xs">
                                            {marketingSeoAnalytics.google_insights.ga4.data.cities.map(
                                                (city: any) => (
                                                    <div
                                                        key={city.city}
                                                        className="flex items-center justify-between py-2"
                                                    >
                                                        <span className="text-foreground font-medium">
                                                            {city.city}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            {formatNumber(
                                                                city.active_users,
                                                            )}{' '}
                                                            pengunjung
                                                        </span>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </AdminLayout>
    );
}
