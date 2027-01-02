import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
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
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { AppSelect } from '@/components/ui/app-select';
import { Input } from '@/components/ui/input';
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
    platforms: Record<string, string>;
    canFinance: boolean;
};

export default function ShareLinksIndex({
    links,
    stats,
    filters,
    platforms,
    canFinance,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [platform, setPlatform] = useState(filters.platform || '');
    const [status, setStatus] = useState(filters.status || '');
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [linkToDelete, setLinkToDelete] = useState<ShareLinkRow | null>(null);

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
        { title: 'Link Promosi', href: '/admin/share-links' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Link Promosi | Admin" />

            <PageHeader
                title="Link Promosi"
                description="Kelola link promosi lalu pantau klik dan penjualannya."
            >
                <Button variant="primary" asChild>
                    <Link href="/admin/share-links/create">
                        <Plus className="size-4" />
                        Buat Link Promosi
                    </Link>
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
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
                >
                    <div className="relative min-w-0 sm:col-span-2 lg:col-span-5">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama link, akhiran link, atau label kampanye..."
                            className="pl-9"
                        />
                    </div>
                    <div className="min-w-0 lg:col-span-3">
                        <AppSelect
                            value={platform}
                            onChange={(val) => {
                                setPlatform(val);
                                applyFilters({ platform: val });
                            }}
                            aria-label="Filter platform"
                            options={[
                                { value: '', label: 'Semua Platform' },
                                ...Object.entries(platforms).map(
                                    ([key, label]) => ({
                                        value: key,
                                        label,
                                    }),
                                ),
                            ]}
                        />
                    </div>
                    <div className="min-w-0 lg:col-span-2">
                        <AppSelect
                            value={status}
                            onChange={(val) => {
                                setStatus(val);
                                applyFilters({ status: val });
                            }}
                            aria-label="Filter status link"
                            options={[
                                { value: '', label: 'Semua Status' },
                                { value: 'active', label: 'Aktif' },
                                { value: 'inactive', label: 'Nonaktif' },
                            ]}
                        />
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
                                <th className="px-5 py-3.5">Dibagikan di</th>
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
                                        Belum ada Link Promosi. Klik tombol Buat
                                        Link Promosi untuk mulai melacak sumber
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
                                                    ? ` · Kampanye: ${row.promo_name}`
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
                                                <Link
                                                    href={`/admin/share-links/${row.id}/edit`}
                                                    title="Edit Link Promosi"
                                                    aria-label={`Edit ${row.name}`}
                                                    className="border-border bg-muted/40 text-foreground/80 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border transition-colors"
                                                >
                                                    <Edit className="size-3.5" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setLinkToDelete(row)
                                                    }
                                                    title="Hapus Link Promosi"
                                                    aria-label={`Hapus ${row.name}`}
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

            <Dialog
                open={linkToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setLinkToDelete(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Link Promosi?</DialogTitle>
                        <DialogDescription>
                            Link{' '}
                            <span className="text-foreground font-mono font-semibold">
                                /go/{linkToDelete?.code}
                            </span>{' '}
                            akan dihapus dan tidak lagi mengarahkan pengunjung.
                            Riwayat pesanan yang sudah tercatat tetap aman.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-2">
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
                            Ya, Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}
