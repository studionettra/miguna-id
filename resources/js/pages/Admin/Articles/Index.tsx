import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Plus,
    Edit,
    ExternalLink,
    Link2,
    Trash2,
    Search,
    X,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import admin from '@/routes/admin';

export default function ArticlesIndex({
    articles,
    categories = [],
    filters = {},
}: {
    articles: any;
    categories?: Array<{ id: number; name: string }>;
    filters?: { search?: string; category_id?: string; status?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [status, setStatus] = useState(filters.status || '');

    const applyFilters = (
        nextSearch = search,
        nextCategoryId = categoryId,
        nextStatus = status,
    ) => {
        router.get(
            admin.articles.index(),
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextCategoryId ? { category_id: nextCategoryId } : {}),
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
        setCategoryId('');
        setStatus('');
        router.get(
            admin.articles.index(),
            {},
            { preserveState: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.category_id || filters.status,
    );
    const [pendingDelete, setPendingDelete] = useState<{
        id: number;
        title: string;
    } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const executeDelete = () => {
        if (!pendingDelete) return;
        router.delete(`/admin/articles/${pendingDelete.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setPendingDelete(null);
            },
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Artikel', href: admin.articles.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Kelola Artikel | Admin" />

            <PageHeader
                title="Daftar Artikel"
                description="Kelola artikel dan tulisan blog Anda di sini."
            >
                <Link
                    href="/admin/articles/create"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Tambah Artikel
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
                            placeholder="Cari judul atau link artikel..."
                            aria-label="Cari artikel"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <AppSelect
                        value={categoryId}
                        onChange={(val) => {
                            setCategoryId(val);
                            applyFilters(search, val, status);
                        }}
                        aria-label="Filter kategori artikel"
                        tone="muted"
                        searchable="auto"
                        searchPlaceholder="Cari kategori..."
                        className="w-full lg:w-48"
                        options={[
                            { value: '', label: 'Semua Kategori' },
                            ...categories.map((cat) => ({
                                value: String(cat.id),
                                label: cat.name,
                            })),
                        ]}
                    />
                    <AppSelect
                        value={status}
                        onChange={(val) => {
                            setStatus(val);
                            applyFilters(search, categoryId, val);
                        }}
                        aria-label="Filter status artikel"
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
                <div className="overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm">
                        <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs uppercase">
                            <tr>
                                <th className="px-6 py-4 font-medium">Judul</th>
                                <th className="px-6 py-4 font-medium">
                                    Kategori
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Status
                                </th>
                                <th className="px-6 py-4 text-right font-medium">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {articles.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="text-muted-foreground px-6 py-8 text-center"
                                    >
                                        Belum ada artikel.
                                    </td>
                                </tr>
                            ) : (
                                articles.data.map((article: any) => (
                                    <tr
                                        key={article.id}
                                        className="border-border/70 hover:bg-accent border-b transition-colors last:border-0"
                                    >
                                        <td className="text-foreground px-6 py-4 font-medium">
                                            {article.title}
                                        </td>
                                        <td className="px-6 py-4">
                                            {article.category?.name || '-'}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${article.is_published ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-muted text-foreground/90 ring-1 ring-zinc-500/20 '}`}
                                            >
                                                {article.is_published
                                                    ? 'Terbit'
                                                    : 'Draft'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link
                                                    href={`/admin/share-links/create?target_type=article&target_id=${article.id}`}
                                                    title="Buat Link Promosi"
                                                    aria-label={`Buat Link Promosi ${article.title}`}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                                >
                                                    <Link2 className="h-4 w-4" />
                                                </Link>
                                                {article.is_published && (
                                                    <a
                                                        href={`/articles/${article.slug}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="Lihat di Blog"
                                                        aria-label={`Lihat artikel ${article.title}`}
                                                        className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                                    >
                                                        <ExternalLink className="h-4 w-4" />
                                                    </a>
                                                )}
                                                <Link
                                                    href={`/admin/articles/${article.id}/edit`}
                                                    title="Edit Artikel"
                                                    aria-label={`Edit ${article.title}`}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPendingDelete({
                                                            id: article.id,
                                                            title: article.title,
                                                        })
                                                    }
                                                    className="cursor-pointer rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                                    title="Hapus Artikel"
                                                    aria-label={`Hapus ${article.title}`}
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
                {/* Minimalist Pagination */}
                {articles.links && articles.links.length > 3 && (
                    <div className="border-border border-t p-4">
                        <AdminPagination
                            links={articles.links}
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
                title="Hapus Artikel?"
                description={
                    pendingDelete
                        ? `Artikel "${pendingDelete.title}" akan dihapus permanen.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
