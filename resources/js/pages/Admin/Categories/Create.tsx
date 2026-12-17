import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { TrixEditor } from '@/components/ui/trix-editor';
import InputError from '@/components/input-error';
import { ArrowLeft, Save } from 'lucide-react';
import admin from '@/routes/admin';

export default function CreateCategory() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        slug: '',
        description: '',
        is_active: '1',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/categories');
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Kategori', href: admin.categories.index() },
        { title: 'Tambah', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Kategori | Admin" />

            <PageHeader
                title="Tambah Kategori Baru"
                description="Buat kategori baru untuk mengelompokkan produk dan artikel Anda."
            >
                <Link
                    href={admin.categories.index()}
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:p-8">
                <form onSubmit={submit} className="space-y-8">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="name">
                                Nama Kategori{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="name"
                                type="text"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder="Contoh: Template Presentasi"
                                required
                            />
                            <InputError message={errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="slug">
                                Slug Kategori (Opsional)
                            </Label>
                            <Input
                                id="slug"
                                type="text"
                                value={data.slug}
                                onChange={(e) =>
                                    setData('slug', e.target.value)
                                }
                                className="font-mono"
                                placeholder="Dibiarkan kosong akan dibuat otomatis"
                            />
                            <InputError message={errors.slug} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="is_active">
                                Status Kategori{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <NativeSelect
                                id="is_active"
                                value={data.is_active}
                                onChange={(e) =>
                                    setData('is_active', e.target.value)
                                }
                            >
                                <option value="1">Aktif</option>
                                <option value="0">Tidak Aktif</option>
                            </NativeSelect>
                            <InputError message={errors.is_active} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label>Deskripsi Kategori (Opsional)</Label>
                            <TrixEditor
                                size="sm"
                                value={data.description}
                                onChange={(html) =>
                                    setData('description', html)
                                }
                                placeholder="Tuliskan deskripsi atau rincian kategori ini..."
                            />
                            <InputError message={errors.description} />
                        </div>
                    </div>

                    <div className="border-border flex justify-end gap-3 border-t pt-6">
                        <Button type="button" variant="outline" asChild>
                            <Link href={admin.categories.index()}>Batal</Link>
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                        >
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Kategori'}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
