import { useState } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import {
    AsyncCombobox,
    type AsyncComboboxOption,
} from '@/components/ui/async-combobox';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import {
    fetchAdminProductOptions,
    type LookupProductItem,
    type LookupProductVariation,
} from '@/lib/catalog-lookup';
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
import { formatDate } from '@/lib/date';
import admin from '@/routes/admin';

type Member = {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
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

const ORDER_STATUS_META: Record<string, { label: string; className: string }> =
    {
        paid: {
            label: 'Lunas',
            className:
                'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
        },
        pending: {
            label: 'Menunggu',
            className:
                'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
        },
        failed: {
            label: 'Gagal',
            className:
                'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400',
        },
        cancelled: {
            label: 'Dibatalkan',
            className: 'bg-muted text-muted-foreground',
        },
        expired: {
            label: 'Kedaluwarsa',
            className: 'bg-muted text-muted-foreground',
        },
        refunded: {
            label: 'Refund',
            className:
                'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300',
        },
    };

export default function EditMember({
    member,
    entitlements = [],
    orders = [],
    hasActiveProducts = false,
}: {
    member: Member;
    entitlements?: EntitlementRow[];
    orders?: MemberOrder[];
    hasActiveProducts?: boolean;
}) {
    const { data, setData, put, processing, errors } = useForm({
        name: member.name || '',
        email: member.email || '',
        phone: member.phone || '',
        password: '',
    });

    const [selectedProductOption, setSelectedProductOption] =
        useState<AsyncComboboxOption | null>(null);
    const [selectedProductId, setSelectedProductId] = useState<string>('');
    const [availableVariations, setAvailableVariations] = useState<
        LookupProductVariation[]
    >([]);
    const [selectedVariationId, setSelectedVariationId] = useState<string>('');
    const [grantGoogleEmail, setGrantGoogleEmail] = useState<string>('');
    const [grantProcessing, setGrantProcessing] = useState(false);
    const [entitlementBusyId, setEntitlementBusyId] = useState<number | null>(
        null,
    );
    const [confirmModal, setConfirmModal] = useState<{
        title: string;
        description: string;
        confirmLabel: string;
        variant?: 'destructive' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const selectedVariation = availableVariations.find(
        (v) => String(v.id) === selectedVariationId,
    );

    const activeEntitlementsCount = entitlements.filter(
        (ent) => !ent.revoked_at,
    ).length;

    const handleProductSelect = (option: AsyncComboboxOption | null) => {
        setSelectedProductOption(option);
        if (!option) {
            setSelectedProductId('');
            setAvailableVariations([]);
            setSelectedVariationId('');

            return;
        }

        const meta = option.meta as LookupProductItem | undefined;
        const nextVariations = meta?.variations ?? [];
        setSelectedProductId(String(option.id));
        setAvailableVariations(nextVariations);
        setSelectedVariationId(
            nextVariations[0] ? String(nextVariations[0].id) : '',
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
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Daftar Member', href: admin.members.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Member | Admin" />

            <PageHeader
                title="Edit Member"
                description="Ubah informasi akun member serta kelola hak akses produk dan riwayat pesanan."
            >
                <Link
                    href={admin.members.index()}
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <div className="space-y-6">
                {/* Baris Atas: Form Profil (8) + Ringkasan & Aksi (4) */}
                <form
                    onSubmit={submit}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
                >
                    <div className="min-w-0 space-y-6 lg:col-span-8">
                        <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h2 className="text-foreground text-base font-semibold">
                                    Informasi Akun Member
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Perbarui nama, alamat email, nomor WhatsApp,
                                    atau atur ulang password member.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="name">
                                        Nama Lengkap{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        placeholder="Contoh: Budi Santoso"
                                        required
                                    />
                                    <InputError message={errors.name} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="email">
                                        Alamat Email{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                        placeholder="budi@example.com"
                                        required
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="phone">
                                        Nomor WhatsApp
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
                                        Password Baru
                                    </Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        onChange={(e) =>
                                            setData('password', e.target.value)
                                        }
                                        placeholder="Kosongkan jika tidak ingin mengganti password"
                                    />
                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                        Isi minimal 8 karakter apabila ingin
                                        mengganti password akun ini.
                                    </p>
                                    <InputError message={errors.password} />
                                </div>
                            </div>
                        </section>
                    </div>

                    <aside className="min-w-0 space-y-6 lg:col-span-4">
                        <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                            <div className="border-border/70 mb-5 border-b pb-4">
                                <h2 className="text-foreground text-base font-semibold">
                                    Ringkasan &amp; Aksi
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Statistik hak akses, riwayat pesanan, dan
                                    simpan perubahan profil.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="border-border bg-muted/25 rounded-xl border p-3.5">
                                    <span className="text-muted-foreground block text-xs">
                                        Hak Akses
                                    </span>
                                    <span className="text-foreground mt-1 block text-lg font-semibold tabular-nums">
                                        {entitlements.length}
                                    </span>
                                    <span className="text-muted-foreground text-[11px]">
                                        {activeEntitlementsCount} aktif
                                    </span>
                                </div>

                                <div className="border-border bg-muted/25 rounded-xl border p-3.5">
                                    <span className="text-muted-foreground block text-xs">
                                        Pesanan
                                    </span>
                                    <span className="text-foreground mt-1 block text-lg font-semibold tabular-nums">
                                        {orders.length}
                                    </span>
                                    <span className="text-muted-foreground text-[11px]">
                                        Total riwayat
                                    </span>
                                </div>
                            </div>

                            <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    asChild
                                    className="flex-1"
                                >
                                    <Link href={admin.members.index()}>
                                        Batal
                                    </Link>
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={processing}
                                    className="flex-1 whitespace-nowrap"
                                >
                                    <Save className="size-4" />
                                    {processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Perubahan'}
                                </Button>
                            </div>
                        </section>
                    </aside>
                </form>

                {/* Kartu Operasional 1: Hak Akses Produk Member */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-2 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <KeyRound className="text-muted-foreground size-4 shrink-0" />
                                Hak Akses Produk Member
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Berikan akses produk manual, cabut akses, kirim
                                akses Google Drive, atau reset hitungan unduhan
                                dan tanda akses mencurigakan.
                            </p>
                        </div>
                        <span className="bg-muted text-muted-foreground shrink-0 self-start rounded-lg px-2.5 py-1 text-xs font-medium sm:self-center">
                            {entitlements.length} Hak Akses
                        </span>
                    </div>

                    {hasActiveProducts && (
                        <form
                            onSubmit={submitGrant}
                            className="border-border bg-muted/25 mb-6 grid grid-cols-1 items-end gap-4 rounded-xl border p-4 lg:grid-cols-12"
                        >
                            <div className="grid min-w-0 grid-cols-1 gap-1.5 lg:col-span-5">
                                <Label
                                    htmlFor="grant-product"
                                    className="text-xs"
                                >
                                    Produk
                                </Label>
                                <AsyncCombobox
                                    id="grant-product"
                                    cacheKey="member-grant-product"
                                    value={selectedProductId}
                                    selectedOption={selectedProductOption}
                                    onChange={handleProductSelect}
                                    fetchOptions={(query, signal) =>
                                        fetchAdminProductOptions({
                                            query,
                                            signal,
                                            limit: 10,
                                            activeOnly: true,
                                            activeVariationsOnly: true,
                                            withVariations: true,
                                        })
                                    }
                                    placeholder="Pilih produk"
                                    searchPlaceholder="Cari judul produk..."
                                    emptyInitialMessage="Belum ada produk aktif."
                                    emptySearchMessage="Produk tidak ditemukan."
                                    itemUnit="produk"
                                />
                            </div>

                            <div className="grid min-w-0 grid-cols-1 gap-1.5 lg:col-span-4">
                                <Label
                                    htmlFor="grant-variation"
                                    className="text-xs"
                                >
                                    Varian Produk
                                </Label>
                                <AppSelect
                                    id="grant-variation"
                                    value={selectedVariationId}
                                    onChange={setSelectedVariationId}
                                    disabled={
                                        !selectedProductId ||
                                        availableVariations.length === 0
                                    }
                                    placeholder="Pilih varian"
                                    options={availableVariations.map((v) => ({
                                        value: String(v.id),
                                        label: `${v.name} (Rp ${new Intl.NumberFormat('id-ID').format(v.price)})`,
                                    }))}
                                />
                            </div>

                            <div className="min-w-0 lg:col-span-3">
                                <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={
                                        grantProcessing ||
                                        !selectedProductId ||
                                        !selectedVariationId
                                    }
                                    className="w-full whitespace-nowrap"
                                >
                                    <Plus className="size-4" />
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
                                        Email Google untuk Akses Drive (bawaan:{' '}
                                        {member.email})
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
                                            <td className="py-3.5 pr-4">
                                                <div className="text-foreground font-medium">
                                                    {ent.product?.title ||
                                                        'Produk Dihapus'}
                                                </div>
                                                <div className="text-muted-foreground text-xs">
                                                    {ent.product_variation
                                                        ?.name || '-'}
                                                    {ent.order
                                                        ? ` • Pesanan #${ent.order.order_number}`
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
                                                            : '(Belum Diberikan)'}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <div className="flex items-center gap-2 font-mono">
                                                    <span>
                                                        {ent.download_count ??
                                                            0}{' '}
                                                        kali
                                                    </span>
                                                    {ent.suspicious_flagged_at && (
                                                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                            <AlertTriangle className="size-3" />
                                                            Akses Mencurigakan
                                                        </span>
                                                    )}
                                                </div>
                                                {ent.license && (
                                                    <div className="text-muted-foreground mt-1 space-y-1 text-[11px]">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-foreground/90 inline-flex items-center gap-1 font-mono font-semibold">
                                                                <Key className="size-3 text-amber-600" />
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
                                                        <div className="text-muted-foreground/80 mt-1 text-[11px]">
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
                                            <td className="px-4 py-3.5">
                                                {ent.revoked_at ? (
                                                    <span className="inline-flex items-center rounded-lg bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">
                                                        Dicabut
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                        Aktif
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 pl-4 text-right">
                                                <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            entitlementBusyId ===
                                                            ent.id
                                                        }
                                                        onClick={() =>
                                                            setConfirmModal({
                                                                title: 'Reset Hitungan Unduhan?',
                                                                description: `Hitungan unduhan dan tanda akses mencurigakan untuk ${ent.product?.title || 'produk ini'} akan direset ke 0.`,
                                                                confirmLabel:
                                                                    'Ya, Reset',
                                                                variant:
                                                                    'primary',
                                                                onConfirm: () =>
                                                                    handleResetDownloads(
                                                                        ent.id,
                                                                    ),
                                                            })
                                                        }
                                                        className="border-border bg-card text-foreground hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50"
                                                    >
                                                        <RotateCcw className="size-3.5" />
                                                        Reset Unduhan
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
                                                                <RefreshCw className="size-3.5" />
                                                                Kirim Akses
                                                                Drive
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
                                                                    setConfirmModal(
                                                                        {
                                                                            title: 'Reset Aktivasi Lisensi?',
                                                                            description:
                                                                                'Seluruh perangkat yang terdaftar pada lisensi ini akan dilepas.',
                                                                            confirmLabel:
                                                                                'Ya, Reset Aktivasi',
                                                                            variant:
                                                                                'destructive',
                                                                            onConfirm:
                                                                                () =>
                                                                                    handleResetLicenseActivations(
                                                                                        ent
                                                                                            .license!
                                                                                            .id,
                                                                                        ent.id,
                                                                                    ),
                                                                        },
                                                                    )
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
                                                            >
                                                                <RotateCcw className="size-3.5" />
                                                                Reset Aktivasi
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    entitlementBusyId ===
                                                                    ent.id
                                                                }
                                                                onClick={() =>
                                                                    setConfirmModal(
                                                                        {
                                                                            title: ent
                                                                                .license!
                                                                                .is_active
                                                                                ? 'Cabut Lisensi Produk?'
                                                                                : 'Aktifkan Lisensi Produk?',
                                                                            description:
                                                                                ent
                                                                                    .license!
                                                                                    .is_active
                                                                                    ? 'Pembeli tidak akan bisa menggunakan kode lisensi ini lagi.'
                                                                                    : 'Kode lisensi akan diaktifkan kembali untuk member ini.',
                                                                            confirmLabel:
                                                                                ent
                                                                                    .license!
                                                                                    .is_active
                                                                                    ? 'Ya, Cabut Lisensi'
                                                                                    : 'Ya, Aktifkan',
                                                                            variant:
                                                                                ent
                                                                                    .license!
                                                                                    .is_active
                                                                                    ? 'destructive'
                                                                                    : 'primary',
                                                                            onConfirm:
                                                                                () =>
                                                                                    handleToggleLicense(
                                                                                        ent
                                                                                            .license!
                                                                                            .id,
                                                                                        ent.id,
                                                                                    ),
                                                                        },
                                                                    )
                                                                }
                                                                className="border-border bg-card text-foreground hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50"
                                                            >
                                                                <Key className="size-3.5" />
                                                                {ent.license
                                                                    .is_active
                                                                    ? 'Cabut Lisensi'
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
                                                            setConfirmModal({
                                                                title: ent.revoked_at
                                                                    ? 'Aktifkan Hak Akses?'
                                                                    : 'Cabut Hak Akses Produk?',
                                                                description:
                                                                    ent.revoked_at
                                                                        ? `Hak akses ${ent.product?.title || 'produk ini'} akan dibuka kembali untuk member.`
                                                                        : `Member tidak akan bisa mengakses ${ent.product?.title || 'produk ini'} dan izin Google Drive akan dicabut.`,
                                                                confirmLabel:
                                                                    ent.revoked_at
                                                                        ? 'Ya, Aktifkan'
                                                                        : 'Ya, Cabut Akses',
                                                                variant:
                                                                    ent.revoked_at
                                                                        ? 'primary'
                                                                        : 'destructive',
                                                                onConfirm: () =>
                                                                    handleToggleEntitlement(
                                                                        ent.id,
                                                                    ),
                                                            })
                                                        }
                                                        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                                                            ent.revoked_at
                                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                                : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400'
                                                        }`}
                                                    >
                                                        {ent.revoked_at ? (
                                                            <>
                                                                <ShieldCheck className="size-3.5" />
                                                                Aktifkan
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShieldOff className="size-3.5" />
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

                {/* Kartu Operasional 2: Riwayat Pesanan */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-2 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <ShoppingBag className="text-muted-foreground size-4 shrink-0" />
                                Riwayat Pesanan
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Daftar transaksi yang pernah dibuat oleh member
                                ini.
                            </p>
                        </div>
                        <span className="bg-muted text-muted-foreground shrink-0 self-start rounded-lg px-2.5 py-1 text-xs font-medium sm:self-center">
                            {orders.length} Pesanan
                        </span>
                    </div>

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
                                    orders.map((ord) => {
                                        const statusMeta = ORDER_STATUS_META[
                                            ord.status
                                        ] ?? {
                                            label: ord.status,
                                            className:
                                                'bg-muted text-muted-foreground',
                                        };

                                        return (
                                            <tr key={ord.id}>
                                                <td className="text-foreground py-3.5 pr-4 font-mono text-xs font-semibold">
                                                    {ord.order_number}
                                                </td>
                                                <td className="text-foreground px-4 py-3.5 font-medium tabular-nums">
                                                    Rp{' '}
                                                    {new Intl.NumberFormat(
                                                        'id-ID',
                                                    ).format(ord.total_amount)}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span
                                                        className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ${statusMeta.className}`}
                                                    >
                                                        {statusMeta.label}
                                                    </span>
                                                </td>
                                                <td className="text-muted-foreground px-4 py-3.5 text-xs">
                                                    {formatDate(ord.created_at)}
                                                </td>
                                                <td className="py-3.5 pl-4 text-right">
                                                    <Link
                                                        href={`/admin/orders/${ord.id}`}
                                                        className="text-primary text-xs font-semibold hover:underline"
                                                    >
                                                        Lihat Pesanan &rarr;
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <ConfirmDialog
                open={confirmModal !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setConfirmModal(null);
                    }
                }}
                title={confirmModal?.title ?? ''}
                description={confirmModal?.description ?? ''}
                confirmLabel={confirmModal?.confirmLabel ?? 'Ya, Lanjutkan'}
                variant={confirmModal?.variant ?? 'destructive'}
                processing={entitlementBusyId !== null}
                onConfirm={() => {
                    const action = confirmModal?.onConfirm;
                    setConfirmModal(null);
                    action?.();
                }}
            />
        </AdminLayout>
    );
}
