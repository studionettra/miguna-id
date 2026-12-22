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
import { getRegisteredIcon, ICON_LABELS } from '@/lib/icon-registry';
import admin from '@/routes/admin';

type Category = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    icon: string | null;
    is_active: boolean;
};

export default function EditCategory({
    category,
    iconOptions = [],
}: {
    category: Category;
    iconOptions?: string[];
}) {
    const { data, setData, put, processing, errors } = useForm({
        name: category.name || '',
        slug: category.slug || '',
        description: category.description || '',
        icon: category.icon || '',
        is_active: category.is_active ? '1' : '0',
    });

    const PreviewIcon = getRegisteredIcon(data.icon || 'folder-open');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/admin/categories/${category.id}`);
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Kategori', href: admin.categories.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Kategori | Admin" />

            <PageHeader
                title="Edit Kategori"
                description={`Memperbarui informasi kategori: ${category.name}`}
            >
                <Link
                    href={admin.categories.index()}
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
                                Informasi Kategori
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Nama, alamat URL, dan deskripsi kategori untuk
                                mengelompokkan produk serta artikel.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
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
                                        Alamat URL Kategori (Opsional)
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
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="icon">
                                    Ikon Kategori (Opsional)
                                </Label>
                                <div className="flex items-center gap-3">
                                    <div className="border-border bg-muted/40 flex size-10 shrink-0 items-center justify-center rounded-xl border text-[#ED2144] dark:text-[#F85A89]">
                                        <PreviewIcon className="size-5" />
                                    </div>
                                    <NativeSelect
                                        id="icon"
                                        value={data.icon}
                                        onChange={(e) =>
                                            setData('icon', e.target.value)
                                        }
                                        className="flex-1"
                                    >
                                        <option value="">
                                            Bawaan (Folder / Koleksi)
                                        </option>
                                        {iconOptions.map((icon) => (
                                            <option key={icon} value={icon}>
                                                {ICON_LABELS[icon] || icon}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </div>
                                <p className="text-muted-foreground text-xs">
                                    Ikon tampil pada kartu Jelajahi Kategori di
                                    beranda serta dropdown navigasi kategori.
                                </p>
                                <InputError message={errors.icon} />
                            </div>

                            <div className="grid gap-2">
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
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Publikasi &amp; Status
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Atur ketersediaan kategori di katalog dan menu
                                filter.
                            </p>
                        </div>

                        <div className="grid gap-2">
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
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Kategori aktif tampil di halaman katalog dan
                                dapat dipilih pada produk maupun artikel.
                            </p>
                            <InputError message={errors.is_active} />
                        </div>

                        <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href={admin.categories.index()}>
                                    Batal
                                </Link>
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="flex-1 whitespace-nowrap"
                            >
                                <Save className="size-4" />
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Perubahan'}
                            </Button>
                        </div>
                    </section>
                </aside>
            </form>
        </AdminLayout>
    );
}
