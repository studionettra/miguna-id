import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { useState } from 'react';
import admin from '@/routes/admin';

export default function CouponsIndex({
    coupons,
    filters,
}: {
    coupons: any;
    filters: any;
}) {
    const [search, setSearch] = useState(filters.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            admin.coupons.index(),
            { search },
            { preserveState: true, replace: true },
        );
    };

    const handleDelete = (id: number) => {
        if (confirm('Apakah Anda yakin ingin menghapus kupon ini?')) {
            router.delete(admin.coupons.destroy(id));
        }
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Kupon Diskon', href: admin.coupons.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Kupon Diskon | Admin" />

            <PageHeader
                title="Kupon Diskon"
                description="Kelola kupon promosi dan potongan harga pelanggan."
            >
                <Link
                    href={admin.coupons.create()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Buat Kupon
                </Link>
            </PageHeader>

            {/* Filter & Search Toolbar */}
            <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col items-center gap-3 sm:flex-row"
                >
                    <div className="relative w-full flex-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <Search className="size-4 text-zinc-400" />
                        </div>
                        <input
                            id="search"
                            name="search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari kode kupon atau deskripsi..."
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-sm transition-all focus:ring-[3px] focus:outline-hidden dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <button
                        type="submit"
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
                    >
                        <Search className="size-3.5" />
                        <span>Cari</span>
                    </button>
                </form>
            </div>

            <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                <div className="flex-1 overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-muted/40 dark:text-muted-foreground text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                            <tr>
                                <th className="border-border border-b px-6 py-5">
                                    Kode
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Deskripsi
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Tipe / Nilai
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Syarat & Cakupan
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Kuota & Pemakaian
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Status
                                </th>
                                <th className="border-border border-b px-6 py-5 text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {coupons.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="text-muted-foreground px-6 py-16 text-center"
                                    >
                                        <p className="text-foreground text-lg font-medium">
                                            Belum ada kupon diskon
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                coupons.data.map((coupon: any) => (
                                    <tr
                                        key={coupon.id}
                                        className="hover:bg-accent transition-colors"
                                    >
                                        <td className="text-foreground px-6 py-4 font-mono font-medium">
                                            {coupon.code}
                                        </td>
                                        <td className="text-muted-foreground max-w-[200px] truncate px-6 py-4">
                                            {coupon.description || '-'}
                                        </td>
                                        <td className="px-6 py-4">
                                            {coupon.discount_type ===
                                            'percentage'
                                                ? `${coupon.discount_amount}%`
                                                : `Rp ${new Intl.NumberFormat('id-ID').format(coupon.discount_amount)}`}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-0.5 text-xs">
                                                <span className="text-foreground/90 font-medium">
                                                    {coupon.applies_to ===
                                                    'products'
                                                        ? `Produk Tertentu (${coupon.products_count ?? 0})`
                                                        : coupon.applies_to ===
                                                            'categories'
                                                          ? `Kategori Tertentu (${coupon.categories_count ?? 0})`
                                                          : 'Semua Produk'}
                                                </span>
                                                {coupon.min_purchase ? (
                                                    <span className="text-zinc-400">
                                                        Min. Rp{' '}
                                                        {new Intl.NumberFormat(
                                                            'id-ID',
                                                        ).format(
                                                            coupon.min_purchase,
                                                        )}
                                                    </span>
                                                ) : null}
                                                {coupon.max_uses_per_user ? (
                                                    <span className="text-zinc-400">
                                                        Max{' '}
                                                        {
                                                            coupon.max_uses_per_user
                                                        }
                                                        x / user
                                                    </span>
                                                ) : null}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span>
                                                    Terpakai:{' '}
                                                    {coupon.used_count}
                                                </span>
                                                <span className="text-xs text-zinc-400">
                                                    Max:{' '}
                                                    {coupon.max_uses
                                                        ? coupon.max_uses
                                                        : 'Unlimited'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    coupon.is_active
                                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                }`}
                                            >
                                                {coupon.is_active
                                                    ? 'Aktif'
                                                    : 'Tidak Aktif'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link
                                                    href={admin.coupons.edit(
                                                        coupon.id,
                                                    )}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(coupon.id)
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
                {coupons.links && coupons.links.length > 3 && (
                    <div className="border-border bg-muted/40 border-t p-4">
                        <div className="flex flex-wrap items-center justify-center gap-1 text-sm font-medium">
                            {coupons.links.map((link: any, idx: number) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{
                                        __html: link.label,
                                    }}
                                    className={`rounded-lg px-3.5 py-2 transition-colors ${
                                        link.active
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : link.url
                                              ? 'text-muted-foreground hover:bg-accent '
                                              : 'cursor-not-allowed text-zinc-300 opacity-50 dark:text-zinc-600'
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
