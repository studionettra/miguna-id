import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    BadgeDollarSign,
    ShoppingCart,
    Users,
    ArrowRight,
    TrendingUp,
    Download,
    BarChart3,
    Ticket,
    Package,
    FileDown,
    AlertTriangle,
    Repeat2,
    Filter,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDate } from '@/lib/date';
import admin from '@/routes/admin';

interface Stats {
    revenue: number | null;
    orders: number;
    members: number;
    new_members?: number;
    average_order_value?: number | null;
    total_downloads?: number;
    status_breakdown?: {
        paid: number;
        pending: number;
        failed: number;
        expired?: number;
        cancelled: number;
        refunded?: number;
    } | null;
    repeat_customer_rate?: number;
}

interface FunnelSummary {
    product_views: number;
    add_to_carts: number;
    checkouts: number;
    paid_orders: number;
    view_to_cart_rate: number;
    cart_to_checkout_rate: number;
    checkout_to_paid_rate: number;
    repeat_customer_rate: number;
}

interface ChartPoint {
    key: string;
    label: string;
    revenue: number;
    orders: number;
}

interface TopProduct {
    id: number;
    title: string;
    slug: string;
    units_sold: number;
    total_revenue: number | null;
}

interface TopCoupon {
    coupon_code: string;
    uses_count: number;
    total_discount: number | null;
}

interface Order {
    id: number;
    order_number: string;
    total_amount: number;
    status: string;
    customer_name: string;
    user: { name: string } | null;
    created_at: string;
}

interface Filters {
    range?: string;
    start_date?: string;
    end_date?: string;
}

