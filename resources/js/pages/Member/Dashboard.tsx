import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    Clock,
    Copy,
    Download,
    ExternalLink,
    FolderGit2,
    Gift,
    Image as ImageIcon,
    Package,
    Share2,
    ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import {
    OrderStatusBadge,
    getOrderStatusLabel,
} from '@/components/order-status-badge';
import { PageHeader } from '@/components/page-header';
import { formatDate } from '@/lib/date';
import member from '@/routes/member';

type ProductVariation = {
    id: number;
    name: string;
    delivery_type: string;
    file_url: string | null;
    file_path: string | null;
};

type OrderItem = {
    id: number;
    price: number;
    product?: {
        id: number;
        title: string;
        slug: string;
        cover_image: string | null;
    } | null;
    product_variation?: ProductVariation | null;
    productVariation?: ProductVariation | null;
};

type Order = {
    id: number;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    items: OrderItem[];
};

type Entitlement = {
    id: number;
    product?: {
        id: number;
        title: string;
        slug: string;
        cover_image: string | null;
    } | null;
    product_variation?: ProductVariation | null;
    productVariation?: ProductVariation | null;
};

type Stats = {
    total_orders: number;
    total_products: number;
    latest_order: Order | null;
};

type RewardCoupon = {
    id: number;
    code: string;
    discount_amount: number;
    min_purchase: number | null;
    valid_until: string | null;
};

type RecentReferral = {
    id: number;
    masked_email: string;
    status: string;
    reward_coupon_code: string | null;
    created_at: string | null;
    rewarded_at: string | null;
};

type ReferralSummary = {
    enabled: boolean;
    code: string;
    share_url: string;
    friend_discount_percentage: number;
    referrer_discount_percentage: number;
    min_purchase: number;
    rewarded_count: number;
    pending_count: number;
    reward_coupons: RewardCoupon[];
    recent_referrals?: RecentReferral[];
};

