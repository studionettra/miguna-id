import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import { FormEvent } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppSelect } from '@/components/ui/app-select';
import { Textarea } from '@/components/ui/textarea';
import { TrixEditor } from '@/components/ui/trix-editor';
import { FilePreviewImage } from '@/components/file-preview-image';
import InputError from '@/components/input-error';
import admin from '@/routes/admin';

export default function ArticleCreate({ categories }: { categories: any[] }) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        slug: '',
        content: '',
        category_id: '',
        is_published: false,
        cover_image: null as File | null,
        excerpt: '',
        meta_title: '',
        meta_description: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/articles');
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Artikel', href: admin.articles.index() },
        { title: 'Tambah', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Artikel | Admin" />

            <PageHeader
                title="Tambah Artikel"
                description="Tulis artikel blog baru untuk pembaca Anda."
            >
                <Link
                    href={admin.articles.index()}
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
                <div className="min-w-0 space-y-6 lg:col-span-8">
                    {/* Card 1: Konten Artikel */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Konten Artikel
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Judul, ringkasan singkat, dan isi lengkap
                                artikel yang tampil di halaman blog.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="title">
                                    Judul Artikel{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="title"
                                    type="text"
                                    value={data.title}
                                    onChange={(e) =>
                                        setData('title', e.target.value)
                                    }
                                    placeholder="Contoh: Cara Memulai Bisnis Produk Digital"
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="slug">Link Artikel</Label>
                                <div className="flex items-center gap-2">
                                    <span className="text-muted-foreground shrink-0 font-mono text-xs">
                                        /articles/
                                    </span>
                                    <Input
                                        id="slug"
                                        type="text"
                                        value={data.slug}
                                        onChange={(e) =>
                                            setData('slug', e.target.value)
                                        }
                                        placeholder="otomatis-dari-judul-jika-kosong"
                                        className="font-mono text-sm"
                                    />
                                </div>
                                <p className="text-muted-foreground text-xs">
                                    Kosongkan agar link artikel dibuat otomatis
                                    dari judul.
                                </p>
                                <InputError message={errors.slug} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="excerpt">
                                    Ringkasan Singkat
                                </Label>
                                <Textarea
                                    id="excerpt"
                                    value={data.excerpt}
                                    onChange={(e) =>
                                        setData('excerpt', e.target.value)
                                    }
                                    className="min-h-[110px]"
                                    placeholder="Tulis ringkasan singkat artikel ini..."
                                />
                                <InputError message={errors.excerpt} />
                            </div>

                            <div className="grid gap-2">
                                <Label>
                                    Isi Artikel{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <TrixEditor
                                    size="lg"
                                    value={data.content}
                                    onChange={(html) =>
                                        setData('content', html)
                                    }
                                    placeholder="Mulai menulis artikel di sini..."
                                />
                                <InputError message={errors.content} />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Tampilan di Google */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Tampilan di Google
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Sesuaikan judul dan deskripsi yang tampil di
                                hasil pencarian Google. Kosongkan untuk memakai
                                data artikel otomatis.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="meta_title">
                                    Judul di Google
                                </Label>
                                <Input
                                    id="meta_title"
                                    type="text"
                                    value={data.meta_title}
                                    onChange={(e) =>
                                        setData('meta_title', e.target.value)
                                    }
                                    placeholder="Kosongkan untuk menggunakan judul artikel otomatis"
                                />
                                <InputError message={errors.meta_title} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="meta_description">
                                    Deskripsi di Google
                                </Label>
                                <Textarea
                                    id="meta_description"
                                    rows={3}
                                    value={data.meta_description}
                                    onChange={(e) =>
                                        setData(
                                            'meta_description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Kosongkan untuk menggunakan ringkasan artikel otomatis"
                                />
                                <InputError message={errors.meta_description} />
                            </div>
                        </div>
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    {/* Card A: Publikasi & Status */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Publikasi &amp; Status
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Atur visibilitas artikel sebelum disimpan.
                            </p>
                        </div>

                        <div className="space-y-3">
                            <label
                                htmlFor="is_published"
                                className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors"
                            >
                                <input
                                    id="is_published"
                                    type="checkbox"
                                    checked={data.is_published}
                                    onChange={(e) =>
                                        setData(
                                            'is_published',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="select-none">
                                    <span className="text-foreground block text-sm font-medium">
                                        Langsung Publikasikan Artikel
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                        Artikel langsung tampil dan dapat dibaca
                                        di halaman blog publik.
                                    </span>
                                </span>
                            </label>
                        </div>

                        <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href={admin.articles.index()}>Batal</Link>
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="flex-1 whitespace-nowrap"
                            >
                                <Save className="size-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Artikel'}
                            </Button>
                        </div>
                    </section>

                    {/* Card B: Kategori & Gambar Sampul */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Kategori &amp; Gambar Sampul
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pengelompokan topik dan gambar sampul berasio
                                16:9.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid min-w-0 grid-cols-1 gap-2">
                                <Label htmlFor="category_id">Kategori</Label>
                                <AppSelect
                                    id="category_id"
                                    value={String(data.category_id ?? '')}
                                    onChange={(val) =>
                                        setData('category_id', val)
                                    }
                                    searchable="auto"
                                    searchPlaceholder="Cari kategori..."
                                    options={[
                                        { value: '', label: 'Pilih Kategori' },
                                        ...categories.map((category) => ({
                                            value: String(category.id),
                                            label: category.name,
                                        })),
                                    ]}
                                />
                                <InputError message={errors.category_id} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="cover_image">
                                    Gambar Sampul
                                </Label>
                                <Input
                                    id="cover_image"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                        setData(
                                            'cover_image',
                                            e.target.files
                                                ? e.target.files[0]
                                                : null,
                                        )
                                    }
                                />
                                <p className="text-muted-foreground text-xs">
                                    Gunakan gambar berasio 16:9 (Maks. 2MB).
                                </p>
                                {data.cover_image && (
                                    <div className="border-border bg-muted/30 relative mt-1 aspect-video w-full overflow-hidden rounded-xl border">
                                        <FilePreviewImage
                                            file={data.cover_image}
                                            alt="Pratinjau cover artikel"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                )}
                                <InputError message={errors.cover_image} />
                            </div>
                        </div>
                    </section>
                </aside>
            </form>
        </AdminLayout>
    );
}
