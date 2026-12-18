import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { ArrowLeft, Save, ShieldCheck } from 'lucide-react';
import admin from '@/routes/admin';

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
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Member', href: admin.members.index() },
        { title: 'Tambah', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Member | Admin" />

            <PageHeader
                title="Tambah Member Baru"
                description="Daftarkan pengguna baru dengan akun dan hak akses sebagai member platform."
            >
                <Link
                    href={admin.members.index()}
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <form
                onSubmit={submit}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
            >
                {/* Kolom Utama */}
                <div className="space-y-6 lg:col-span-8">
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Informasi Akun Member
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Lengkapi identitas utama, nomor WhatsApp, dan
                                kata sandi awal untuk akun member baru.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="name">
                                    Nama Lengkap{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="name"
                                    type="text"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: Budi Santoso"
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">
                                    Alamat Email{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    placeholder="budi@example.com"
                                    required
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="phone">
                                    Nomor WhatsApp (Opsional)
                                </Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={data.phone}
                                    onChange={(e) =>
                                        setData('phone', e.target.value)
                                    }
                                    placeholder="081234567890"
                                />
                                <InputError message={errors.phone} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">
                                    Kata Sandi{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="password"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    placeholder="Minimal 8 karakter"
                                    required
                                />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Gunakan minimal 8 karakter dengan kombinasi
                                    huruf dan angka.
                                </p>
                                <InputError message={errors.password} />
                            </div>
                        </div>
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Aksi &amp; Keamanan Akun
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Ketentuan keamanan akun dan simpan pendaftaran
                                member.
                            </p>
                        </div>

                        <div className="border-border bg-muted/25 text-muted-foreground space-y-2.5 rounded-xl border p-4 text-xs">
                            <div className="text-foreground flex items-center gap-2 text-sm font-medium">
                                <ShieldCheck className="text-primary size-4 shrink-0" />
                                Keamanan Akun
                            </div>
                            <p className="leading-relaxed">
                                Pastikan kata sandi memiliki panjang minimal 8
                                karakter dengan kombinasi huruf dan angka.
                            </p>
                            <p className="leading-relaxed">
                                Member yang didaftarkan dapat langsung masuk
                                untuk mengakses pesanan dan halaman unduhan.
                            </p>
                        </div>

                        <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href={admin.members.index()}>Batal</Link>
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="flex-1 whitespace-nowrap"
                            >
                                <Save className="size-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Member'}
                            </Button>
                        </div>
                    </section>
                </aside>
            </form>
        </AdminLayout>
    );
}
