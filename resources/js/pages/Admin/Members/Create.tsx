import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import { ArrowLeft, Save, ShieldCheck } from 'lucide-react';

export default function CreateMember() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/members');
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Member', href: '/admin/members' },
        { title: 'Tambah', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Member | Admin" />

            <div className="space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/admin/members"
                            className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-2xs transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div>
                            <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                                Tambah Member Baru
                            </h1>
                            <p className="text-muted-foreground text-sm">
                                Daftarkan pengguna baru dengan akun dan hak
                                akses sebagai member platform.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:p-8">
                    <form onSubmit={submit} className="space-y-8">
                        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                            <div className="space-y-6 md:col-span-2">
                                <div>
                                    <label
                                        htmlFor="name"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Nama Lengkap{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder="Contoh: Budi Santoso"
                                        required
                                    />
                                    {errors.name && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="email"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Alamat Email{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder="budi@example.com"
                                        required
                                    />
                                    {errors.email && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="phone"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Nomor WhatsApp (Opsional)
                                    </label>
                                    <input
                                        id="phone"
                                        type="tel"
                                        value={data.phone}
                                        onChange={(e) =>
                                            setData('phone', e.target.value)
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder="081234567890"
                                    />
                                    {errors.phone && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.phone}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Kata Sandi (Password){' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        onChange={(e) =>
                                            setData('password', e.target.value)
                                        }
                                        className="focus:border-primary focus:ring-primary border-border focus:bg-background dark:text-foreground w-full rounded-xl bg-zinc-50/50 px-4 py-3 font-mono shadow-sm transition-colors hover:bg-zinc-50 dark:bg-[#0b130a]/80"
                                        placeholder="Minimal 8 karakter"
                                        required
                                    />
                                    {errors.password && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="border-border bg-muted/40 text-muted-foreground space-y-3 rounded-2xl border p-5 text-xs">
                                    <div className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                        <ShieldCheck className="text-primary h-4 w-4" />
                                        Keamanan Akun
                                    </div>
                                    <p className="leading-relaxed">
                                        Pastikan kata sandi memiliki panjang
                                        minimal 8 karakter dengan kombinasi
                                        huruf dan angka.
                                    </p>
                                    <p className="leading-relaxed">
                                        Member yang didaftarkan dapat langsung
                                        masuk dan mengakses modul pembelian
                                        serta area unduhan.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="border-border flex justify-end gap-3 border-t pt-8">
                            <Link
                                href="/admin/members"
                                className="bg-card text-card-foreground text-foreground/90 hover:bg-accent inline-flex items-center justify-center rounded-full border border-zinc-300 px-6 py-2.5 text-sm font-medium shadow-sm transition-colors focus:outline-none dark:border-zinc-700"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className="bg-primary text-primary-foreground shadow-primary/20 hover:bg-primary/90 inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 focus:outline-none active:translate-y-0 disabled:opacity-50"
                            >
                                <Save className="mr-2 h-4 w-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Member'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}
