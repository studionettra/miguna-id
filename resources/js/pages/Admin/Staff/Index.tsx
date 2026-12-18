import { FormEvent, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';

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

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        phone: '',
        role: 'order_support',
        password: '',
    });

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

    const handleDelete = (member: StaffMember) => {
        if (
            !window.confirm(
                `Hapus akun staf "${member.name}" (${member.email}) secara permanen?`,
            )
        ) {
            return;
        }
        router.delete(`/admin/staff/${member.id}`, {
            preserveScroll: true,
        });
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Manajemen Staf', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Staf | Admin" />

            <div className="flex flex-1 flex-col gap-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <PageHeader
                        title="Manajemen Staf & Peran RBAC"
                        description="Kelola akun tim operasional dan batasi hak akses sesuai tanggung jawab masing-masing."
                    />
                    <Button
                        type="button"
                        onClick={() => setShowCreateForm((prev) => !prev)}
                        className="inline-flex items-center gap-2 rounded-xl"
                    >
                        <UserPlus className="h-4 w-4" />
                        {showCreateForm ? 'Tutup Form' : 'Tambah Staf'}
                    </Button>
                </div>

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
                                    Nomor WhatsApp (Opsional)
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
                            <div className="grid gap-2">
                                <Label htmlFor="staff-role">Peran (RBAC)</Label>
                                <select
                                    id="staff-role"
                                    value={data.role}
                                    onChange={(e) =>
                                        setData('role', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground h-10 rounded-xl border px-3 text-sm"
                                >
                                    {roleDefinitions.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={errors.role} />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="staff-password">
                                    Kata Sandi Awal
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
                            <Button type="submit" disabled={processing}>
                                Simpan Akun Staf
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
                                        Peran RBAC
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {staff.map((member) => {
                                    const isSelf = member.id === currentUserId;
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
                                            <td className="px-6 py-4">
                                                <select
                                                    aria-label={`Ubah peran ${member.name}`}
                                                    value={member.role}
                                                    disabled={isSelf}
                                                    onChange={(e) =>
                                                        handleRoleChange(
                                                            member,
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="border-input bg-background text-foreground rounded-xl border px-3 py-1.5 text-xs font-medium disabled:opacity-60"
                                                >
                                                    {roleDefinitions.map(
                                                        (r) => (
                                                            <option
                                                                key={r.value}
                                                                value={r.value}
                                                            >
                                                                {r.label}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                {!isSelf && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(member)
                                                        }
                                                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                                        title="Hapus Staf"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
