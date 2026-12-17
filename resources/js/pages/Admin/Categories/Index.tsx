import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Search, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import admin from '@/routes/admin';

export default function CategoriesIndex({
    categories,
    filters = {},
}: {
    categories: any;
    filters?: { search?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            admin.categories.index(),
            search.trim() ? { search: search.trim() } : {},
            { preserveState: true, replace: true },
        );
    };

    const resetFilters = () => {
        setSearch('');
        router.get(
            admin.categories.index(),
            {},
            { preserveState: true, replace: true },
        );
    };
    const handleDelete = (id: number) => {
        if (
            confirm(
                'Apakah Anda yakin ingin menghapus kategori ini? Semua produk di dalamnya mungkin akan kehilangan referensi kategori.',
            )
        ) {
            router.delete(`/admin/categories/${id}`);
        }
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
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
                            placeholder="Cari nama atau slug kategori..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="submit"
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
                        >
                            <Search className="size-3.5" />
                            <span>Cari</span>
                        </button>
                        {filters.search && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="text-muted-foreground hover:bg-accent inline-flex shrink-0 items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium dark:border-zinc-700"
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
                                <th className="px-6 py-4 font-medium">Slug</th>
                                <th className="px-6 py-4 font-medium">
                                    Jumlah Produk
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
                                        colSpan={4}
                                        className="text-muted-foreground px-6 py-8 text-center"
                                    >
                                        Belum ada kategori.
                                    </td>
                                </tr>
                            ) : (
                                categories.data.map((category: any) => (
                                    <tr
                                        key={category.id}
                                        className="hover:bg-accent border-b border-zinc-100 transition-colors last:border-0 dark:border-zinc-800"
                                    >
                                        <td className="text-foreground px-6 py-4 font-medium">
                                            {category.name}
                                        </td>
                                        <td className="px-6 py-4">
                                            {category.slug}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-muted text-foreground/90 inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-zinc-500/20">
                                                {category.products_count} Produk
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link
                                                    href={`/admin/categories/${category.id}/edit`}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(
                                                            category.id,
                                                        )
                                                    }
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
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
                {categories.links && categories.links.length > 3 && (
                    <div className="border-border border-t p-4">
                        <div className="flex items-center justify-center gap-1 text-sm">
                            {categories.links.map((link: any, idx: number) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{
                                        __html: link.label,
                                    }}
                                    className={`rounded-md px-3 py-1.5 ${
                                        link.active
                                            ? 'bg-zinc-900 font-medium text-zinc-50'
                                            : link.url
                                              ? 'text-muted-foreground hover:bg-accent '
                                              : 'cursor-not-allowed text-zinc-300 dark:text-zinc-600'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
