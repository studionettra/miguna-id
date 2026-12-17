import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { TrixEditor } from '@/components/ui/trix-editor';
import { FilePreviewImage } from '@/components/file-preview-image';
import InputError from '@/components/input-error';
import admin from '@/routes/admin';
import { FormEvent } from 'react';

export default function ArticleEdit({
    article,
    categories,
}: {
    article: any;
    categories: any[];
}) {
    const { data, setData, post, processing, errors } = useForm({
        _method: 'put',
        title: article.title || '',
        content: article.content || '',
        category_id: article.category_id || '',
        is_published: !!article.is_published,
        cover_image: null as File | null,
        remove_cover_image: false,
        excerpt: article.excerpt || '',
        meta_title: article.meta_title || '',
        meta_description: article.meta_description || '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(`/admin/articles/${article.id}`);
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Artikel', href: admin.articles.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Artikel | Admin" />

            <PageHeader
                title="Edit Artikel"
                description="Perbarui konten artikel Anda."
            >
                <Link
                    href={admin.articles.index()}
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:p-8">
                <form onSubmit={submit} className="space-y-8">
                    {/* Top Section: Basic Info */}
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                        <div className="space-y-6 md:col-span-2">
                            <div className="grid gap-2">
                                <Label htmlFor="title">Judul Artikel</Label>
                                <Input
                                    id="title"
                                    type="text"
                                    value={data.title}
                                    onChange={(e) =>
                                        setData('title', e.target.value)
                                    }
                                    placeholder="Cara Memulai Bisnis Digital..."
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="excerpt">
                                    Ringkasan (Excerpt)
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
                        </div>

                        <div className="space-y-6">
                            <div className="grid gap-2">
                                <Label htmlFor="cover_image">
                                    Cover Gambar
                                </Label>
                                <Input
                                    id="cover_image"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const file = e.target.files
                                            ? e.target.files[0]
                                            : null;
                                        setData((prev) => ({
                                            ...prev,
                                            cover_image: file,
                                            remove_cover_image: file
                                                ? false
                                                : prev.remove_cover_image,
                                        }));
                                    }}
                                />

                                {/* Preview logic */}
                                {data.cover_image ? (
                                    <div className="border-border relative mt-1 aspect-video w-full overflow-hidden rounded-xl border">
                                        <FilePreviewImage
                                            file={data.cover_image}
                                            alt="Preview Baru"
                                            className="h-full w-full object-cover"
                                        />
                                        <div className="bg-primary text-primary-foreground absolute top-2 right-2 rounded px-2 py-1 text-xs shadow">
                                            Baru
                                        </div>
                                    </div>
                                ) : article.cover_image &&
                                  !data.remove_cover_image ? (
                                    <div className="border-border relative mt-1 aspect-video w-full overflow-hidden rounded-xl border">
                                        <img
                                            src={`/storage/${article.cover_image}`}
                                            alt="Cover Saat Ini"
                                            className="h-full w-full object-cover"
                                        />
                                        <div className="absolute top-2 right-2 flex items-center gap-1.5">
                                            <span className="rounded bg-black/70 px-2 py-1 text-xs text-white backdrop-blur-sm">
                                                Saat Ini
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        'remove_cover_image',
                                                        true,
                                                    )
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1 rounded bg-red-600/90 px-2 py-1 text-xs font-medium text-white shadow hover:bg-red-700"
                                                title="Hapus cover artikel"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ) : article.cover_image &&
                                  data.remove_cover_image ? (
                                    <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        <span>
                                            Cover artikel akan dihapus saat
                                            disimpan.
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setData(
                                                    'remove_cover_image',
                                                    false,
                                                )
                                            }
                                            className="shrink-0 cursor-pointer font-semibold underline"
                                        >
                                            Batalkan
                                        </button>
                                    </div>
                                ) : null}

                                <InputError message={errors.cover_image} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="category_id">Kategori</Label>
                                <NativeSelect
                                    id="category_id"
                                    value={data.category_id}
                                    onChange={(e) =>
                                        setData('category_id', e.target.value)
                                    }
                                >
                                    <option value="">Pilih Kategori</option>
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError message={errors.category_id} />
                            </div>
                        </div>
                    </div>

                    {/* Middle Section: Editor */}
                    <div className="grid gap-2">
                        <Label>Konten Artikel</Label>
                        <TrixEditor
                            size="lg"
                            value={data.content}
                            onChange={(html) => setData('content', html)}
                            placeholder="Mulai menulis artikel di sini..."
                        />
                        <InputError message={errors.content} />
                    </div>

                    {/* SEO Section */}
                    <div className="border-border bg-muted/40 grid grid-cols-1 gap-6 rounded-2xl border p-6 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="meta_title">Meta Title (SEO)</Label>
                            <Input
                                id="meta_title"
                                type="text"
                                value={data.meta_title}
                                onChange={(e) =>
                                    setData('meta_title', e.target.value)
                                }
                                placeholder="Opsional: Kustom meta title untuk SEO..."
                            />
                            <InputError message={errors.meta_title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="meta_description">
                                Meta Description (SEO)
                            </Label>
                            <Textarea
                                id="meta_description"
                                rows={2}
                                value={data.meta_description}
                                onChange={(e) =>
                                    setData('meta_description', e.target.value)
                                }
                                className="min-h-10"
                                placeholder="Opsional: Kustom meta description untuk SEO..."
                            />
                            <InputError message={errors.meta_description} />
                        </div>
                    </div>

                    {/* Bottom Section: Publish Status */}
                    <div>
                        <label
                            htmlFor="is_published"
                            className="border-border bg-muted/40 inline-flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5"
                        >
                            <input
                                id="is_published"
                                type="checkbox"
                                checked={data.is_published}
                                onChange={(e) =>
                                    setData('is_published', e.target.checked)
                                }
                                className="border-border text-primary focus:ring-primary dark:bg-background h-4 w-4 cursor-pointer rounded transition-colors"
                            />
                            <span className="text-foreground text-sm font-medium select-none">
                                Langsung Publikasikan Artikel Ini
                            </span>
                        </label>
                    </div>

                    <div className="border-border flex justify-end gap-3 border-t pt-6">
                        <Button type="button" variant="outline" asChild>
                            <Link href={admin.articles.index()}>Batal</Link>
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                        >
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Perbarui Artikel'}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
