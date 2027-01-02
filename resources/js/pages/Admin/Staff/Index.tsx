import { FormEvent, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { formatDate } from '@/lib/date';

type StaffMember = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    created_at: string;
};

type RoleDefinition = {
    value: string;
    label: string;
    description: string;
    permissions: string[];
};

export default function StaffIndex({
    staff,
    roleDefinitions,
    permissionLabels = {},
}: {
    staff: StaffMember[];
    roleDefinitions: RoleDefinition[];
    permissionLabels?: Record<string, string>;
}) {
    const { auth } = usePage<any>().props;
    const currentUserId = auth?.user?.id;
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
    const [pendingDeleteStaff, setPendingDeleteStaff] =
        useState<StaffMember | null>(null);
    const [deletingStaff, setDeletingStaff] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        phone: '',
        role: 'order_support',
        password: '',
    });

    const editForm = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
    });

    const openEditModal = (member: StaffMember) => {
        setEditingStaff(member);
        editForm.setData({
            name: member.name,
            email: member.email,
            phone: member.phone || '',
            password: '',
        });
        editForm.clearErrors();
    };

    const handleUpdate = (e: FormEvent) => {
        e.preventDefault();
        if (!editingStaff) return;
        editForm.patch(`/admin/staff/${editingStaff.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingStaff(null);
                editForm.reset('password');
            },
        });
    };

    const handleCreate = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/staff', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowCreateForm(false);
            },
        });
    };

    const handleRoleChange = (member: StaffMember, newRole: string) => {
        if (newRole === member.role) {
            return;
        }
        router.patch(
            `/admin/staff/${member.id}/role`,
            { role: newRole },
            { preserveScroll: true },
        );
    };

    const executeDelete = () => {
        if (!pendingDeleteStaff) return;
        router.delete(`/admin/staff/${pendingDeleteStaff.id}`, {
            preserveScroll: true,
            onStart: () => setDeletingStaff(true),
            onFinish: () => {
                setDeletingStaff(false);
                setPendingDeleteStaff(null);
            },
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Manajemen Staf', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Staf | Admin" />

            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Manajemen Staf & Hak Akses"
                    description="Kelola akun tim operasional dan atur hak akses sesuai tanggung jawab masing-masing."
                >
                    <Button
                        type="button"
                        variant="primary"
                        onClick={() => setShowCreateForm((prev) => !prev)}
                        className="inline-flex items-center gap-2 rounded-xl"
                    >
                        <UserPlus className="h-4 w-4" />
                        {showCreateForm ? 'Tutup Form' : 'Tambah Staf'}
                    </Button>
                </PageHeader>

                {showCreateForm && (
                    <form
                        onSubmit={handleCreate}
                        className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-6 shadow-2xs"
                    >
                        <h2 className="text-base font-semibold">
                            Tambah Akun Staf Baru
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="staff-name">Nama Lengkap</Label>
                                <Input
                                    id="staff-name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="staff-email">Email</Label>
                                <Input
                                    id="staff-email"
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
                                <Label htmlFor="staff-phone">
                                    Nomor WhatsApp
                                </Label>
                                <Input
                                    id="staff-phone"
                                    value={data.phone}
                                    onChange={(e) =>
                                        setData('phone', e.target.value)
                                    }
                                />
                                <InputError message={errors.phone} />
                            </div>
                            <div className="grid min-w-0 grid-cols-1 gap-2">
                                <Label htmlFor="staff-role">Peran Staf</Label>
                                <AppSelect
                                    id="staff-role"
                                    value={data.role}
                                    onChange={(val) => setData('role', val)}
                                    options={roleDefinitions.map((r) => ({
                                        value: r.value,
                                        label: r.label,
                                    }))}
                                />
                                <InputError message={errors.role} />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="staff-password">
                                    Password Awal
                                </Label>
                                <Input
                                    id="staff-password"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={errors.password} />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowCreateForm(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="rounded-xl"
                            >
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Akun Staf'}
                            </Button>
                        </div>
                    </form>
                )}

                {/* Role Reference Matrix */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {roleDefinitions.map((roleDef) => (
                        <div
                            key={roleDef.value}
                            className="border-border bg-card rounded-2xl border p-4 shadow-2xs"
                        >
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-[#ED2144]" />
                                <h3 className="text-foreground text-sm font-semibold">
                                    {roleDef.label}
                                </h3>
                            </div>
                            <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">
                                {roleDef.description}
                            </p>
                            {roleDef.permissions.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1">
                                    {roleDef.permissions.map((perm) => (
                                        <span
                                            key={perm}
                                            className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-[10px] font-medium"
                                        >
                                            {permissionLabels[perm] ?? perm}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Staff Table */}
                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/40 text-muted-foreground text-xs font-semibold uppercase">
                                <tr>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Nama &amp; Email
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Nomor WhatsApp
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Bergabung
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Peran
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {staff.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="text-muted-foreground px-6 py-12 text-center text-sm"
                                        >
                                            Belum ada akun staf terdaftar.
                                        </td>
                                    </tr>
                                ) : (
                                    staff.map((member) => {
                                        const isSelf =
                                            member.id === currentUserId;
                                        return (
                                            <tr
                                                key={member.id}
                                                className="hover:bg-accent/50 transition-colors"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                                                        {member.name}{' '}
                                                        {isSelf && (
                                                            <span className="ml-1.5 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                                Anda
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-muted-foreground text-xs">
                                                        {member.email}
                                                    </div>
                                                </td>
                                                <td className="text-muted-foreground px-6 py-4 text-xs">
                                                    {member.phone || '-'}
                                                </td>
                                                <td className="text-muted-foreground px-6 py-4 text-xs whitespace-nowrap">
                                                    {member.created_at
                                                        ? formatDate(
                                                              member.created_at,
                                                          )
                                                        : '-'}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <AppSelect
                                                        aria-label={`Ubah peran ${member.name}`}
                                                        value={member.role}
                                                        disabled={isSelf}
                                                        onChange={(val) =>
                                                            handleRoleChange(
                                                                member,
                                                                val,
                                                            )
                                                        }
                                                        size="sm"
                                                        className="w-40"
                                                        options={roleDefinitions.map(
                                                            (r) => ({
                                                                value: r.value,
                                                                label: r.label,
                                                            }),
                                                        )}
                                                    />
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditModal(
                                                                    member,
                                                                )
                                                            }
                                                            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
                                                            title="Edit Staf"
                                                            aria-label={`Edit staf ${member.name}`}
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        {!isSelf && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPendingDeleteStaff(
                                                                        member,
                                                                    )
                                                                }
                                                                className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                                                title="Hapus Staf"
                                                                aria-label={`Hapus staf ${member.name}`}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <Dialog
                open={editingStaff !== null}
                onOpenChange={(open) => {
                    if (!open) setEditingStaff(null);
                }}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit Profil Staf</DialogTitle>
                        <DialogDescription>
                            Perbarui informasi kontak atau atur ulang password
                            staf.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdate} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-staff-name">
                                Nama Lengkap
                            </Label>
                            <Input
                                id="edit-staff-name"
                                value={editForm.data.name}
                                onChange={(e) =>
                                    editForm.setData('name', e.target.value)
                                }
                                required
                            />
                            <InputError message={editForm.errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-staff-email">Email</Label>
                            <Input
                                id="edit-staff-email"
                                type="email"
                                value={editForm.data.email}
                                onChange={(e) =>
                                    editForm.setData('email', e.target.value)
                                }
                                required
                            />
                            <InputError message={editForm.errors.email} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-staff-phone">
                                Nomor WhatsApp
                            </Label>
                            <Input
                                id="edit-staff-phone"
                                value={editForm.data.phone}
                                onChange={(e) =>
                                    editForm.setData('phone', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.phone} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-staff-password">
                                Password Baru (Kosongkan jika tidak diubah)
                            </Label>
                            <Input
                                id="edit-staff-password"
                                type="password"
                                value={editForm.data.password}
                                onChange={(e) =>
                                    editForm.setData('password', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.password} />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingStaff(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={editForm.processing}
                            >
                                {editForm.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Perubahan'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={pendingDeleteStaff !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDeleteStaff(null);
                }}
                title="Hapus Akun Staf?"
                description={
                    pendingDeleteStaff
                        ? `Akun staf "${pendingDeleteStaff.name}" (${pendingDeleteStaff.email}) akan dihapus permanen.`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                processing={deletingStaff}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
