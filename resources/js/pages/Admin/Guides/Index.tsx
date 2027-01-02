import { Head, Link, router } from '@inertiajs/react';
import {
    BookOpen,
    Copy,
    Edit,
    Eye,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';

export default function GuidesIndex({
    guides,
    filters = {},
}: {
    guides: any;
    filters?: { search?: string; scope?: string; status?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [scope, setScope] = useState(filters.scope || '');
    const [status, setStatus] = useState(filters.status || '');

    const applyFilters = (
        nextSearch = search,
        nextScope = scope,
        nextStatus = status,
    ) => {
        router.get(
            admin.guides.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextScope ? { scope: nextScope } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const resetFilters = () => {
        setSearch('');
        setScope('');
        setStatus('');
        router.get(
            admin.guides.index(),
            {},
            { preserveState: true, replace: true },
        );
    };

    const [pendingDelete, setPendingDelete] = useState<any>(null);
    const [deleting, setDeleting] = useState(false);

    const executeDelete = () => {
        if (!pendingDelete) return;
        router.delete(admin.guides.destroy.url(pendingDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setPendingDelete(null);
            },
        });
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.scope || filters.status,
    );

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Panduan Produk', href: admin.guides.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Panduan Produk | Admin" />

            <PageHeader
                title="Panduan Produk"
                description="Kelola panduan aktivasi dan langkah penggunaan di Miguna yang bisa dipakai ulang di berbagai produk."
            >
                <Link
                    href={admin.guides.create()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Buat Panduan
                </Link>
            </PageHeader>

            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-stretch gap-3 lg:flex-row lg:flex-wrap lg:items-center"
                >
                    <div className="relative min-w-0 flex-1 lg:min-w-[220px]">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau link panduan..."
                            aria-label="Cari panduan"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <AppSelect
                        value={scope}
                        onChange={(val) => {
                            setScope(val);
                            applyFilters(search, val, status);
                        }}
                        aria-label="Filter cakupan panduan"
                        tone="muted"
                        className="w-full lg:w-52"
                        options={[
                            { value: '', label: 'Semua Cakupan' },
                            {
                                value: 'global',
                                label: 'Global (Banyak Produk)',
                            },
                            { value: 'product', label: 'Khusus Produk' },
                        ]}
                    />
                    <AppSelect
                        value={status}
                        onChange={(val) => {
                            setStatus(val);
                            applyFilters(search, scope, val);
                        }}
                        aria-label="Filter status panduan"
                        tone="muted"
                        className="w-full lg:w-40"
                        options={[
                            { value: '', label: 'Semua Status' },
                            { value: 'published', label: 'Terbit' },
                            { value: 'draft', label: 'Draft' },
                        ]}
                    />
                    <div className="flex items-center gap-2">
                        <button
                            type="submit"
                            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                        >
                            <Search className="size-3.5" />
                            <span>Cari</span>
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="border-border text-muted-foreground hover:bg-accent inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                            >
                                <X className="size-3.5" />
                                Reset
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                <div className="no-scrollbar overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm">
                        <thead className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase">
                            <tr>
                                <th className="px-4 py-3.5">Panduan</th>
                                <th className="px-4 py-3.5">Berlaku Untuk</th>
                                <th className="px-4 py-3.5">Dipakai</th>
                                <th className="px-4 py-3.5">Status</th>
                                <th className="px-4 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {guides.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-16 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-2xl text-zinc-400">
                                                <BookOpen className="size-6" />
                                            </div>
                                            <p className="text-foreground text-base font-medium">
                                                Belum ada panduan produk
                                            </p>
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Buat panduan aktivasi atau
                                                langkah penggunaan untuk
                                                dipasang ke varian produk.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                guides.data.map((guide: any) => (
                                    <tr
                                        key={guide.id}
                                        className="hover:bg-accent transition-colors"
                                    >
                                        <td className="min-w-[240px] px-4 py-3.5">
                                            <div className="text-foreground font-medium">
                                                {guide.title}
                                            </div>
                                            <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                                                <code className="font-mono">
                                                    /{guide.slug}
                                                </code>
                                                {guide.version_label && (
                                                    <span className="bg-muted rounded px-1.5 py-0.5 font-mono text-[10px]">
                                                        {guide.version_label}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            {guide.scope === 'global' ? (
                                                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                                                    Global
                                                </span>
                                            ) : (
                                                <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                    Produk
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-foreground px-4 py-3.5 font-medium whitespace-nowrap tabular-nums">
                                            {guide.deliverables_count ?? 0}{' '}
                                            varian
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            {guide.is_published ? (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                    <span className="size-1.5 rounded-full bg-emerald-500" />
                                                    Terbit
                                                </span>
                                            ) : (
                                                <span className="bg-muted text-muted-foreground inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                    <span className="size-1.5 rounded-full bg-zinc-400" />
                                                    Draft
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1">
                                                <a
                                                    href={admin.guides.preview.url(
                                                        guide.id,
                                                    )}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title="Preview"
                                                    aria-label={`Preview ${guide.title}`}
                                                    className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border shadow-2xs transition-colors"
                                                >
                                                    <Eye className="size-4" />
                                                </a>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.post(
                                                            admin.guides.duplicate.url(
                                                                guide.id,
                                                            ),
                                                        )
                                                    }
                                                    title="Duplikat sebagai Draft"
                                                    aria-label={`Duplikat ${guide.title}`}
                                                    className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border shadow-2xs transition-colors"
                                                >
                                                    <Copy className="size-4" />
                                                </button>
                                                <Link
                                                    href={admin.guides.edit(
                                                        guide.id,
                                                    )}
                                                    title="Edit Panduan"
                                                    aria-label={`Edit ${guide.title}`}
                                                    className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex size-8 items-center justify-center rounded-lg border shadow-2xs transition-colors"
                                                >
                                                    <Edit className="size-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPendingDelete(guide)
                                                    }
                                                    title="Hapus Panduan"
                                                    aria-label={`Hapus ${guide.title}`}
                                                    className="border-border bg-muted/40 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border text-rose-600 shadow-2xs transition-colors hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {guides.total > 0 && (
                    <div className="border-border bg-muted/40 flex flex-col gap-3 border-t px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-muted-foreground text-xs">
                            Menampilkan{' '}
                            <span className="text-foreground font-medium">
                                {guides.from ?? 0}
                            </span>{' '}
                            sampai{' '}
                            <span className="text-foreground font-medium">
                                {guides.to ?? 0}
                            </span>{' '}
                            dari{' '}
                            <span className="text-foreground font-medium">
                                {guides.total}
                            </span>{' '}
                            panduan
                        </span>
                        <AdminPagination
                            links={guides.links}
                            linkClassName="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
                            disabledClassName="cursor-not-allowed rounded-lg px-2.5 py-1 text-xs text-zinc-300 dark:text-zinc-600"
                            className="flex flex-wrap items-center gap-1"
                        />
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDelete(null);
                }}
                title="Hapus Panduan Produk?"
                description={
                    pendingDelete
                        ? `Panduan "${pendingDelete.title}" akan dihapus permanen dan tidak lagi tampil di varian produk terkait.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
