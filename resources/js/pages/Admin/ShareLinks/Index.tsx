import { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Check,
    Copy,
    Edit,
    ExternalLink,
    Link2,
    MousePointerClick,
    Plus,
    Power,
    Search,
    ShoppingBag,
    Trash2,
    X,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import admin from '@/routes/admin';

type ShareLinkRow = {
    id: number;
    code: string;
    short_url: string;
    name: string;
    target_type: string;
    target_type_label: string;
    target_id: number | null;
    target_url: string;
    destination_url: string;
    platform: string;
    platform_label: string;
    placement: string;
    placement_label: string;
    promo_name: string | null;
    clicks_count: number;
    unique_clicks_count: number;
    paid_orders_count: number;
    paid_revenue: number | null;
    is_active: boolean;
    created_at: string | null;
};

type OptionItem = {
    id: number;
    title: string;
    slug: string;
};

type Props = {
    links: {
        data: ShareLinkRow[];
        links: Array<{ url: string | null; label: string; active: boolean }>;
        from: number | null;
        to: number | null;
        total: number;
    };
    stats: {
        total_links: number;
        active_links: number;
        total_clicks: number;
        paid_orders: number;
    };
    filters: {
        search: string;
        platform: string;
        status: string;
    };
    options: {
        platforms: Record<string, string>;
        placements: Record<string, string>;
        target_types: Record<string, string>;
        products: OptionItem[];
        articles: OptionItem[];
    };
    canFinance: boolean;
    prefill: {
        target_type: string;
        target_id: number | null;
    } | null;
    baseGoUrl: string;
};

const DEFAULT_PLACEMENT_BY_PLATFORM: Record<string, string> = {
    whatsapp: 'grup_wa',
    instagram: 'bio',
    tiktok: 'postingan',
    threads: 'postingan',
    facebook: 'postingan',
    youtube: 'postingan',
    telegram: 'postingan',
    email: 'newsletter',
    x: 'postingan',
    other: 'other',
};

function slugifyCodePreview(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
}

export default function ShareLinksIndex({
    links,
    stats,
    filters,
    options,
    canFinance,
    prefill,
    baseGoUrl,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [platform, setPlatform] = useState(filters.platform || '');
    const [status, setStatus] = useState(filters.status || '');
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingLink, setEditingLink] = useState<ShareLinkRow | null>(null);
    const [linkToDelete, setLinkToDelete] = useState<ShareLinkRow | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            name: '',
            code: '',
            target_type: 'product',
            target_id: '' as string | number,
            target_url: '',
            platform: 'whatsapp',
            placement: 'grup_wa',
            promo_name: '',
            is_active: true,
        });

    useEffect(() => {
        if (!prefill) {
            return;
        }

        const matchedProduct =
            prefill.target_type === 'product'
                ? options.products.find((p) => p.id === prefill.target_id)
                : null;
        const matchedArticle =
            prefill.target_type === 'article'
                ? options.articles.find((a) => a.id === prefill.target_id)
                : null;

        setEditingLink(null);
        clearErrors();
        setData({
            name: matchedProduct
                ? `Share ${matchedProduct.title}`.slice(0, 160)
                : matchedArticle
                  ? `Share ${matchedArticle.title}`.slice(0, 160)
                  : '',
            code: '',
            target_type: prefill.target_type,
            target_id: prefill.target_id ?? '',
            target_url: '',
            platform: 'whatsapp',
            placement: 'grup_wa',
            promo_name: '',
            is_active: true,
        });
        setModalOpen(true);
    }, [prefill]);

    useEffect(() => {
        if (!modalOpen && !linkToDelete) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') {
                return;
            }
            if (linkToDelete) {
                setLinkToDelete(null);
            } else if (modalOpen && !processing) {
                setModalOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [modalOpen, linkToDelete, processing]);

    const handlePlatformChange = (nextPlatform: string) => {
        const suggestedPlacement =
            DEFAULT_PLACEMENT_BY_PLATFORM[nextPlatform] ?? 'other';
        setData((prev) => ({
            ...prev,
            platform: nextPlatform,
            placement:
                suggestedPlacement in options.placements
                    ? suggestedPlacement
                    : prev.placement,
        }));
    };

    const previewCode =
        data.code.trim() ||
        slugifyCodePreview(
            data.name.trim() ? `${data.platform}-${data.name}` : '',
        ) ||
        'otomatis';

    const formatNumber = (value: number) =>
        new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(
            value,
        );

    const formatRupiah = (value: number) =>
        `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value)}`;

    const applyFilters = (next: Partial<typeof filters>) => {
        const params: Record<string, string> = {};
        const merged = {
            search: next.search ?? search,
            platform: next.platform ?? platform,
            status: next.status ?? status,
        };
        if (merged.search.trim()) params.search = merged.search.trim();
        if (merged.platform) params.platform = merged.platform;
        if (merged.status) params.status = merged.status;
        router.get('/admin/share-links', params, {
            preserveState: true,
            replace: true,
        });
    };

    const openCreateModal = () => {
        setEditingLink(null);
        clearErrors();
        reset();
        setData({
            name: '',
            code: '',
            target_type: 'products',
            target_id: '',
            target_url: '',
            platform: 'whatsapp',
            placement: 'grup_wa',
            promo_name: '',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (row: ShareLinkRow) => {
        setEditingLink(row);
        clearErrors();
        setData({
            name: row.name,
            code: row.code,
            target_type: row.target_type,
            target_id: row.target_id ?? '',
            target_url: row.target_type === 'custom' ? row.target_url : '',
            platform: row.platform,
            placement: row.placement,
            promo_name: row.promo_name ?? '',
            is_active: row.is_active,
        });
        setModalOpen(true);
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();

        const onSuccess = () => {
            setModalOpen(false);
            setEditingLink(null);
            reset();
        };

        if (editingLink) {
            put(`/admin/share-links/${editingLink.id}`, {
                preserveScroll: true,
                onSuccess,
            });
            return;
        }

        post('/admin/share-links', {
            preserveScroll: true,
            onSuccess,
        });
    };

    const handleCopy = (row: ShareLinkRow) => {
        if (
            typeof navigator === 'undefined' ||
            !navigator.clipboard?.writeText
        ) {
            return;
        }
        void navigator.clipboard.writeText(row.short_url).then(() => {
            setCopiedId(row.id);
            window.setTimeout(() => setCopiedId(null), 1800);
        });
    };

    const handleToggle = (row: ShareLinkRow) => {
        router.patch(
            `/admin/share-links/${row.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = () => {
        if (!linkToDelete) return;
        router.delete(`/admin/share-links/${linkToDelete.id}`, {
            preserveScroll: true,
            onFinish: () => setLinkToDelete(null),
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Link Share', href: '/admin/share-links' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Link Share | Admin" />

            <PageHeader
                title="Link Share"
                description="Buat link pendek untuk dibagikan ke WhatsApp dan media sosial agar jumlah klik dan penjualan tercatat rapi."
            >
                <Button
                    type="button"
                    variant="primary"
                    onClick={openCreateModal}
                >
                    <Plus className="size-4" />
                    Buat Link Share
                </Button>
            </PageHeader>

            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                    <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                        <Link2 className="size-4" />
                        Total Link
                    </div>
                    <p className="text-foreground mt-2 text-2xl font-bold">
                        {formatNumber(stats.total_links)}
                    </p>
                </div>
                <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                    <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                        <Power className="size-4" />
                        Link Aktif
                    </div>
                    <p className="text-foreground mt-2 text-2xl font-bold">
                        {formatNumber(stats.active_links)}
                    </p>
                </div>
                <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                    <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                        <MousePointerClick className="size-4" />
                        Total Klik
                    </div>
                    <p className="text-foreground mt-2 text-2xl font-bold">
                        {formatNumber(stats.total_clicks)}
                    </p>
                </div>
                <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                    <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                        <ShoppingBag className="size-4" />
                        Pesanan Lunas
                    </div>
                    <p className="text-foreground mt-2 text-2xl font-bold">
                        {formatNumber(stats.paid_orders)}
                    </p>
                </div>
            </div>

            <div className="border-border bg-card mb-6 rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters({ search });
                    }}
                    className="grid grid-cols-1 gap-3 md:grid-cols-12"
                >
                    <div className="relative md:col-span-5">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama link, kode, atau label kegiatan..."
                            className="pl-9"
                        />
                    </div>
                    <div className="md:col-span-3">
                        <NativeSelect
                            value={platform}
                            onChange={(e) => {
                                setPlatform(e.target.value);
                                applyFilters({ platform: e.target.value });
                            }}
                        >
                            <option value="">Semua Platform</option>
                            {Object.entries(options.platforms).map(
                                ([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </NativeSelect>
                    </div>
                    <div className="md:col-span-2">
                        <NativeSelect
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                applyFilters({ status: e.target.value });
                            }}
                        >
                            <option value="">Semua Status</option>
                            <option value="active">Aktif</option>
                            <option value="inactive">Nonaktif</option>
                        </NativeSelect>
                    </div>
                    <div className="flex gap-2 md:col-span-2">
                        <Button
                            type="submit"
                            variant="secondary"
                            className="w-full"
                        >
                            Cari
                        </Button>
                        {(search || platform || status) && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setSearch('');
                                    setPlatform('');
                                    setStatus('');
                                    router.get('/admin/share-links');
                                }}
                                title="Reset filter"
                            >
                                <X className="size-4" />
                            </Button>
                        )}
                    </div>
                </form>
            </div>

            <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs font-semibold uppercase">
                            <tr>
                                <th className="px-5 py-3.5">Nama &amp; Link</th>
                                <th className="px-5 py-3.5">Platform</th>
                                <th className="px-5 py-3.5">Lokasi Sebar</th>
                                <th className="px-5 py-3.5 text-right">Klik</th>
                                <th className="px-5 py-3.5 text-right">
                                    Pesanan
                                </th>
                                {canFinance && (
                                    <th className="px-5 py-3.5 text-right">
                                        Omzet
                                    </th>
                                )}
                                <th className="px-5 py-3.5 text-center">
                                    Status
                                </th>
                                <th className="px-5 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {links.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={canFinance ? 8 : 7}
                                        className="text-muted-foreground px-5 py-12 text-center text-sm"
                                    >
                                        Belum ada Link Share. Klik tombol Buat
                                        Link Share untuk mulai melacak sumber
                                        kunjungan.
                                    </td>
                                </tr>
                            ) : (
                                links.data.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="hover:bg-muted/20 transition-colors"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="text-foreground font-semibold">
                                                {row.name}
                                            </div>
                                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                <code className="bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-xs">
                                                    /go/{row.code}
                                                </code>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopy(row)
                                                    }
                                                    className="text-muted-foreground hover:text-foreground inline-flex cursor-pointer items-center gap-1 text-xs font-medium"
                                                    title="Salin Link"
                                                >
                                                    {copiedId === row.id ? (
                                                        <>
                                                            <Check className="size-3.5 text-emerald-600" />
                                                            <span className="text-emerald-600">
                                                                Tersalin
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="size-3.5" />
                                                            <span>Salin</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                            <div className="text-muted-foreground mt-1 text-xs">
                                                Tujuan: {row.target_type_label}
                                                {row.promo_name
                                                    ? ` · Kegiatan: ${row.promo_name}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 whitespace-nowrap">
                                            <span className="bg-muted text-foreground inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                {row.platform_label}
                                            </span>
                                        </td>
                                        <td className="text-muted-foreground px-5 py-4 text-xs whitespace-nowrap">
                                            {row.placement_label}
                                        </td>
                                        <td className="px-5 py-4 text-right whitespace-nowrap">
                                            <div className="text-foreground font-semibold">
                                                {formatNumber(row.clicks_count)}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {formatNumber(
                                                    row.unique_clicks_count,
                                                )}{' '}
                                                unik
                                            </div>
                                        </td>
                                        <td className="text-foreground px-5 py-4 text-right font-semibold whitespace-nowrap">
                                            {formatNumber(
                                                row.paid_orders_count,
                                            )}
                                        </td>
                                        {canFinance && (
                                            <td className="text-foreground px-5 py-4 text-right font-semibold whitespace-nowrap">
                                                {formatRupiah(
                                                    row.paid_revenue ?? 0,
                                                )}
                                            </td>
                                        )}
                                        <td className="px-5 py-4 text-center whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleToggle(row)
                                                }
                                                className={`inline-flex cursor-pointer items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                                                    row.is_active
                                                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
                                                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                                }`}
                                            >
                                                {row.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </button>
                                        </td>
                                        <td className="px-5 py-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <a
                                                    href={row.destination_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title="Buka Tujuan"
                                                    className="border-border bg-muted/40 text-foreground/80 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border transition-colors"
                                                >
                                                    <ExternalLink className="size-3.5" />
                                                </a>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditModal(row)
                                                    }
                                                    title="Edit Link"
                                                    className="border-border bg-muted/40 text-foreground/80 hover:bg-accent inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
                                                >
                                                    <Edit className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setLinkToDelete(row)
                                                    }
                                                    title="Hapus Link"
                                                    className="border-border bg-muted/40 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {links.total > 0 && (
                    <div className="border-border border-t px-5 py-3">
                        <AdminPagination links={links.links} />
                    </div>
                )}
            </div>

            {modalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="share-link-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !processing) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="border-border bg-card flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border shadow-xl">
                        <div className="border-border/70 flex shrink-0 items-center justify-between border-b px-6 py-4">
                            <div>
                                <h2
                                    id="share-link-modal-title"
                                    className="text-foreground text-base font-semibold"
                                >
                                    {editingLink
                                        ? 'Edit Link Share'
                                        : 'Buat Link Share'}
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Pilih halaman tujuan dan saluran sebar untuk
                                    melacak klik serta penjualan.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                disabled={processing}
                                aria-label="Tutup"
                                className="text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer rounded-lg p-1.5 transition-colors disabled:opacity-50"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={submitForm}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="space-y-5 overflow-y-auto px-6 py-5">
                                {/* Bagian 1: Tujuan Link */}
                                <div className="space-y-3.5">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="sl_target_type">
                                            Tujuan Link *
                                        </Label>
                                        <NativeSelect
                                            id="sl_target_type"
                                            value={data.target_type}
                                            onChange={(e) =>
                                                setData((prev) => ({
                                                    ...prev,
                                                    target_type: e.target.value,
                                                    target_id: '',
                                                }))
                                            }
                                        >
                                            {Object.entries(
                                                options.target_types,
                                            ).map(([key, label]) => (
                                                <option key={key} value={key}>
                                                    {label}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <InputError
                                            message={errors.target_type}
                                        />
                                    </div>

                                    {data.target_type === 'product' && (
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="sl_product">
                                                Pilih Produk *
                                            </Label>
                                            <NativeSelect
                                                id="sl_product"
                                                value={String(data.target_id)}
                                                onChange={(e) =>
                                                    setData(
                                                        'target_id',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Pilih produk
                                                </option>
                                                {options.products.map(
                                                    (product) => (
                                                        <option
                                                            key={product.id}
                                                            value={product.id}
                                                        >
                                                            {product.title}
                                                        </option>
                                                    ),
                                                )}
                                            </NativeSelect>
                                            <InputError
                                                message={errors.target_id}
                                            />
                                        </div>
                                    )}

                                    {data.target_type === 'article' && (
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="sl_article">
                                                Pilih Artikel *
                                            </Label>
                                            <NativeSelect
                                                id="sl_article"
                                                value={String(data.target_id)}
                                                onChange={(e) =>
                                                    setData(
                                                        'target_id',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Pilih artikel
                                                </option>
                                                {options.articles.map(
                                                    (article) => (
                                                        <option
                                                            key={article.id}
                                                            value={article.id}
                                                        >
                                                            {article.title}
                                                        </option>
                                                    ),
                                                )}
                                            </NativeSelect>
                                            <InputError
                                                message={errors.target_id}
                                            />
                                        </div>
                                    )}

                                    {data.target_type === 'custom' && (
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="sl_target_url">
                                                Link Tujuan *
                                            </Label>
                                            <Input
                                                id="sl_target_url"
                                                value={data.target_url}
                                                onChange={(e) =>
                                                    setData(
                                                        'target_url',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="/products atau https://miguna.id/..."
                                                required
                                            />
                                            <p className="text-muted-foreground text-xs">
                                                Gunakan link halaman di dalam
                                                toko Miguna.
                                            </p>
                                            <InputError
                                                message={errors.target_url}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Bagian 2: Saluran Sebar */}
                                <div className="border-border/70 grid grid-cols-1 items-start gap-4 border-t pt-4 sm:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="sl_platform">
                                            Platform *
                                        </Label>
                                        <NativeSelect
                                            id="sl_platform"
                                            value={data.platform}
                                            onChange={(e) =>
                                                handlePlatformChange(
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {Object.entries(
                                                options.platforms,
                                            ).map(([key, label]) => (
                                                <option key={key} value={key}>
                                                    {label}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <InputError message={errors.platform} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="sl_placement">
                                            Lokasi Sebar *
                                        </Label>
                                        <NativeSelect
                                            id="sl_placement"
                                            value={data.placement}
                                            onChange={(e) =>
                                                setData(
                                                    'placement',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {Object.entries(
                                                options.placements,
                                            ).map(([key, label]) => (
                                                <option key={key} value={key}>
                                                    {label}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <InputError
                                            message={errors.placement}
                                        />
                                    </div>
                                </div>

                                {/* Bagian 3: Identitas & Link Pendek */}
                                <div className="border-border/70 space-y-4 border-t pt-4">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="sl_name">
                                            Nama Link *
                                        </Label>
                                        <Input
                                            id="sl_name"
                                            value={data.name}
                                            onChange={(e) =>
                                                setData('name', e.target.value)
                                            }
                                            placeholder="Contoh: MotoCare di Grup WA Bengkel"
                                            required
                                        />
                                        <InputError message={errors.name} />
                                    </div>

                                    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="sl_code">
                                                Kode Link
                                            </Label>
                                            <Input
                                                id="sl_code"
                                                value={data.code}
                                                onChange={(e) =>
                                                    setData(
                                                        'code',
                                                        e.target.value.toLowerCase(),
                                                    )
                                                }
                                                placeholder="wa-motor"
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Kosongkan agar dibuat otomatis
                                                dari nama link.
                                            </p>
                                            <InputError message={errors.code} />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label htmlFor="sl_promo">
                                                Label Kegiatan
                                            </Label>
                                            <Input
                                                id="sl_promo"
                                                value={data.promo_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'promo_name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="rilis-januari"
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Untuk mengelompokkan link
                                                bertema sama di laporan. Tidak
                                                terkait kupon atau pesan promo.
                                            </p>
                                            <InputError
                                                message={errors.promo_name}
                                            />
                                        </div>
                                    </div>

                                    <div className="border-border bg-muted/40 rounded-xl border px-3.5 py-2.5">
                                        <p className="text-muted-foreground text-[11px] font-medium">
                                            Preview Link Pendek
                                        </p>
                                        <p className="text-foreground mt-0.5 truncate font-mono text-xs font-semibold">
                                            {baseGoUrl}
                                            {previewCode}
                                        </p>
                                    </div>

                                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(data.is_active)}
                                            onChange={(e) =>
                                                setData(
                                                    'is_active',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary size-4 rounded"
                                        />
                                        <span>Aktifkan link ini</span>
                                    </label>
                                </div>
                            </div>

                            <div className="border-border/70 bg-muted/20 flex shrink-0 justify-end gap-2 border-t px-6 py-3.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setModalOpen(false)}
                                    disabled={processing}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={processing}
                                >
                                    {processing
                                        ? 'Menyimpan...'
                                        : editingLink
                                          ? 'Simpan Perubahan'
                                          : 'Buat Link'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {linkToDelete && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setLinkToDelete(null);
                        }
                    }}
                >
                    <div className="border-border bg-card w-full max-w-sm rounded-2xl border p-6 shadow-xl">
                        <h3 className="text-foreground text-base font-semibold">
                            Hapus Link Share?
                        </h3>
                        <p className="text-muted-foreground mt-2 text-sm">
                            Link <strong>/go/{linkToDelete.code}</strong> tidak
                            akan bisa diakses lagi. Riwayat pesanan lama tetap
                            tersimpan.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setLinkToDelete(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={handleDelete}
                            >
                                Hapus
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
