import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Search, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import admin from '@/routes/admin';

export default function CategoriesIndex({
    categories,
    filters = {},
}: {
    categories: any;
    filters?: { search?: string; status?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');

    const applyFilters = (nextSearch: string, nextStatus: string) => {
        router.get(
            admin.categories.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextStatus ? { status: nextStatus } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters(search, status);
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('');
        applyFilters('', '');
    };

    const [pendingDelete, setPendingDelete] = useState<{
        id: number;
        name: string;
    } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const executeDelete = () => {
        if (!pendingDelete) return;
        router.delete(`/admin/categories/${pendingDelete.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setPendingDelete(null);
            },
        });
    };

    const hasActiveFilters = Boolean(filters.search || filters.status);

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Kategori', href: admin.categories.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Kelola Kategori | Admin" />

            <PageHeader
                title="Daftar Kategori"
                description="Kelola kategori produk dan artikel Anda."
            >
                <Link
                    href="/admin/categories/create"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Tambah Kategori
                </Link>
            </PageHeader>

            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                >
                    <div className="relative flex-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama atau link kategori..."
                            aria-label="Cari kategori"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <AppSelect
                            value={status}
                            onChange={(next) => {
                                setStatus(next);
                                applyFilters(search, next);
                            }}
                            aria-label="Filter status kategori"
                            tone="muted"
                            className="w-full sm:w-40"
                            options={[
                                { value: '', label: 'Semua Status' },
                                { value: 'active', label: 'Aktif' },
                                { value: 'inactive', label: 'Nonaktif' },
                            ]}
                        />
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
                <div className="overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm">
                        <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs uppercase">
                            <tr>
                                <th className="px-6 py-4 font-medium">
                                    Nama Kategori
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Link Kategori
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Status
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Konten Terkait
                                </th>
                                <th className="px-6 py-4 text-right font-medium">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="text-muted-foreground px-6 py-8 text-center"
                                    >
                                        {hasActiveFilters
                                            ? 'Tidak ada kategori yang sesuai filter.'
                                            : 'Belum ada kategori.'}
                                    </td>
                                </tr>
                            ) : (
                                categories.data.map((category: any) => (
                                    <tr
                                        key={category.id}
                                        className="border-border/70 hover:bg-accent border-b transition-colors last:border-0"
                                    >
                                        <td className="text-foreground px-6 py-4 font-medium">
                                            {category.name}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-xs">
                                            {category.slug}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    category.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                {category.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="bg-muted text-foreground/90 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-zinc-500/20">
                                                    {category.products_count ??
                                                        0}{' '}
                                                    Produk
                                                </span>
                                                {(category.articles_count ??
                                                    0) > 0 && (
                                                    <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
                                                        {
                                                            category.articles_count
                                                        }{' '}
                                                        Artikel
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link
                                                    href={`/admin/categories/${category.id}/edit`}
                                                    title="Edit Kategori"
                                                    aria-label={`Edit ${category.name}`}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    title="Hapus Kategori"
                                                    aria-label={`Hapus ${category.name}`}
                                                    onClick={() =>
                                                        setPendingDelete({
                                                            id: category.id,
                                                            name: category.name,
                                                        })
                                                    }
                                                    className="cursor-pointer rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {categories.links && categories.links.length > 3 && (
                    <div className="border-border border-t p-4">
                        <AdminPagination
                            links={categories.links}
                            className="flex flex-wrap items-center justify-center gap-1 text-sm"
                        />
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDelete(null);
                }}
                title="Hapus Kategori?"
                description={
                    pendingDelete
                        ? `Kategori "${pendingDelete.name}" akan dihapus. Kategori yang masih memuat produk atau artikel tidak dapat dihapus.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
