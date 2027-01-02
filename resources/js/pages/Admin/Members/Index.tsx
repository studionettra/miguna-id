import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Search, X } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatDate } from '@/lib/date';
import admin from '@/routes/admin';

export default function MembersIndex({
    members,
    filters = {},
}: {
    members: any;
    filters?: { search?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            admin.members.index(),
            search.trim() ? { search: search.trim() } : {},
            { preserveState: true, replace: true },
        );
    };

    const resetFilters = () => {
        setSearch('');
        router.get(
            admin.members.index(),
            {},
            { preserveState: true, replace: true },
        );
    };
    const [pendingDelete, setPendingDelete] = useState<{
        id: number;
        name: string;
    } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const executeDelete = () => {
        if (!pendingDelete) return;
        router.delete(`/admin/members/${pendingDelete.id}`, {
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
        { title: 'Daftar Member', href: admin.members.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Daftar Member | Admin" />

            <PageHeader
                title="Daftar Member"
                description="Lihat dan kelola seluruh member yang terdaftar."
            >
                <Link
                    href="/admin/members/create"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition-colors"
                >
                    <Plus className="size-4" />
                    Tambah Member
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
                            placeholder="Cari nama, email, atau nomor WhatsApp..."
                            aria-label="Cari member"
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 block w-full rounded-xl border py-2 pr-3 pl-9 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="submit"
                            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                        >
                            <Search className="size-3.5" />
                            <span>Cari</span>
                        </button>
                        {filters.search && (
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
                <div className="flex-1 overflow-x-auto">
                    <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-muted/40 dark:text-muted-foreground text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                            <tr>
                                <th className="border-border border-b px-6 py-5">
                                    Nama
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Email
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    WhatsApp
                                </th>
                                <th className="border-border border-b px-6 py-5">
                                    Bergabung
                                </th>
                                <th className="border-border border-b px-6 py-5 text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {members.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="text-muted-foreground px-6 py-16 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="bg-primary/10 text-primary mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                                                <svg
                                                    className="h-6 w-6"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                                                    />
                                                </svg>
                                            </div>
                                            <p className="text-foreground text-lg font-medium">
                                                Belum ada member
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                members.data.map((member: any) => (
                                    <tr
                                        key={member.id}
                                        className="hover:bg-accent transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold uppercase">
                                                    {member.name.charAt(0)}
                                                </div>
                                                <span className="text-foreground font-medium">
                                                    {member.name}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-muted-foreground">
                                                {member.email}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-muted-foreground">
                                                {member.phone || '-'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium">
                                                {formatDate(member.created_at)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link
                                                    href={`/admin/members/${member.id}/edit`}
                                                    title="Edit Member"
                                                    aria-label={`Edit ${member.name}`}
                                                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-[#ED2144] dark:hover:bg-rose-950/30 dark:hover:text-[#F85A89]"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    title="Hapus Member"
                                                    aria-label={`Hapus ${member.name}`}
                                                    onClick={() =>
                                                        setPendingDelete({
                                                            id: member.id,
                                                            name: member.name,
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
                {/* Minimalist Pagination */}
                {members.links && members.links.length > 3 && (
                    <div className="border-border bg-muted/40 border-t p-4">
                        <AdminPagination
                            links={members.links}
                            activeClassName="bg-primary text-primary-foreground shadow-sm"
                            className="flex flex-wrap items-center justify-center gap-1 text-sm font-medium"
                        />
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDelete(null);
                }}
                title="Hapus Member?"
                description={
                    pendingDelete
                        ? `Akun member "${pendingDelete.name}" akan dihapus permanen.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
