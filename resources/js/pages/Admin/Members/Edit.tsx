import { useState } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    ArrowLeft,
    Save,
    KeyRound,
    Plus,
    RotateCcw,
    ShieldOff,
    ShieldCheck,
    ShoppingBag,
    AlertTriangle,
    Key,
    RefreshCw,
} from 'lucide-react';
import InputError from '@/components/input-error';
import { formatDate } from '@/lib/date';

type Member = {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
};

type ProductOption = {
    id: number;
    title: string;
    variations: Array<{
        id: number;
        name: string;
        price: number;
        access_strategy?: string;
    }>;
};

type EntitlementRow = {
    id: number;
    download_count: number;
    granted_at: string;
    revoked_at: string | null;
    suspicious_flagged_at?: string | null;
    drive_access_email?: string | null;
    drive_permission_id?: string | null;
    product: { id: number; title: string; slug: string } | null;
    product_variation?: {
        id: number;
        name: string;
        access_strategy?: string;
    } | null;
    order?: { id: number; order_number: string } | null;
    license?: {
        id: number;
        license_key: string;
        is_active: boolean;
        activations_count: number;
        max_activations: number;
        bound_instances?: string[] | null;
    } | null;
    downloads?: Array<{
        id: number;
        ip_address: string | null;
        downloaded_at: string | null;
    }>;
};

type MemberOrder = {
    id: number;
    order_number: string;
    total_amount: number;
    status: string;
    items_count?: number;
    created_at: string;
};