export default function Dashboard({
    stats,
    funnelSummary = null,
    revenueChart = [],
    topProducts = [],
    topCoupons = [],
    recentOrders,
    operationalAlerts = null,
    filters = {},
}: {
    stats: Stats;
    funnelSummary?: FunnelSummary | null;
    revenueChart?: ChartPoint[];
    topProducts?: TopProduct[];
    topCoupons?: TopCoupon[];
    recentOrders: Order[];
    operationalAlerts?: {
        unresolved_alerts: number;
        failed_jobs: number;
        suspicious_items: number;
    } | null;
    filters?: Filters;
}) {
    const { can } = usePermissions();
    const canFinance = can('manage-finance');
    const canOrders = can('manage-orders');
    const canOperations = can('manage-operations');

    const [startDate, setStartDate] = useState(filters.start_date || '');
    const [endDate, setEndDate] = useState(filters.end_date || '');
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    useEffect(() => {
        setStartDate(filters.start_date || '');
        setEndDate(filters.end_date || '');
    }, [filters.start_date, filters.end_date]);

    const activeRange = filters.range || '30d';

    const breadcrumbs = [
        {
            title: 'Dasbor Admin',
            href: admin.dashboard(),
        },
    ];

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            maximumFractionDigits: 0,
        }).format(Number(val || 0));

    const selectPresetRange = (range: string) => {
        setStartDate('');
        setEndDate('');
        router.get(
            '/admin/dashboard',
            { range },
            { preserveState: true, replace: true },
        );
    };

    const applyCustomDate = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/dashboard',
            { start_date: startDate, end_date: endDate },
            { preserveState: true, replace: true },
        );
    };

    const maxChartRevenue = Math.max(
        ...revenueChart.map((d) => Number(d.revenue || 0)),
        1,
    );

    const exportParams = new URLSearchParams();
    if (filters.start_date) exportParams.set('start_date', filters.start_date);
    if (filters.end_date) exportParams.set('end_date', filters.end_date);
    exportParams.set('date_basis', 'paid_at');
    const exportUrl = `/admin/orders/export?${exportParams.toString()}`;

    const presets = [
        { key: '7d', label: '7 Hari' },
        { key: '30d', label: '30 Hari' },
        { key: '90d', label: '90 Hari' },
        { key: 'all', label: 'Semua' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Dasbor Admin" />

            <PageHeader
                title="Ringkasan & Analitik"
                description="Pantau performa toko, aktivitas produk, dan ringkasan transaksi sesuai kewenangan Anda."
                badge="Terkini"
            >
                {canFinance && (
                    <Button
                        variant="outline"
                        asChild
                        className="rounded-xl text-xs font-semibold"
                    >
                        <a href={exportUrl}>
                            <FileDown className="size-4" />
                            Ekspor CSV Transaksi
                        </a>
                    </Button>
                )}
            </PageHeader>

            {canOperations &&
                operationalAlerts &&
                (operationalAlerts.unresolved_alerts > 0 ||
                    operationalAlerts.failed_jobs > 0 ||
                    operationalAlerts.suspicious_items > 0) && (
                    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-sm text-amber-950 sm:flex-row sm:items-center dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-100">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                            <div>
                                <p className="font-semibold">
                                    Perlu Tinjauan Operasional
                                </p>
                                <p className="text-xs text-amber-800 dark:text-amber-200/90">
                                    {operationalAlerts.unresolved_alerts}{' '}
                                    peringatan aktif •{' '}
                                    {operationalAlerts.failed_jobs} failed job •{' '}
                                    {operationalAlerts.suspicious_items} item
                                    ditandai anomali IP.
                                </p>
                            </div>
                        </div>
                        <Link
                            href={admin.operations.index()}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#313A2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                        >
                            Buka Log &amp; Peringatan
                            <ArrowRight className="size-3.5" />
                        </Link>
                    </div>
                )}

            {/* Period Filter Bar */}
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

            {/* Metrik Bento Cards */}
            <div
                className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${canFinance ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}
            >
                {canFinance && stats.revenue !== null && (
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                Pendapatan
                            </span>
                            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                                <BadgeDollarSign className="size-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-1.5">
                            <span className="text-base font-semibold text-zinc-400">
                                Rp
                            </span>
                            <span className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                                {formatRupiah(stats.revenue)}
                            </span>
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                            <TrendingUp className="size-3.5" />
                            <span>
                                AOV: Rp{' '}
                                {formatRupiah(stats.average_order_value || 0)}
                            </span>
                        </div>
                    </div>
                )}

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                            Pesanan Lunas
                        </span>
                        <div className="rounded-xl bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
                            <ShoppingCart className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                            {stats.orders}
                        </span>
                        <span className="text-muted-foreground text-xs font-medium">
                            transaksi
                        </span>
                    </div>
                    {stats.status_breakdown && (
                        <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                            <span>
                                Menunggu: {stats.status_breakdown.pending ?? 0}
                            </span>
                            <span>•</span>
                            <span>
                                Gagal: {stats.status_breakdown.failed ?? 0}
                            </span>
                            <span>•</span>
                            <span>
                                Kedaluwarsa:{' '}
                                {stats.status_breakdown.expired ?? 0}
                            </span>
                            {(stats.status_breakdown.cancelled ?? 0) > 0 && (
                                <>
                                    <span>•</span>
                                    <span>
                                        Dibatalkan:{' '}
                                        {stats.status_breakdown.cancelled}
                                    </span>
                                </>
                            )}
                            {(stats.status_breakdown.refunded ?? 0) > 0 && (
                                <>
                                    <span>•</span>
                                    <span>
                                        Dikembalikan:{' '}
                                        {stats.status_breakdown.refunded}
                                    </span>
                                </>
                            )}
                        </div>
                    )}
                </div>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                            Total Member
                        </span>
                        <div className="rounded-xl bg-purple-500/10 p-2 text-purple-600 dark:text-purple-400">
                            <Users className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                            {stats.members}
                        </span>
                        <span className="text-muted-foreground text-xs font-medium">
                            pengguna
                        </span>
                    </div>
                    <div className="text-muted-foreground mt-2 text-xs">
                        +{stats.new_members ?? 0} baru pada periode ini
                    </div>
                </div>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                            Total Unduhan
                        </span>
                        <div className="rounded-xl bg-rose-500/10 p-2 text-[#ED2144] dark:text-[#F85A89]">
                            <Download className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                            {stats.total_downloads ?? 0}
                        </span>
                        <span className="text-muted-foreground text-xs font-medium">
                            unduhan berkas
                        </span>
                    </div>
                    <div className="text-muted-foreground mt-2 text-xs">
                        Unduhan tamu &amp; member terverifikasi
                    </div>
                </div>
            </div>

            {/* Funnel Analytics & Repeat Customer Rate */}
            {funnelSummary && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:col-span-8">
                        <div className="border-border/70 mb-5 flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Filter className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Corong Konversi (Funnel)
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Ringkasan perjalanan pengunjung dari halaman
                                    produk hingga transaksi lunas pada periode
                                    terpilih.
                                </p>
                            </div>
                        </div>

                        {(() => {
                            const maxStep = Math.max(
                                1,
                                funnelSummary.product_views,
                                funnelSummary.add_to_carts,
                                funnelSummary.checkouts,
                                funnelSummary.paid_orders,
                            );

                            const steps = [
                                {
                                    label: 'Lihat Produk',
                                    value: funnelSummary.product_views,
                                    rateLabel: 'Basis periode',
                                    barClass:
                                        'bg-[#313A2E] dark:bg-[#a1ae9e]',
                                },
                                {
                                    label: 'Masuk Keranjang',
                                    value: funnelSummary.add_to_carts,
                                    rateLabel: `${funnelSummary.view_to_cart_rate}% dari Lihat Produk`,
                                    barClass:
                                        'bg-[#313A2E]/85 dark:bg-[#c6d1c3]',
                                },
                                {
                                    label: 'Mulai Checkout',
                                    value: funnelSummary.checkouts,
                                    rateLabel: `${funnelSummary.cart_to_checkout_rate}% dari Keranjang`,
                                    barClass:
                                        'bg-[#F85A89] dark:bg-[#F85A89]',
                                },
                                {
                                    label: 'Pesanan Lunas',
                                    value: funnelSummary.paid_orders,
                                    rateLabel: `${funnelSummary.checkout_to_paid_rate}% dari Checkout`,
                                    barClass:
                                        'bg-[#ED2144] dark:bg-[#ED2144]',
                                },
                            ];

                            return (
                                <div className="space-y-3.5">
                                    {steps.map((step) => {
                                        const pct = Math.min(
                                            100,
                                            Math.round(
                                                (step.value / maxStep) * 100,
                                            ),
                                        );

                                        return (
                                            <div
                                                key={step.label}
                                                className="space-y-1.5"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                    <span className="text-foreground font-semibold">
                                                        {step.label}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-muted-foreground text-[11px]">
                                                            {step.rateLabel}
                                                        </span>
                                                        <span className="text-foreground font-bold tabular-nums">
                                                            {formatRupiah(
                                                                step.value,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                                                    <div
                                                        className={`h-full rounded-full transition-all ${step.barClass}`}
                                                        style={{
                                                            width: `${step.value > 0 ? Math.max(4, pct) : 0}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })()}
                    </div>

                    <div className="border-border bg-card text-card-foreground flex flex-col justify-between rounded-2xl border p-6 shadow-2xs lg:col-span-4">
                        <div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                    Retensi Pembeli
                                </span>
                                <div className="rounded-xl bg-rose-500/10 p-2 text-[#ED2144] dark:text-[#F85A89]">
                                    <Repeat2 className="size-5" />
                                </div>
                            </div>
                            <div className="mt-4 flex items-baseline gap-1.5">
                                <span className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                                    {stats.repeat_customer_rate ??
                                        funnelSummary.repeat_customer_rate}
                                    %
                                </span>
                            </div>
                            <p className="text-foreground mt-2 text-sm font-semibold">
                                Rasio Pembeli Berulang
                            </p>
                            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                                Persentase pembeli lunas yang menyelesaikan 2
                                transaksi atau lebih berdasarkan alamat email.
                            </p>
                        </div>

                        <div className="border-border/70 mt-5 border-t pt-4">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">
                                    Konversi Checkout → Lunas
                                </span>
                                <span className="text-foreground font-bold tabular-nums">
                                    {funnelSummary.checkout_to_paid_rate}%
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Lightweight SVG Revenue Trend Chart */}
            {canFinance && (
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <BarChart3 className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Tren Pendapatan
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                Arahkan kursor ke batang grafik untuk melihat
                                detail pendapatan &amp; transaksi per periode.
                            </p>
                        </div>
                        {hoveredIndex !== null &&
                            revenueChart[hoveredIndex] && (
                                <div className="text-foreground rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium dark:border-rose-900/50 dark:bg-rose-950/30">
                                    <strong>
                                        {revenueChart[hoveredIndex].label}
                                    </strong>
                                    : Rp{' '}
                                    {formatRupiah(
                                        revenueChart[hoveredIndex].revenue,
                                    )}{' '}
                                    ({revenueChart[hoveredIndex].orders}{' '}
                                    pesanan)
                                </div>
                            )}
                    </div>

                    {revenueChart.length > 0 ? (
                        <div className="w-full overflow-x-auto">
                            <svg
                                viewBox={`0 0 ${Math.max(revenueChart.length * 28, 560)} 180`}
                                className="h-48 w-full min-w-[520px]"
                                role="img"
                                aria-label="Grafik tren pendapatan"
                            >
                                {/* Horizontal grid lines */}
                                {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                                    const y = 145 - step * 125;
                                    return (
                                        <line
                                            key={step}
                                            x1="0"
                                            y1={y}
                                            x2={Math.max(
                                                revenueChart.length * 28,
                                                560,
                                            )}
                                            y2={y}
                                            stroke="currentColor"
                                            className="text-zinc-200 dark:text-zinc-800"
                                            strokeDasharray="3 3"
                                            strokeWidth="1"
                                        />
                                    );
                                })}

                                {revenueChart.map((point, idx) => {
                                    const totalWidth = Math.max(
                                        revenueChart.length * 28,
                                        560,
                                    );
                                    const slotWidth =
                                        totalWidth / revenueChart.length;
                                    const barWidth = Math.max(
                                        Math.min(slotWidth * 0.62, 28),
                                        6,
                                    );
                                    const x =
                                        idx * slotWidth +
                                        (slotWidth - barWidth) / 2;
                                    const height =
                                        point.revenue > 0
                                            ? Math.max(
                                                  (point.revenue /
                                                      maxChartRevenue) *
                                                      125,
                                                  4,
                                              )
                                            : 2;
                                    const y = 145 - height;
                                    const showLabel =
                                        revenueChart.length <= 15 ||
                                        idx %
                                            Math.ceil(
                                                revenueChart.length / 10,
                                            ) ===
                                            0 ||
                                        idx === revenueChart.length - 1;

                                    return (
                                        <g
                                            key={point.key}
                                            onMouseEnter={() =>
                                                setHoveredIndex(idx)
                                            }
                                            onMouseLeave={() =>
                                                setHoveredIndex(null)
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
                                                    hoveredIndex === idx
                                                        ? 'fill-[#d4193b]'
                                                        : point.revenue > 0
                                                          ? 'fill-[#ED2144]'
                                                          : 'fill-zinc-200 dark:fill-zinc-800'
                                                }
                                            />
                                            {showLabel && (
                                                <text
                                                    x={x + barWidth / 2}
                                                    y={166}
                                                    textAnchor="middle"
                                                    className="fill-zinc-400 text-[9px]"
                                                >
                                                    {point.label}
                                                </text>
                                            )}
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>
                    ) : (
                        <p className="text-muted-foreground py-8 text-center text-xs">
                            Belum ada data pendapatan pada periode ini.
                        </p>
                    )}
                </div>
            )}

            {/* Top Products & Top Coupons */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                            <Package className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            Produk Terlaris
                        </h2>
                    </div>
                    {topProducts.length === 0 ? (
                        <p className="text-muted-foreground py-6 text-center text-xs">
                            Belum ada penjualan produk pada periode ini.
                        </p>
                    ) : (
                        <div className="divide-border divide-y">
                            {topProducts.map((prod) => (
                                <div
                                    key={prod.id}
                                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="min-w-0">
                                        <Link
                                            href={`/products/${prod.slug}`}
                                            className="text-foreground line-clamp-1 text-sm font-medium hover:text-[#ED2144]"
                                        >
                                            {prod.title}
                                        </Link>
                                        <span className="text-muted-foreground text-xs">
                                            {prod.units_sold} lisensi terjual
                                        </span>
                                    </div>
                                    {canFinance &&
                                        prod.total_revenue !== null && (
                                            <span className="text-foreground shrink-0 font-mono text-xs font-semibold">
                                                Rp{' '}
                                                {formatRupiah(
                                                    prod.total_revenue,
                                                )}
                                            </span>
                                        )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                            <Ticket className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                            Kupon Terpopuler
                        </h2>
                    </div>
                    {topCoupons.length === 0 ? (
                        <p className="text-muted-foreground py-6 text-center text-xs">
                            Belum ada penggunaan kupon pada periode ini.
                        </p>
                    ) : (
                        <div className="divide-border divide-y">
                            {topCoupons.map((cp) => (
                                <div
                                    key={cp.coupon_code}
                                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <span className="text-foreground font-mono text-sm font-semibold">
                                            {cp.coupon_code}
                                        </span>
                                        <span className="text-muted-foreground block text-xs">
                                            Dipakai {cp.uses_count} kali
                                        </span>
                                    </div>
                                    {canFinance &&
                                        cp.total_discount !== null && (
                                            <span className="shrink-0 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                                                - Rp{' '}
                                                {formatRupiah(
                                                    cp.total_discount,
                                                )}
                                            </span>
                                        )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Pesanan Terbaru Container */}
            {canOrders && (
                <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                    <div className="border-border flex items-center justify-between border-b px-6 py-4">
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                Pesanan Terbaru
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                Daftar transaksi terbaru yang masuk ke toko.
                            </p>
                        </div>
                        <Link
                            href={admin.orders.index()}
                            className="text-primary hover:text-primary/80 inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                        >
                            <span>Lihat Semua</span>
                            <ArrowRight className="size-3.5" />
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                            <thead className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold tracking-wider uppercase">
                                <tr>
                                    <th className="px-6 py-3.5">
                                        Nomor Pesanan
                                    </th>
                                    <th className="px-6 py-3.5">Pembeli</th>
                                    <th className="px-6 py-3.5">Total</th>
                                    <th className="px-6 py-3.5">Status</th>
                                    <th className="px-6 py-3.5 text-right">
                                        Tanggal
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {recentOrders.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-6 py-12 text-center"
                                        >
                                            <div className="flex flex-col items-center justify-center">
                                                <ShoppingCart className="mb-3 size-10 text-zinc-300 dark:text-zinc-700" />
                                                <p className="text-foreground text-sm font-medium">
                                                    Belum ada pesanan terbaru
                                                </p>
                                                <p className="text-muted-foreground mt-1 text-xs">
                                                    Transaksi pelanggan akan
                                                    otomatis tercatat di sini.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    recentOrders.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="hover:bg-accent transition-colors"
                                        >
                                            <td className="px-6 py-3.5">
                                                <Link
                                                    href={`/admin/orders/${order.id}`}
                                                    className="hover:text-primary text-foreground font-mono text-xs font-semibold transition-colors"
                                                >
                                                    {order.order_number}
                                                </Link>
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="bg-primary/10 text-primary flex size-7 items-center justify-center rounded-full text-xs font-bold uppercase">
                                                        {(
                                                            order.user?.name ||
                                                            order.customer_name ||
                                                            '?'
                                                        ).charAt(0)}
                                                    </div>
                                                    <span className="text-foreground font-medium">
                                                        {order.user?.name ||
                                                            order.customer_name ||
                                                            'Tamu'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="text-foreground px-6 py-3.5 font-semibold">
                                                Rp{' '}
                                                {formatRupiah(
                                                    order.total_amount,
                                                )}
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <OrderStatusBadge
                                                    status={order.status}
                                                />
                                            </td>
                                            <td className="text-muted-foreground px-6 py-3.5 text-right text-xs">
                                                {formatDate(order.created_at)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
