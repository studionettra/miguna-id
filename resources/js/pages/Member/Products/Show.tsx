import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpRight,
    Check,
    Copy,
    Download,
    ExternalLink,
    History,
    Image as ImageIcon,
    Key,
    ShieldCheck,
    Sparkles,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
    DeliverableList,
    ServiceFulfillmentCard,
    type ResolvedDeliverable,
    type ServiceFulfillmentInfo,
} from '@/components/deliverable-list';
import { formatDateLong, formatDateTime } from '@/lib/date';
import { hasCookieConsent } from '@/lib/meta-pixel';
import member from '@/routes/member';

type ProductUpdate = {
    id: number;
    version: string | null;
    html_changelog: string;
    published_at: string;
};

type Product = {
    id: number;
    title: string;
    slug: string;
    description: string;
    cover_image: string | null;
    updates?: ProductUpdate[];
};

type ProductVariation = {
    id: number;
    name: string;
    delivery_type?: string;
    platform_type?: string;
    access_strategy?: string;
    requires_license_key?: boolean;
    post_purchase_note?: string | null;
};

type LicenseInfo = {
    id: number;
    license_key: string;
    is_active: boolean;
    activations_count: number;
    max_activations: number;
    bound_instances?: string[] | null;
};

type Entitlement = {
    id: number;
    download_count: number;
    granted_at: string;
    drive_permission_id?: string | null;
    drive_access_email?: string | null;
    drive_granted_at?: string | null;
    downloads?: Array<{
        id: number;
        downloaded_at: string;
        ip_address: string | null;
    }>;
    license?: LicenseInfo | null;
};

type UpgradeOption = {
    id: number;
    name: string;
    summary: string | null;
    features: string[];
    original_price: number;
    credit_amount: number;
    upgrade_price: number;
};