export default function Dashboard({
    recentOrders,
    recentEntitlements,
    stats,
    referralSummary,
}: {
    recentOrders: Order[];
    recentEntitlements: Entitlement[];
    stats: Stats;
    referralSummary?: ReferralSummary;
}) {
    const [copiedText, setCopiedText] = useState<string | null>(null);

    const copyToClipboard = (value: string, key: string) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(value);
            setCopiedText(key);
            window.setTimeout(() => setCopiedText(null), 2000);
        }
    };
    return (
        <>
            <Head title="Dashboard Member" />

            <PageHeader
                title="Dashboard Member"
                description="Akses produk digital, cek riwayat pesanan, dan unduh file terbaru Anda di sini."
                badge="Ringkasan"
            >
                <Link
                    href="/products"
                    className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xs transition-colors"
                >
                    <span>Jelajahi Katalog</span>
                    <ArrowRight className="size-3.5" />
                </Link>
            </PageHeader>

            {/* Bento Metrics */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="border-border bg-card text-card-foreground flex flex-col justify-between rounded-2xl border p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                            Total Pesanan
                        </span>
                        <div className="rounded-xl bg-[#ED2144]/10 p-2 text-[#ED2144] dark:text-[#F85A89]">
                            <ShoppingBag className="size-5" />
                        </div>
                    </div>
                    <p className="text-foreground mt-4 text-3xl font-bold tracking-tight">
                        {stats.total_orders}
                    </p>
                </div>

                <div className="border-border bg-card text-card-foreground flex flex-col justify-between rounded-2xl border p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                            Produk Aktif
                        </span>
                        <div className="rounded-xl bg-rose-50 p-2 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <Package className="size-5" />
                        </div>
                    </div>
                    <p className="text-foreground mt-4 text-3xl font-bold tracking-tight">
                        {stats.total_products}
                    </p>
                </div>

                <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#ED2144] p-5 text-white shadow-sm sm:col-span-2 lg:col-span-1">
                    <div className="pointer-events-none absolute top-0 right-0 translate-x-4 -translate-y-4 p-3 opacity-10 transition-transform duration-500 group-hover:scale-110">
                        <Clock className="size-28 stroke-1" />
                    </div>
                    <div className="relative z-10 flex items-center justify-between">
                        <span className="text-xs font-semibold tracking-wider text-white/85 uppercase">
                            Status Terakhir
                        </span>
                    </div>
                    <div className="relative z-10 mt-4">
                        {stats.latest_order ? (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                    href={`/member/orders/${stats.latest_order.id}`}
                                    className="font-mono text-base font-bold tracking-tight text-white hover:underline"
                                >
                                    {stats.latest_order.order_number}
                                </Link>
                                <span className="inline-flex items-center rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
                                    {getOrderStatusLabel(
                                        stats.latest_order.status,
                                    )}
                                </span>
                            </div>
                        ) : (
                            <p className="text-lg font-semibold text-white/95">
                                Belum ada pesanan
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Referral Program Card */}
            {referralSummary?.enabled && (
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                <Gift className="size-3.5" />
                                Program Referral
                            </div>
                            <h2 className="text-foreground text-base font-semibold">
                                Ajak Teman, Sama-Sama Dapat Diskon
                            </h2>
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Bagikan link referral Anda. Teman mendapat
                                diskon{' '}
                                <strong className="text-foreground">
                                    {referralSummary.friend_discount_percentage}
                                    %
                                </strong>{' '}
                                pada pembelian pertamanya (min. belanja Rp
                                {new Intl.NumberFormat('id-ID').format(
                                    referralSummary.min_purchase,
                                )}
                                ), dan Anda otomatis menerima kupon diskon{' '}
                                <strong className="text-foreground">
                                    {
                                        referralSummary.referrer_discount_percentage
                                    }
                                    %
                                </strong>{' '}
                                setelah transaksinya lunas.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="border-border bg-muted/40 flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-xs font-semibold">
                                <span>{referralSummary.code}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    copyToClipboard(
                                        referralSummary.share_url,
                                        'link',
                                    )
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#313A2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                            >
                                {copiedText === 'link' ? (
                                    <>
                                        <Check className="size-3.5" />
                                        Tersalin
                                    </>
                                ) : (
                                    <>
                                        <Copy className="size-3.5" />
                                        Salin Link
                                    </>
                                )}
                            </button>
                            <a
                                href={`https://wa.me/?text=${encodeURIComponent(
                                    `Yuk coba produk digital di Miguna. Daftar lewat link referral saya untuk dapat diskon ${referralSummary.friend_discount_percentage}% di pembelian pertama: ${referralSummary.share_url}`,
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                            >
                                <Share2 className="size-3.5" />
                                Bagikan WA
                            </a>
                        </div>
                    </div>

                    <div className="border-border/70 mt-4 flex flex-wrap items-center gap-4 border-t pt-4 text-xs">
                        <span className="text-muted-foreground">
                            Teman berhasil belanja:{' '}
                            <strong className="text-foreground">
                                {referralSummary.rewarded_count}
                            </strong>
                        </span>
                        {referralSummary.pending_count > 0 && (
                            <span className="text-muted-foreground">
                                Menunggu pembayaran:{' '}
                                <strong className="text-foreground">
                                    {referralSummary.pending_count}
                                </strong>
                            </span>
                        )}
                    </div>

                    {referralSummary.reward_coupons.length > 0 && (
                        <div className="mt-4 space-y-2">
                            <p className="text-foreground text-xs font-semibold">
                                Kupon Hadiah Referral
                            </p>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {referralSummary.reward_coupons.map((c) => (
                                    <div
                                        key={c.id}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200/70 bg-rose-50/60 px-3.5 py-2.5 text-xs dark:border-rose-900/40 dark:bg-rose-950/20"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-mono font-bold break-all text-[#ED2144] dark:text-[#F85A89]">
                                                {c.code}
                                            </p>
                                            <p className="text-muted-foreground text-[11px]">
                                                Diskon {c.discount_amount}%
                                                {c.valid_until
                                                    ? ` · Berlaku s.d. ${formatDate(c.valid_until)}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    copyToClipboard(
                                                        c.code,
                                                        `coupon-${c.id}`,
                                                    )
                                                }
                                                className="min-h-8 cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#313A2E] transition-colors hover:bg-rose-50 dark:border-rose-900/50 dark:bg-[#141c13] dark:text-[#f4f7f3] dark:hover:bg-[#1e281d]"
                                            >
                                                {copiedText === `coupon-${c.id}`
                                                    ? 'Tersalin'
                                                    : 'Salin'}
                                            </button>
                                            <Link
                                                href={`/cart?coupon=${encodeURIComponent(c.code)}`}
                                                className="inline-flex min-h-8 items-center rounded-lg bg-[#ED2144] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#d4193b]"
                                            >
                                                Pakai
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {referralSummary.recent_referrals &&
                        referralSummary.recent_referrals.length > 0 && (
                            <div className="border-border/70 mt-4 space-y-2 border-t pt-4">
                                <p className="text-foreground text-xs font-semibold">
                                    Riwayat Referral Terbaru
                                </p>
                                <div className="divide-border border-border divide-y rounded-xl border text-xs">
                                    {referralSummary.recent_referrals.map(
                                        (ref) => {
                                            const statusMeta =
                                                ref.status === 'rewarded'
                                                    ? {
                                                          label: 'Berhasil',
                                                          cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
                                                      }
                                                    : ref.status === 'pending'
                                                      ? {
                                                            label: 'Menunggu',
                                                            cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
                                                        }
                                                      : {
                                                            label: 'Dibatalkan',
                                                            cls: 'bg-muted text-muted-foreground',
                                                        };
                                            return (
                                                <div
                                                    key={ref.id}
                                                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-foreground font-mono font-medium break-all">
                                                            {ref.masked_email}
                                                        </p>
                                                        {ref.created_at && (
                                                            <p className="text-muted-foreground text-[11px]">
                                                                {formatDate(
                                                                    ref.created_at,
                                                                )}
                                                                {ref.reward_coupon_code
                                                                    ? ` · Kupon ${ref.reward_coupon_code}`
                                                                    : ''}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.cls}`}
                                                    >
                                                        {statusMeta.label}
                                                    </span>
                                                </div>
                                            );
                                        },
                                    )}
                                </div>
                            </div>
                        )}
                </section>
            )}

            {/* Products / Entitlements Section */}
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                    <h2 className="text-foreground text-base font-semibold">
                        Produk Anda
                    </h2>
                    {recentEntitlements.length > 0 && (
                        <Link
                            href={member.products.index()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                        >
                            <span>Lihat Semua</span>
                            <ArrowRight className="size-3.5" />
                        </Link>
                    )}
                </div>

                {recentEntitlements.length > 0 ? (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {recentEntitlements.map((entitlement) => {
                            const variation =
                                entitlement.product_variation ??
                                entitlement.productVariation;

                            return (
                                <div
                                    key={entitlement.id}
                                    className="border-border group bg-card text-card-foreground flex flex-col overflow-hidden rounded-2xl border shadow-2xs transition-shadow hover:shadow-md"
                                >
                                    <Link
                                        href={`/member/products/${entitlement.id}`}
                                        className="bg-muted relative aspect-[16/9] w-full overflow-hidden"
                                    >
                                        {entitlement.product?.cover_image ? (
                                            <img
                                                src={`/storage/${entitlement.product.cover_image}`}
                                                alt={entitlement.product.title}
                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <ImageIcon className="size-7 text-zinc-400" />
                                            </div>
                                        )}
                                    </Link>

                                    <div className="flex flex-1 flex-col p-5">
                                        <Link
                                            href={`/member/products/${entitlement.id}`}
                                            className="text-foreground line-clamp-1 text-base font-semibold transition-colors hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                                        >
                                            {entitlement.product?.title ??
                                                'Produk Digital'}
                                        </Link>
                                        <p className="text-muted-foreground mt-1 mb-5 text-xs">
                                            {variation?.name ??
                                                'Lisensi Standar'}
                                        </p>

                                        <div className="mt-auto">
                                            <a
                                                href={`/member/products/${entitlement.id}/download`}
                                                target={
                                                    variation?.delivery_type ===
                                                    'url'
                                                        ? '_blank'
                                                        : undefined
                                                }
                                                rel="noopener noreferrer"
                                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ED2144] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                                            >
                                                {variation?.delivery_type ===
                                                'url' ? (
                                                    <>
                                                        <ExternalLink className="size-4" />
                                                        <span>Buka Akses</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Download className="size-4" />
                                                        <span>Unduh File</span>
                                                    </>
                                                )}
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="border-border bg-card text-card-foreground flex flex-col items-center justify-center rounded-2xl border px-6 py-10 text-center shadow-2xs">
                        <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                            <FolderGit2 className="size-6" />
                        </div>
                        <p className="text-foreground text-sm font-semibold">
                            Belum ada produk yang Anda miliki
                        </p>
                        <p className="text-muted-foreground mt-1 max-w-md text-xs">
                            Produk digital yang telah Anda beli akan otomatis
                            muncul di sini untuk diunduh kapan saja.
                        </p>
                    </div>
                )}
            </section>

            {/* Recent Orders Section */}
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                    <h2 className="text-foreground text-base font-semibold">
                        Transaksi Terbaru
                    </h2>
                    {recentOrders.length > 0 && (
                        <Link
                            href={member.orders.index()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                        >
                            <span>Lihat Semua</span>
                            <ArrowRight className="size-3.5" />
                        </Link>
                    )}
                </div>

                {recentOrders.length > 0 ? (
                    <div className="space-y-4">
                        {recentOrders.map((order) => (
                            <div
                                key={order.id}
                                className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs"
                            >
                                <div className="border-border bg-muted/40 flex flex-wrap items-center justify-between gap-4 border-b px-5 py-3.5">
                                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                                        <div>
                                            <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                                No. Pesanan
                                            </span>
                                            <Link
                                                href={`/member/orders/${order.id}`}
                                                className="text-foreground font-mono text-xs font-semibold hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                                            >
                                                {order.order_number}
                                            </Link>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                                Tanggal
                                            </span>
                                            <p className="text-foreground/90 text-xs font-medium">
                                                {formatDate(order.created_at)}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                                Total
                                            </span>
                                            <p className="text-foreground text-xs font-semibold">
                                                Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(order.total_amount)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <OrderStatusBadge
                                            status={order.status}
                                        />
                                        <Link
                                            href={`/member/orders/${order.id}`}
                                            className="border-border bg-card text-card-foreground text-foreground/90 hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors"
                                        >
                                            Detail
                                        </Link>
                                    </div>
                                </div>

                                <div className="divide-border divide-y">
                                    {order.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="hover:bg-accent flex items-center gap-4 px-5 py-3.5 transition-colors"
                                        >
                                            <div className="ring-border/80 bg-muted flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1">
                                                {item.product?.cover_image ? (
                                                    <img
                                                        src={`/storage/${item.product.cover_image}`}
                                                        alt={item.product.title}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <ImageIcon className="size-5 text-zinc-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                {item.product?.slug ? (
                                                    <Link
                                                        href={`/products/${item.product.slug}`}
                                                        className="text-foreground line-clamp-1 text-sm font-semibold transition-colors hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                                                    >
                                                        {item.product.title}
                                                    </Link>
                                                ) : (
                                                    <span className="text-foreground line-clamp-1 text-sm font-semibold">
                                                        Produk Digital
                                                    </span>
                                                )}
                                                <p className="text-muted-foreground mt-0.5 text-xs">
                                                    {
                                                        (
                                                            item.product_variation ??
                                                            item.productVariation
                                                        )?.name
                                                    }{' '}
                                                    &bull; Rp{' '}
                                                    {new Intl.NumberFormat(
                                                        'id-ID',
                                                    ).format(item.price)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="border-border bg-card text-card-foreground flex flex-col items-center justify-center rounded-2xl border px-6 py-12 text-center shadow-2xs">
                        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <ShoppingBag className="size-6" />
                        </div>
                        <h3 className="text-foreground text-base font-semibold">
                            Belum ada riwayat pesanan
                        </h3>
                        <p className="text-muted-foreground mt-1.5 mb-6 max-w-md text-xs leading-relaxed">
                            Jelajahi katalog untuk menemukan produk digital siap
                            pakai.
                        </p>
                        <Link
                            href="/products"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ED2144] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                        >
                            <span>Jelajahi Katalog Produk</span>
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>
                )}
            </section>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
    ],
};