export default function EditMember({
    member,
    entitlements = [],
    orders = [],
    products = [],
}: {
    member: Member;
    entitlements?: EntitlementRow[];
    orders?: MemberOrder[];
    products?: ProductOption[];
}) {
    const { data, setData, put, processing, errors } = useForm({
        name: member.name || '',
        email: member.email || '',
        phone: member.phone || '',
        password: '',
    });

    const firstProduct = products[0];
    const [selectedProductId, setSelectedProductId] = useState<string>(
        firstProduct ? String(firstProduct.id) : '',
    );
    const [selectedVariationId, setSelectedVariationId] = useState<string>(
        firstProduct?.variations?.[0]
            ? String(firstProduct.variations[0].id)
            : '',
    );
    const [grantGoogleEmail, setGrantGoogleEmail] = useState<string>('');
    const [grantProcessing, setGrantProcessing] = useState(false);
    const [entitlementBusyId, setEntitlementBusyId] = useState<number | null>(
        null,
    );

    const activeProduct = products.find(
        (p) => String(p.id) === selectedProductId,
    );
    const availableVariations = activeProduct?.variations ?? [];
    const selectedVariation = availableVariations.find(
        (v) => String(v.id) === selectedVariationId,
    );

    const handleProductChange = (productId: string) => {
        setSelectedProductId(productId);
        const found = products.find((p) => String(p.id) === productId);
        setSelectedVariationId(
            found?.variations?.[0] ? String(found.variations[0].id) : '',
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/admin/members/${member.id}`);
    };

    const submitGrant = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProductId || !selectedVariationId) {
            return;
        }

        setGrantProcessing(true);
        router.post(
            `/admin/members/${member.id}/entitlements`,
            {
                product_id: Number(selectedProductId),
                product_variation_id: Number(selectedVariationId),
                google_email:
                    selectedVariation?.access_strategy ===
                        'gdrive_restricted' && grantGoogleEmail.trim()
                        ? grantGoogleEmail.trim()
                        : undefined,
            },
            {
                preserveScroll: true,
                onSuccess: () => setGrantGoogleEmail(''),
                onFinish: () => setGrantProcessing(false),
            },
        );
    };

    const handleSyncEntitlementDrive = (entitlementId: number) => {
        setEntitlementBusyId(entitlementId);
        router.post(
            `/admin/entitlements/${entitlementId}/sync-drive-access`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setEntitlementBusyId(null),
            },
        );
    };

    const handleToggleEntitlement = (entitlementId: number) => {
        setEntitlementBusyId(entitlementId);
        router.patch(
            `/admin/entitlements/${entitlementId}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setEntitlementBusyId(null),
            },
        );
    };

    const handleResetDownloads = (entitlementId: number) => {
        setEntitlementBusyId(entitlementId);
        router.post(
            `/admin/entitlements/${entitlementId}/reset-downloads`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setEntitlementBusyId(null),
            },
        );
    };

    const handleToggleLicense = (licenseId: number, entitlementId: number) => {
        setEntitlementBusyId(entitlementId);
        router.patch(
            `/admin/licenses/${licenseId}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setEntitlementBusyId(null),
            },
        );
    };

    const handleResetLicenseActivations = (
        licenseId: number,
        entitlementId: number,
    ) => {
        setEntitlementBusyId(entitlementId);
        router.post(
            `/admin/licenses/${licenseId}/reset-activations`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setEntitlementBusyId(null),
            },
        );
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Member', href: '/admin/members' },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Member | Admin" />

            <div className="space-y-8">
                <div className="flex items-center gap-4">
                    <Link
                        href="/admin/members"
                        className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Kembali</span>
                    </Link>
                    <Heading
                        title="Edit Member"
                        description="Ubah informasi profil pengguna dan kelola hak akses produk."
                        variant="small"
                    />
                </div>

                <form
                    onSubmit={submit}
                    className="border-border bg-card text-card-foreground space-y-8 rounded-2xl border p-6 shadow-2xs"
                >
                    <section className="space-y-6">
                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="name">
                                    Nama Lengkap{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">
                                    Email{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="phone">
                                    Nomor WhatsApp (Opsional)
                                </Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={data.phone}
                                    onChange={(e) =>
                                        setData('phone', e.target.value)
                                    }
                                    placeholder="081234567890"
                                />
                                <InputError message={errors.phone} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">
                                    Password (Opsional)
                                </Label>
                                <Input
                                    id="password"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    placeholder="Kosongkan jika tidak ingin mengubah password"
                                />
                                <InputError message={errors.password} />
                            </div>
                        </div>
                    </section>

                    <div className="border-border flex items-center justify-end gap-4 border-t pt-6">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.history.back()}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                        >
                            <Save className="mr-2 h-4 w-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>

                {/* Entitlements Management */}
                <section className="border-border bg-card text-card-foreground space-y-6 rounded-2xl border p-6 shadow-2xs">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-foreground flex items-center gap-2 text-lg font-semibold">
                                <KeyRound className="h-5 w-5" /> Hak Akses
                                Produk (Entitlements)
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                Berikan akses produk manual, cabut akses, atau
                                reset kuota unduhan (maks. 5 kali).
                            </p>
                        </div>
                    </div>

                    {products.length > 0 && (
                        <form
                            onSubmit={submitGrant}
                            className="border-border/70 bg-muted/40 grid grid-cols-1 items-end gap-3 rounded-xl border p-4 sm:grid-cols-12"
                        >
                            <div className="grid gap-1.5 sm:col-span-5">
                                <Label
                                    htmlFor="grant-product"
                                    className="text-xs"
                                >
                                    Produk
                                </Label>
                                <select
                                    id="grant-product"
                                    value={selectedProductId}
                                    onChange={(e) =>
                                        handleProductChange(e.target.value)
                                    }
                                    className="border-input bg-card text-card-foreground h-9 w-full rounded-md border px-3 text-sm"
                                >
                                    {products.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.title}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid gap-1.5 sm:col-span-4">
                                <Label
                                    htmlFor="grant-variation"
                                    className="text-xs"
                                >
                                    Lisensi / Variasi
                                </Label>
                                <select
                                    id="grant-variation"
                                    value={selectedVariationId}
                                    onChange={(e) =>
                                        setSelectedVariationId(e.target.value)
                                    }
                                    className="border-input bg-card text-card-foreground h-9 w-full rounded-md border px-3 text-sm"
                                >
                                    {availableVariations.map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.name} (Rp{' '}
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(v.price)}
                                            )
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="sm:col-span-3">
                                <Button
                                    type="submit"
                                    disabled={
                                        grantProcessing ||
                                        !selectedProductId ||
                                        !selectedVariationId
                                    }
                                    className="w-full"
                                >
                                    <Plus className="mr-1.5 h-4 w-4" />
                                    {grantProcessing
                                        ? 'Memproses...'
                                        : 'Berikan Akses'}
                                </Button>
                            </div>
                            {selectedVariation?.access_strategy ===
                                'gdrive_restricted' && (
                                <div className="grid gap-1.5 sm:col-span-12">
                                    <Label
                                        htmlFor="grant-google-email"
                                        className="text-xs"
                                    >
                                        Email Google untuk Izin Drive (Opsional,
                                        default: {member.email})
                                    </Label>
                                    <Input
                                        id="grant-google-email"
                                        type="email"
                                        value={grantGoogleEmail}
                                        onChange={(e) =>
                                            setGrantGoogleEmail(e.target.value)
                                        }
                                        placeholder={member.email}
                                    />
                                </div>
                            )}
                        </form>
                    )}

                    <div className="overflow-x-auto">
                        <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                            <thead className="border-border text-muted-foreground border-b text-xs font-semibold tracking-wider uppercase">
                                <tr>
                                    <th className="py-3 pr-4">Produk</th>
                                    <th className="px-4 py-3">
                                        Total Akses &amp; Lisensi
                                    </th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="py-3 pl-4 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {entitlements.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="text-muted-foreground py-8 text-center text-xs"
                                        >
                                            Member ini belum memiliki hak akses
                                            produk.
                                        </td>
                                    </tr>
                                ) : (
                                    entitlements.map((ent) => (
                                        <tr key={ent.id}>
                                            <td className="py-3 pr-4">
                                                <div className="text-foreground font-medium">
                                                    {ent.product?.title ||
                                                        'Produk Dihapus'}
                                                </div>
                                                <div className="text-muted-foreground text-xs">
                                                    {ent.product_variation
                                                        ?.name || '-'}
                                                    {ent.order
                                                        ? ` • Order #${ent.order.order_number}`
                                                        : ' • Pemberian Manual'}
                                                </div>
                                                {ent.product_variation
                                                    ?.access_strategy ===
                                                    'gdrive_restricted' && (
                                                    <div className="mt-0.5 text-[11px] text-blue-600 dark:text-blue-400">
                                                        Drive:{' '}
                                                        {ent.drive_access_email ||
                                                            member.email}{' '}
                                                        {ent.drive_permission_id
                                                            ? '(Aktif)'
                                                            : '(Belum Sinkron)'}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div className="flex items-center gap-2 font-mono">
                                                    <span>
                                                        {ent.download_count ??
                                                            0}{' '}
                                                        kali
                                                    </span>
                                                    {ent.suspicious_flagged_at && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                            <AlertTriangle className="h-3 w-3" />
                                                            Anomali IP
                                                        </span>
                                                    )}
                                                </div>
                                                {ent.license && (
                                                    <div className="text-muted-foreground mt-1 space-y-1 text-[11px]">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-foreground/90 inline-flex items-center gap-1 font-mono font-semibold">
                                                                <Key className="h-3 w-3 text-amber-600" />
                                                                {
                                                                    ent.license
                                                                        .license_key
                                                                }
                                                            </span>
                                                            <span>
                                                                (
                                                                {
                                                                    ent.license
                                                                        .activations_count
                                                                }
                                                                /
                                                                {
                                                                    ent.license
                                                                        .max_activations
                                                                }
                                                                )
                                                            </span>
                                                        </div>
                                                        {ent.license
                                                            .bound_instances &&
                                                            ent.license
                                                                .bound_instances
                                                                .length > 0 && (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {ent.license.bound_instances.map(
                                                                        (
                                                                            instanceId,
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
                                                {ent.downloads &&
                                                    ent.downloads.length >
                                                        0 && (
                                                        <div className="mt-1 text-[11px] text-zinc-400">
                                                            IP:{' '}
                                                            {ent.downloads
                                                                .slice(0, 3)
                                                                .map(
                                                                    (d) =>
                                                                        d.ip_address ||
                                                                        '-',
                                                                )
                                                                .join(', ')}
                                                        </div>
                                                    )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {ent.revoked_at ? (
                                                    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">
                                                        Dicabut
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                        Aktif
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 pl-4 text-right">
                                                <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            entitlementBusyId ===
                                                            ent.id
                                                        }
                                                        onClick={() =>
                                                            handleResetDownloads(
                                                                ent.id,
                                                            )
                                                        }
                                                        className="text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 dark:border-zinc-700"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                        Reset Statistik
                                                    </button>
                                                    {ent.product_variation
                                                        ?.access_strategy ===
                                                        'gdrive_restricted' &&
                                                        !ent.revoked_at && (
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    entitlementBusyId ===
                                                                    ent.id
                                                                }
                                                                onClick={() =>
                                                                    handleSyncEntitlementDrive(
                                                                        ent.id,
                                                                    )
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
                                                            >
                                                                <RefreshCw className="h-3.5 w-3.5" />
                                                                Sinkronkan Drive
                                                            </button>
                                                        )}
                                                    {ent.license && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    entitlementBusyId ===
                                                                    ent.id
                                                                }
                                                                onClick={() =>
                                                                    handleResetLicenseActivations(
                                                                        ent
                                                                            .license!
                                                                            .id,
                                                                        ent.id,
                                                                    )
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
                                                            >
                                                                <RotateCcw className="h-3.5 w-3.5" />
                                                                Reset Aktivasi
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    entitlementBusyId ===
                                                                    ent.id
                                                                }
                                                                onClick={() =>
                                                                    handleToggleLicense(
                                                                        ent
                                                                            .license!
                                                                            .id,
                                                                        ent.id,
                                                                    )
                                                                }
                                                                className="text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 dark:border-zinc-700"
                                                            >
                                                                <Key className="h-3.5 w-3.5" />
                                                                {ent.license
                                                                    .is_active
                                                                    ? 'Bekukan Lisensi'
                                                                    : 'Aktifkan Lisensi'}
                                                            </button>
                                                        </>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            entitlementBusyId ===
                                                            ent.id
                                                        }
                                                        onClick={() =>
                                                            handleToggleEntitlement(
                                                                ent.id,
                                                            )
                                                        }
                                                        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                                                            ent.revoked_at
                                                                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                                : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400'
                                                        }`}
                                                    >
                                                        {ent.revoked_at ? (
                                                            <>
                                                                <ShieldCheck className="h-3.5 w-3.5" />
                                                                Aktifkan
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShieldOff className="h-3.5 w-3.5" />
                                                                Cabut Akses
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Member Orders */}
                <section className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-6 shadow-2xs">
                    <h2 className="text-foreground flex items-center gap-2 text-lg font-semibold">
                        <ShoppingBag className="h-5 w-5" /> Riwayat Transaksi
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                            <thead className="border-border text-muted-foreground border-b text-xs font-semibold tracking-wider uppercase">
                                <tr>
                                    <th className="py-3 pr-4">No. Pesanan</th>
                                    <th className="px-4 py-3">Total</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Tanggal</th>
                                    <th className="py-3 pl-4 text-right">
                                        Detail
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {orders.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="text-muted-foreground py-8 text-center text-xs"
                                        >
                                            Member ini belum memiliki riwayat
                                            pesanan.
                                        </td>
                                    </tr>
                                ) : (
                                    orders.map((ord) => (
                                        <tr key={ord.id}>
                                            <td className="text-foreground py-3 pr-4 font-mono text-xs font-semibold">
                                                {ord.order_number}
                                            </td>
                                            <td className="px-4 py-3 font-medium">
                                                Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(ord.total_amount)}
                                            </td>
                                            <td className="px-4 py-3 capitalize">
                                                {ord.status}
                                            </td>
                                            <td className="text-muted-foreground px-4 py-3 text-xs">
                                                {formatDate(ord.created_at)}
                                            </td>
                                            <td className="py-3 pl-4 text-right">
                                                <Link
                                                    href={`/admin/orders/${ord.id}`}
                                                    className="text-primary text-xs font-semibold hover:underline"
                                                >
                                                    Lihat Order &rarr;
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