export default function ProductShow({
    entitlement,
    product,
    variation,
    deliverables = [],
    serviceFulfillment = null,
    upgradeOptions = [],
    upgradedTo = null,
}: {
    entitlement: Entitlement;
    product: Product;
    variation: ProductVariation | null;
    deliverables?: ResolvedDeliverable[];
    serviceFulfillment?: ServiceFulfillmentInfo | null;
    upgradeOptions?: UpgradeOption[];
    upgradedTo?: { entitlement_id: number; variation_name: string } | null;
}) {
    const primaryDeliverable = deliverables[0] ?? null;
    const [upgradingId, setUpgradingId] = useState<number | null>(null);

    const formatRupiah = (amount: number) =>
        'Rp ' +
        new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(
            Number(amount),
        );

    const startUpgrade = (targetVariationId: number) => {
        router.post(
            `/member/products/${entitlement.id}/upgrade`,
            {
                target_variation_id: targetVariationId,
                meta_consent_granted: hasCookieConsent(),
            },
            {
                preserveScroll: true,
                onStart: () => setUpgradingId(targetVariationId),
                onFinish: () => setUpgradingId(null),
            },
        );
    };
    const [copiedKey, setCopiedKey] = useState(false);
    const [unbindingInstance, setUnbindingInstance] = useState<string | null>(
        null,
    );
    const [pendingUnbind, setPendingUnbind] = useState<{
        licenseId: number;
        instanceId: string;
    } | null>(null);

    const copyLicenseKey = (key: string) => {
        if (
            typeof navigator !== 'undefined' &&
            navigator.clipboard?.writeText
        ) {
            void navigator.clipboard.writeText(key).then(() => {
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 2000);
            });
        }
    };

    const unbindInstance = (licenseId: number, instanceId: string) => {
        router.delete(`/member/licenses/${licenseId}/instances`, {
            data: { instance_id: instanceId },
            preserveScroll: true,
            onStart: () => setUnbindingInstance(instanceId),
            onFinish: () => {
                setUnbindingInstance(null);
                setPendingUnbind(null);
            },
        });
    };

    return (
        <>
            <Head title={`${product.title} | Produk Saya`} />

            <PageHeader
                title={product.title}
                description={
                    variation?.name ?? 'Detail akses produk digital Anda.'
                }
                badge="Akses Aktif"
            >
                <Link
                    href="/member/products"
                    className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Kembali ke Produk Saya</span>
                </Link>
                <a
                    href={
                        primaryDeliverable?.action_url ||
                        `/member/products/${entitlement.id}/download`
                    }
                    target={
                        primaryDeliverable
                            ? primaryDeliverable.open_in_new_tab
                                ? '_blank'
                                : undefined
                            : variation?.delivery_type === 'file'
                              ? undefined
                              : '_blank'
                    }
                    rel={
                        (
                            primaryDeliverable
                                ? primaryDeliverable.open_in_new_tab
                                : variation?.delivery_type !== 'file'
                        )
                            ? 'noopener noreferrer'
                            : undefined
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ED2144] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                >
                    {variation?.delivery_type === 'file' ? (
                        <>
                            <Download className="size-3.5" />
                            <span>Unduh File</span>
                        </>
                    ) : (
                        <>
                            <ExternalLink className="size-3.5" />
                            <span>
                                {primaryDeliverable?.action_label ||
                                    'Buka Akses'}
                            </span>
                        </>
                    )}
                </a>
            </PageHeader>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Main Column: Product Info & Changelog */}
                <div className="min-w-0 space-y-6 xl:col-span-2">
                    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                        <div className="grid grid-cols-1 lg:grid-cols-5">
                            <div className="bg-muted relative aspect-[16/10] lg:col-span-2 lg:aspect-auto">
                                {product.cover_image ? (
                                    <img
                                        src={`/storage/${product.cover_image}`}
                                        alt={product.title}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full min-h-48 w-full items-center justify-center text-xs text-zinc-400">
                                        <ImageIcon className="size-8" />
                                    </div>
                                )}
                            </div>
                            <div className="flex min-w-0 flex-col p-5 sm:p-6 lg:col-span-3">
                                <h2 className="text-foreground text-base font-semibold">
                                    Deskripsi Produk
                                </h2>
                                <div
                                    className="prose prose-sm prose-zinc dark:prose-invert text-muted-foreground mt-3 max-w-none break-words [&_a]:break-all [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                                    dangerouslySetInnerHTML={{
                                        __html: product.description,
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Product Updates Section */}
                    {upgradedTo && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                            <div className="flex items-center gap-2">
                                <Sparkles className="size-4 shrink-0" />
                                <span>
                                    Paket ini sudah <strong>di-upgrade</strong>{' '}
                                    ke varian{' '}
                                    <strong>{upgradedTo.variation_name}</strong>
                                    . Riwayat akses awal Anda tetap tersimpan
                                    aman.
                                </span>
                            </div>
                            <Link
                                href={`/member/products/${upgradedTo.entitlement_id}`}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
                            >
                                Buka Varian Terbaru
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </div>
                    )}

                    {upgradeOptions.length > 0 && (
                        <div className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-5 shadow-2xs sm:p-6">
                            <div>
                                <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                    <Sparkles className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Upgrade Paket
                                </h2>
                                <p className="text-muted-foreground mt-1 text-xs">
                                    Nilai yang sudah Anda bayar pada varian{' '}
                                    <strong>{variation?.name}</strong> otomatis
                                    memotong harga varian lebih tinggi. Kupon
                                    dan referral tidak berlaku pada pesanan
                                    upgrade.
                                </p>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {upgradeOptions.map((opt) => (
                                    <div
                                        key={opt.id}
                                        className="border-border bg-muted/30 flex flex-col justify-between gap-3 rounded-xl border p-4"
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="text-foreground text-sm font-bold">
                                                    {opt.name}
                                                </h3>
                                                <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                    Upgrade
                                                </span>
                                            </div>
                                            {opt.summary && (
                                                <p className="text-muted-foreground text-xs leading-relaxed">
                                                    {opt.summary}
                                                </p>
                                            )}
                                            {opt.features.length > 0 && (
                                                <ul className="space-y-1 pt-1">
                                                    {opt.features.map(
                                                        (feat, idx) => (
                                                            <li
                                                                key={idx}
                                                                className="text-muted-foreground flex items-start gap-1.5 text-[11px]"
                                                            >
                                                                <Check className="mt-0.5 size-3 shrink-0 text-emerald-600" />
                                                                <span>
                                                                    {feat}
                                                                </span>
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            )}
                                        </div>
                                        <div className="border-border/70 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                                            <div>
                                                <p className="text-muted-foreground text-[11px] tabular-nums line-through">
                                                    {formatRupiah(
                                                        opt.original_price,
                                                    )}
                                                </p>
                                                <p className="text-foreground text-sm font-extrabold tabular-nums">
                                                    {opt.upgrade_price <= 0
                                                        ? 'Gratis'
                                                        : formatRupiah(
                                                              opt.upgrade_price,
                                                          )}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                disabled={upgradingId !== null}
                                                onClick={() =>
                                                    startUpgrade(opt.id)
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#ED2144] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#d4193b] disabled:opacity-50"
                                            >
                                                {upgradingId === opt.id
                                                    ? 'Memproses...'
                                                    : 'Upgrade Sekarang'}
                                                <ArrowUpRight className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {product.updates && product.updates.length > 0 && (
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                            <h2 className="text-foreground mb-5 flex items-center gap-2 text-base font-semibold">
                                <History className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Update Produk
                            </h2>
                            <div className="divide-border divide-y">
                                {product.updates.map((update) => (
                                    <div
                                        key={update.id}
                                        className="py-5 first:pt-0 last:pb-0"
                                    >
                                        <div className="mb-3 flex flex-wrap items-center gap-2.5">
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                {update.version || 'Update'}
                                            </span>
                                            <span className="text-muted-foreground text-xs">
                                                {formatDateLong(
                                                    update.published_at,
                                                )}
                                            </span>
                                        </div>
                                        <div
                                            className="prose prose-sm prose-zinc dark:prose-invert text-muted-foreground max-w-none break-words [&_a]:break-all [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                                            dangerouslySetInnerHTML={{
                                                __html: update.html_changelog,
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar Column: Access, License & Drive */}
                <div className="min-w-0 space-y-6">
                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                        <h2 className="text-foreground mb-4 text-base font-semibold">
                            Akses File Anda
                        </h2>

                        <div className="space-y-4">
                            <div className="border-border bg-muted/40 flex items-start gap-3 rounded-xl border p-4">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                    {variation?.delivery_type === 'file' ? (
                                        <Download className="size-5" />
                                    ) : (
                                        <ExternalLink className="size-5" />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-foreground text-sm font-semibold">
                                        {deliverables.length > 1
                                            ? `${deliverables.length} Aset & Panduan Tersedia`
                                            : variation?.delivery_type ===
                                                'file'
                                              ? 'File Produk Terbaru'
                                              : 'Link Akses Produk'}
                                    </p>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Total Akses:{' '}
                                        {entitlement.download_count || 0} kali ·
                                        Tanpa batas
                                    </p>
                                </div>
                            </div>

                            {serviceFulfillment && (
                                <ServiceFulfillmentCard
                                    fulfillment={serviceFulfillment}
                                />
                            )}

                            {deliverables.length > 0 ? (
                                <DeliverableList
                                    deliverables={deliverables}
                                    postPurchaseNote={
                                        variation?.post_purchase_note
                                    }
                                />
                            ) : (
                                <>
                                    {variation?.post_purchase_note && (
                                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                            {variation.post_purchase_note}
                                        </div>
                                    )}
                                    <a
                                        href={`/member/products/${entitlement.id}/download`}
                                        target={
                                            variation?.delivery_type === 'file'
                                                ? undefined
                                                : '_blank'
                                        }
                                        rel={
                                            variation?.delivery_type === 'file'
                                                ? undefined
                                                : 'noopener noreferrer'
                                        }
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ED2144] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                                    >
                                        {variation?.delivery_type === 'file' ? (
                                            <>
                                                <Download className="size-4" />
                                                <span>Unduh File</span>
                                            </>
                                        ) : (
                                            <>
                                                <ExternalLink className="size-4" />
                                                <span>Buka Akses</span>
                                            </>
                                        )}
                                    </a>
                                </>
                            )}

                            {variation?.access_strategy ===
                                'gdrive_restricted' && (
                                <div
                                    className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                                        entitlement.drive_permission_id ||
                                        entitlement.drive_granted_at
                                            ? 'border-blue-200 bg-blue-50/70 text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200'
                                            : 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
                                    }`}
                                >
                                    <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                                    <div className="min-w-0 break-words">
                                        {entitlement.drive_permission_id ||
                                        entitlement.drive_granted_at ? (
                                            <>
                                                Akses Google Drive aktif untuk
                                                email:{' '}
                                                <strong className="break-all">
                                                    {entitlement.drive_access_email ||
                                                        'Email akun Anda'}
                                                </strong>
                                                . Pastikan Anda login ke akun
                                                Google tersebut saat membuka
                                                link.
                                            </>
                                        ) : (
                                            <>
                                                Akses Google Drive untuk email{' '}
                                                <strong className="break-all">
                                                    {entitlement.drive_access_email ||
                                                        'Email akun Anda'}
                                                </strong>{' '}
                                                sedang disiapkan. Jika file
                                                belum bisa diakses, silakan
                                                hubungi tim kami dengan
                                                menyertakan email Google Anda.
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}

                            <p className="text-muted-foreground text-xs leading-relaxed">
                                {variation?.delivery_type === 'url'
                                    ? 'Jangan bagikan link atau kode lisensi Anda kepada orang lain karena aktivitas akses tercatat pada akun Anda.'
                                    : 'Jangan bagikan file atau kode lisensi Anda kepada orang lain karena aktivitas unduhan tercatat pada akun Anda.'}
                            </p>
                        </div>
                    </div>

                    {entitlement.license && (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-2xs dark:border-amber-900/50 dark:bg-amber-950/30">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                                    <Key className="size-4" />
                                    <span>Kode Lisensi</span>
                                </div>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        entitlement.license.is_active
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                    }`}
                                >
                                    {entitlement.license.is_active
                                        ? `Aktif (${entitlement.license.activations_count}/${entitlement.license.max_activations} aktivasi)`
                                        : 'Nonaktif'}
                                </span>
                            </div>

                            <div className="bg-card text-card-foreground mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 px-3 py-2 dark:border-amber-900/60">
                                <code className="text-foreground font-mono text-xs font-bold break-all">
                                    {entitlement.license.license_key}
                                </code>
                                <button
                                    type="button"
                                    onClick={() =>
                                        copyLicenseKey(
                                            entitlement.license!.license_key,
                                        )
                                    }
                                    className="border-border text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                                >
                                    {copiedKey ? (
                                        <>
                                            <Check className="size-3.5 text-emerald-600" />
                                            Tersalin
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="size-3.5" />
                                            Salin Kode
                                        </>
                                    )}
                                </button>
                            </div>

                            <div className="mt-3 space-y-2 border-t border-amber-200/70 pt-3 dark:border-amber-900/50">
                                <p className="text-[11px] font-semibold tracking-wide text-amber-900 uppercase dark:text-amber-200">
                                    Perangkat / Domain Aktif
                                </p>
                                {entitlement.license.bound_instances &&
                                entitlement.license.bound_instances.length >
                                    0 ? (
                                    <div className="space-y-1.5">
                                        {entitlement.license.bound_instances.map(
                                            (instanceId) => (
                                                <div
                                                    key={instanceId}
                                                    className="bg-card/95 text-card-foreground/90 flex items-center justify-between gap-2 rounded-lg border border-amber-200/70 px-2.5 py-1.5 text-xs dark:border-amber-900/50"
                                                >
                                                    <code className="text-foreground/90 min-w-0 font-mono break-all">
                                                        {instanceId}
                                                    </code>
                                                    {entitlement.license
                                                        ?.is_active && (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                unbindingInstance ===
                                                                instanceId
                                                            }
                                                            onClick={() =>
                                                                setPendingUnbind(
                                                                    {
                                                                        licenseId:
                                                                            entitlement
                                                                                .license!
                                                                                .id,
                                                                        instanceId,
                                                                    },
                                                                )
                                                            }
                                                            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                                                        >
                                                            <X className="size-3" />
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
                                    <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                                        Belum ada perangkat yang diaktifkan.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                <History className="text-muted-foreground size-4" />
                                Riwayat Akses Terbaru
                            </h3>
                            <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px] font-medium">
                                Total: {entitlement.download_count ?? 0}x
                            </span>
                        </div>
                        {entitlement.downloads &&
                        entitlement.downloads.length > 0 ? (
                            <ul className="divide-border divide-y text-xs">
                                {entitlement.downloads.map((dl) => (
                                    <li
                                        key={dl.id}
                                        className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                                    >
                                        <span className="text-foreground font-medium">
                                            {formatDateTime(dl.downloaded_at)}
                                        </span>
                                        <span className="text-muted-foreground min-w-0 font-mono text-[11px] break-all">
                                            {dl.ip_address || '-'}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-muted-foreground text-xs">
                                Belum ada catatan akses atau unduhan untuk
                                produk ini.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={pendingUnbind !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setPendingUnbind(null);
                    }
                }}
                title="Lepas Perangkat dari Lisensi?"
                description={
                    pendingUnbind
                        ? `Perangkat ${pendingUnbind.instanceId} akan dilepas dari lisensi ini agar kuota aktivasi bisa dipakai di perangkat lain.`
                        : ''
                }
                confirmLabel="Ya, Lepas Perangkat"
                processing={unbindingInstance !== null}
                onConfirm={() => {
                    if (pendingUnbind) {
                        unbindInstance(
                            pendingUnbind.licenseId,
                            pendingUnbind.instanceId,
                        );
                    }
                }}
            />
        </>
    );
}

ProductShow.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
        {
            title: 'Produk Saya',
            href: member.products.index(),
        },
        {
            title: 'Detail Produk',
            href: '#',
        },
    ],
};
