import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/layouts/AdminLayout';
import Heading from '@/components/heading';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { TrixEditor } from '@/components/ui/trix-editor';
import { FilePreviewImage } from '@/components/file-preview-image';
import {
    ArrowLeft,
    Save,
    Plus,
    Trash2,
    BookOpen,
    ExternalLink,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import InputError from '@/components/input-error';
import admin from '@/routes/admin';

export default function EditProduct({
    product,
    categories,
}: {
    product: any;
    categories: any[];
}) {
    const { data, setData, post, processing, errors } = useForm({
        _method: 'PUT',
        title: product.title || '',
        category_id: product.category_id?.toString() || '',
        description: product.description || '',
        meta_title: product.meta_title || '',
        meta_description: product.meta_description || '',
        demo_url: product.demo_url || '',
        cover_image: null as File | null,
        gallery_images: [] as File[],
        gallery_alts: [] as string[],
        existing_images: (product.images || [])
            .slice()
            .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
            .map((img: any, index: number) => ({
                id: img.id as number,
                image_path: img.image_path as string,
                alt_text: (img.alt_text || '') as string,
                sort_order: index,
            })),
        removed_image_ids: [] as number[],
        preview_pdf: null as File | null,
        remove_preview_pdf: false,
        code_snippet: product.code_snippet || '',
        code_snippet_lang: product.code_snippet_lang || 'php',
        is_active: Boolean(product.is_active ?? true),
        is_featured: Boolean(product.is_featured ?? false),
        featured_order:
            product.featured_order !== null &&
            product.featured_order !== undefined
                ? String(product.featured_order)
                : '',
        variations:
            product.variations && product.variations.length > 0
                ? product.variations.map((v: any) => ({
                      id: v.id,
                      name: v.name,
                      price: v.price.toString(),
                      delivery_type: 'url',
                      platform_type: v.platform_type || 'gdrive',
                      access_strategy: v.access_strategy || 'public_url',
                      requires_license_key: Boolean(
                          v.requires_license_key ?? false,
                      ),
                      max_activations: Number(v.max_activations ?? 1),
                      file_url: v.file_url || '',
                      is_active: Boolean(v.is_active ?? true),
                  }))
                : [
                      {
                          id: null as number | null,
                          name: 'Lisensi Personal',
                          price: '',
                          delivery_type: 'url',
                          platform_type: 'gdrive',
                          access_strategy: 'public_url',
                          requires_license_key: false,
                          max_activations: 1,
                          file_url: '',
                          is_active: true,
                      },
                  ],
    });

    const addVariation = () => {
        setData('variations', [
            ...data.variations,
            {
                id: null,
                name: '',
                price: '',
                delivery_type: 'url',
                platform_type: 'gdrive',
                access_strategy: 'public_url',
                requires_license_key: false,
                max_activations: 1,
                file_url: '',
                is_active: true,
            },
        ]);
    };

    const removeVariation = (index: number) => {
        const newVariations = [...data.variations];
        newVariations.splice(index, 1);
        setData('variations', newVariations);
    };

    const updateVariation = (index: number, field: string, value: any) => {
        const newVariations = [...data.variations];
        (newVariations[index] as any)[field] = value;

        if (field === 'platform_type' && value !== 'gdrive') {
            (newVariations[index] as any).access_strategy = 'public_url';
        }

        setData('variations', newVariations);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/admin/products/${product.id}`);
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Produk', href: admin.products.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Produk | Admin" />

            <PageHeader
                title="Edit Produk"
                description={`Memperbarui detail untuk produk: ${product.title}`}
            >
                <Link
                    href={admin.products.index()}
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:p-8">
                <form onSubmit={submit} className="space-y-8">
                    {/* Informasi Dasar */}
                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="Informasi Dasar"
                            description="Tentukan nama, kategori, dan deskripsi produk Anda."
                        />

                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="grid gap-2 md:col-span-2">
                                <Label htmlFor="title">
                                    Judul Produk{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="title"
                                    value={data.title}
                                    onChange={(e) =>
                                        setData('title', e.target.value)
                                    }
                                    placeholder="Contoh: Template Presentasi Modern"
                                    required
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-2 md:col-span-2 md:max-w-md">
                                <Label htmlFor="category_id">
                                    Kategori{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={data.category_id}
                                    onValueChange={(value) =>
                                        setData('category_id', value)
                                    }
                                >
                                    <SelectTrigger id="category_id">
                                        <SelectValue placeholder="Pilih kategori" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((category) => (
                                            <SelectItem
                                                key={category.id}
                                                value={category.id.toString()}
                                            >
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.category_id} />
                            </div>

                            <div className="grid gap-2 md:col-span-2">
                                <Label htmlFor="demo_url">
                                    URL Live Demo (Opsional)
                                </Label>
                                <Input
                                    id="demo_url"
                                    type="url"
                                    value={data.demo_url}
                                    onChange={(e) =>
                                        setData('demo_url', e.target.value)
                                    }
                                    placeholder="https://preview.miguna.id/demo"
                                />
                                <p className="text-muted-foreground text-xs">
                                    Tautan live demo atau preview interaktif.
                                </p>
                                <InputError message={errors.demo_url} />
                            </div>

                            <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
                                <label className="border-border bg-muted/40 inline-flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3.5">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(data.is_active)}
                                        onChange={(e) =>
                                            setData(
                                                'is_active',
                                                e.target.checked,
                                            )
                                        }
                                        className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                    />
                                    <span className="text-foreground text-sm font-medium">
                                        Produk Aktif (Tampil di Katalog Publik)
                                    </span>
                                </label>

                                <div className="border-border bg-muted/40 space-y-3 rounded-xl border p-3.5">
                                    <label className="inline-flex w-full cursor-pointer items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(data.is_featured)}
                                            onChange={(e) =>
                                                setData(
                                                    'is_featured',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                        />
                                        <span className="text-foreground text-sm font-medium">
                                            Tandai sebagai Produk Unggulan
                                        </span>
                                    </label>
                                    {data.is_featured && (
                                        <div>
                                            <Label
                                                htmlFor="featured_order"
                                                className="mb-1 block text-xs"
                                            >
                                                Urutan Tampil di Beranda
                                                (Opsional)
                                            </Label>
                                            <Input
                                                id="featured_order"
                                                type="number"
                                                min={1}
                                                max={9999}
                                                value={data.featured_order}
                                                onChange={(e) =>
                                                    setData(
                                                        'featured_order',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: 1"
                                            />
                                            <InputError
                                                message={errors.featured_order}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-2 md:col-span-2">
                                <Label>Deskripsi Produk</Label>
                                <TrixEditor
                                    value={data.description}
                                    onChange={(html) =>
                                        setData('description', html)
                                    }
                                    placeholder="Tuliskan deskripsi lengkap, fitur, dan spesifikasi produk Anda..."
                                />
                                <InputError message={errors.description} />
                            </div>
                        </div>
                    </section>

                    <Separator />

                    {/* Media */}
                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="Gambar Sampul"
                            description="Unggah gambar utama baru jika ingin mengganti yang lama."
                        />

                        <div className="grid gap-6 md:grid-cols-2">
                            {product.cover_image && (
                                <div className="grid gap-2">
                                    <Label>Gambar Saat Ini</Label>
                                    <div className="border-border h-40 w-40 overflow-hidden rounded-xl border">
                                        <img
                                            src={`/storage/${product.cover_image}`}
                                            alt={product.title}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="grid gap-2 md:max-w-md">
                                <Label htmlFor="cover_image">
                                    Ganti Gambar Cover (Max: 2MB)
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
                                <p className="text-muted-foreground mt-1 text-xs">
                                    Kosongkan jika tidak ingin mengubah gambar.
                                </p>
                                <InputError message={errors.cover_image} />
                            </div>
                        </div>

                        <div className="border-border space-y-4 border-t pt-4">
                            <Label htmlFor="gallery_images">
                                Galeri Gambar Tambahan (Opsional, Maks. 8)
                            </Label>

                            {data.existing_images.length > 0 && (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                    {data.existing_images.map(
                                        (img: any, idx: number) => (
                                            <div
                                                key={img.id}
                                                className="border-border bg-muted/40 space-y-2 rounded-xl border p-2"
                                            >
                                                <div className="border-border group relative aspect-video overflow-hidden rounded-lg border">
                                                    <img
                                                        src={`/storage/${img.image_path}`}
                                                        alt={
                                                            img.alt_text ||
                                                            product.title
                                                        }
                                                        className="h-full w-full object-cover"
                                                    />
                                                    <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            disabled={idx === 0}
                                                            onClick={() => {
                                                                const list = [
                                                                    ...data.existing_images,
                                                                ];
                                                                [
                                                                    list[
                                                                        idx - 1
                                                                    ],
                                                                    list[idx],
                                                                ] = [
                                                                    list[idx],
                                                                    list[
                                                                        idx - 1
                                                                    ],
                                                                ];
                                                                setData(
                                                                    'existing_images',
                                                                    list.map(
                                                                        (
                                                                            item,
                                                                            i,
                                                                        ) => ({
                                                                            ...item,
                                                                            sort_order:
                                                                                i,
                                                                        }),
                                                                    ),
                                                                );
                                                            }}
                                                            className="rounded-full bg-black/70 p-1 text-white disabled:opacity-40"
                                                            title="Geser ke kiri"
                                                        >
                                                            <ChevronLeft className="h-3 w-3" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                idx ===
                                                                data
                                                                    .existing_images
                                                                    .length -
                                                                    1
                                                            }
                                                            onClick={() => {
                                                                const list = [
                                                                    ...data.existing_images,
                                                                ];
                                                                [
                                                                    list[
                                                                        idx + 1
                                                                    ],
                                                                    list[idx],
                                                                ] = [
                                                                    list[idx],
                                                                    list[
                                                                        idx + 1
                                                                    ],
                                                                ];
                                                                setData(
                                                                    'existing_images',
                                                                    list.map(
                                                                        (
                                                                            item,
                                                                            i,
                                                                        ) => ({
                                                                            ...item,
                                                                            sort_order:
                                                                                i,
                                                                        }),
                                                                    ),
                                                                );
                                                            }}
                                                            className="rounded-full bg-black/70 p-1 text-white disabled:opacity-40"
                                                            title="Geser ke kanan"
                                                        >
                                                            <ChevronRight className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const remaining =
                                                                data.existing_images
                                                                    .filter(
                                                                        (
                                                                            item: any,
                                                                        ) =>
                                                                            item.id !==
                                                                            img.id,
                                                                    )
                                                                    .map(
                                                                        (
                                                                            item: any,
                                                                            i: number,
                                                                        ) => ({
                                                                            ...item,
                                                                            sort_order:
                                                                                i,
                                                                        }),
                                                                    );
                                                            setData((prev) => ({
                                                                ...prev,
                                                                existing_images:
                                                                    remaining,
                                                                removed_image_ids:
                                                                    [
                                                                        ...prev.removed_image_ids,
                                                                        img.id,
                                                                    ],
                                                            }));
                                                        }}
                                                        className="absolute top-1.5 right-1.5 rounded-full bg-red-600 p-1 text-white shadow-sm transition-transform hover:scale-105"
                                                        title="Hapus gambar galeri"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                                <Input
                                                    type="text"
                                                    value={img.alt_text}
                                                    onChange={(e) => {
                                                        const list = [
                                                            ...data.existing_images,
                                                        ];
                                                        list[idx] = {
                                                            ...list[idx],
                                                            alt_text:
                                                                e.target.value,
                                                        };
                                                        setData(
                                                            'existing_images',
                                                            list,
                                                        );
                                                    }}
                                                    placeholder="Alt text / deskripsi gambar"
                                                    className="h-8 rounded-lg px-2.5 py-1 text-xs"
                                                />
                                            </div>
                                        ),
                                    )}
                                </div>
                            )}

                            <Input
                                id="gallery_images"
                                type="file"
                                multiple
                                accept="image/*"
                                onChange={(e) => {
                                    const files = e.target.files
                                        ? Array.from(e.target.files).slice(0, 8)
                                        : [];
                                    const nextImages = [
                                        ...data.gallery_images,
                                        ...files,
                                    ].slice(0, 8);
                                    const nextAlts = [
                                        ...data.gallery_alts,
                                        ...files.map(() => ''),
                                    ].slice(0, 8);
                                    setData((prev) => ({
                                        ...prev,
                                        gallery_images: nextImages,
                                        gallery_alts: nextAlts,
                                    }));
                                }}
                                className="md:max-w-md"
                            />
                            {data.gallery_images.length > 0 && (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                    {data.gallery_images.map((file, idx) => (
                                        <div
                                            key={`${file.name}-${idx}`}
                                            className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50/30 p-2 dark:border-emerald-800 dark:bg-emerald-950/20"
                                        >
                                            <div className="group relative aspect-video overflow-hidden rounded-lg border border-emerald-300 dark:border-emerald-800">
                                                <FilePreviewImage
                                                    file={file}
                                                    alt={
                                                        data.gallery_alts[
                                                            idx
                                                        ] || `Baru ${idx + 1}`
                                                    }
                                                    className="h-full w-full object-cover"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setData((prev) => ({
                                                            ...prev,
                                                            gallery_images:
                                                                prev.gallery_images.filter(
                                                                    (_, i) =>
                                                                        i !==
                                                                        idx,
                                                                ),
                                                            gallery_alts:
                                                                prev.gallery_alts.filter(
                                                                    (_, i) =>
                                                                        i !==
                                                                        idx,
                                                                ),
                                                        }))
                                                    }
                                                    className="absolute top-1.5 right-1.5 rounded-full bg-black/75 p-1 text-white"
                                                    title="Batal unggah"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <Input
                                                type="text"
                                                value={
                                                    data.gallery_alts[idx] || ''
                                                }
                                                onChange={(e) => {
                                                    const nextAlts = [
                                                        ...data.gallery_alts,
                                                    ];
                                                    nextAlts[idx] =
                                                        e.target.value;
                                                    setData(
                                                        'gallery_alts',
                                                        nextAlts,
                                                    );
                                                }}
                                                placeholder={`Alt text baru ${idx + 1}`}
                                                className="h-8 rounded-lg px-2.5 py-1 text-xs"
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                            <InputError message={errors.gallery_images} />
                        </div>
                    </section>

                    <Separator />

                    {/* Preview Assets: Cuplikan Sampel PDF & Code Sandbox */}
                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="Cuplikan Sampel & Code Sandbox (Opsional)"
                            description="Tampilkan cuplikan dokumen atau kode arsitektur di halaman produk tanpa harus meninggalkan website."
                        />

                        <div className="grid gap-6 md:grid-cols-2">
                            {/* Sampel PDF */}
                            <div className="space-y-3">
                                <Label htmlFor="preview_pdf">
                                    Unggah Berkas Sampel PDF (Excerpt)
                                </Label>
                                {product.preview_pdf &&
                                    !data.remove_preview_pdf && (
                                        <div className="border-border bg-muted/40 flex items-center gap-2 rounded-xl border p-3 text-xs">
                                            <BookOpen className="h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                            <span className="text-foreground truncate font-medium">
                                                {product.preview_pdf}
                                            </span>
                                            <a
                                                href={`/storage/${product.preview_pdf}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="ml-auto inline-flex shrink-0 items-center gap-1 text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                            >
                                                <ExternalLink className="h-3 w-3" />
                                                Lihat
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        'remove_preview_pdf',
                                                        true,
                                                    )
                                                }
                                                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                Hapus
                                            </button>
                                        </div>
                                    )}
                                {product.preview_pdf &&
                                    data.remove_preview_pdf && (
                                        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                            <span>
                                                Sampel PDF akan dihapus saat
                                                perubahan disimpan.
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        'remove_preview_pdf',
                                                        false,
                                                    )
                                                }
                                                className="shrink-0 cursor-pointer font-semibold underline"
                                            >
                                                Batalkan
                                            </button>
                                        </div>
                                    )}
                                <Input
                                    id="preview_pdf"
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    onChange={(e) => {
                                        const file = e.target.files
                                            ? e.target.files[0]
                                            : null;
                                        setData((prev) => ({
                                            ...prev,
                                            preview_pdf: file,
                                            remove_preview_pdf: file
                                                ? false
                                                : prev.remove_preview_pdf,
                                        }));
                                    }}
                                />
                                <p className="text-muted-foreground text-xs">
                                    {product.preview_pdf
                                        ? 'Unggah file PDF baru jika ingin mengganti sampel yang sudah ada (Max 10MB).'
                                        : 'Maksimal 10MB (.pdf). Calon pembeli dapat membaca sampel beberapa halaman lewat popup viewer interaktif.'}
                                </p>
                                <InputError message={errors.preview_pdf} />
                            </div>

                            {/* Bahasa Cuplikan Kode */}
                            <div className="space-y-3">
                                <Label htmlFor="code_snippet_lang">
                                    Bahasa Pemrograman Cuplikan
                                </Label>
                                <NativeSelect
                                    id="code_snippet_lang"
                                    value={data.code_snippet_lang}
                                    onChange={(e) =>
                                        setData(
                                            'code_snippet_lang',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="php">PHP</option>
                                    <option value="typescript">
                                        TypeScript
                                    </option>
                                    <option value="javascript">
                                        JavaScript
                                    </option>
                                    <option value="python">Python</option>
                                    <option value="bash">Bash / Shell</option>
                                    <option value="html">HTML / Blade</option>
                                    <option value="sql">SQL</option>
                                    <option value="json">JSON</option>
                                </NativeSelect>
                                <p className="text-muted-foreground text-xs">
                                    Label bahasa yang akan ditampilkan pada
                                    terminal sandbox.
                                </p>
                                <InputError
                                    message={errors.code_snippet_lang}
                                />
                            </div>
                        </div>

                        {/* Cuplikan Kode Textarea */}
                        <div className="space-y-2">
                            <Label htmlFor="code_snippet">
                                Isi Cuplikan Kode (Code Sandbox Demo)
                            </Label>
                            <Textarea
                                id="code_snippet"
                                rows={6}
                                value={data.code_snippet}
                                onChange={(e) =>
                                    setData('code_snippet', e.target.value)
                                }
                                className="font-mono"
                                placeholder="// Contoh struktur class, cuplikan fungsi penting, atau integrasi API..."
                            />
                            <p className="text-muted-foreground text-xs">
                                Akan dirender dalam terminal mockup dengan
                                tombol 1-klik salin kode.
                            </p>
                            <InputError message={errors.code_snippet} />
                        </div>
                    </section>

                    <Separator />

                    {/* SEO Produk */}
                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="SEO Mesin Pencari (Opsional)"
                            description="Atur judul dan deskripsi meta kustom untuk halaman produk di hasil pencarian Google."
                        />

                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="meta_title">Meta Title</Label>
                                <Input
                                    id="meta_title"
                                    type="text"
                                    value={data.meta_title}
                                    onChange={(e) =>
                                        setData('meta_title', e.target.value)
                                    }
                                    placeholder="Kosongkan untuk memakai judul produk otomatis"
                                />
                                <InputError message={errors.meta_title} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="meta_description">
                                    Meta Description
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
                                    placeholder="Kosongkan untuk memakai ringkasan deskripsi produk"
                                />
                                <InputError message={errors.meta_description} />
                            </div>
                        </div>
                    </section>

                    <Separator />

                    {/* Variasi & File Utama */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between">
                            <Heading
                                variant="small"
                                title="Harga & Variasi File Digital"
                                description="Atur harga dan unggah file untuk berbagai lisensi/variasi produk."
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addVariation}
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Tambah Variasi
                            </Button>
                        </div>

                        {typeof errors === 'object' &&
                            Object.keys(errors).some((k) =>
                                k.startsWith('variations'),
                            ) && (
                                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/30">
                                    <p className="text-sm font-medium text-red-700 dark:text-red-400">
                                        Terdapat kesalahan pada isian variasi.
                                        Harap periksa kolom di bawah.
                                    </p>
                                </div>
                            )}

                        <div className="space-y-6">
                            {data.variations.map(
                                (variation: any, index: number) => (
                                    <div
                                        key={index}
                                        className="border-border bg-muted/40 relative rounded-xl border p-6"
                                    >
                                        {data.variations.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeVariation(index)
                                                }
                                                className="border-border bg-card text-muted-foreground absolute -top-3 -right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-900 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                <span className="sr-only">
                                                    Hapus variasi
                                                </span>
                                            </button>
                                        )}

                                        <div className="grid gap-6 md:grid-cols-2">
                                            <div className="grid gap-2">
                                                <Label>
                                                    Nama Variasi / Lisensi{' '}
                                                    <span className="text-red-500">
                                                        *
                                                    </span>
                                                </Label>
                                                <Input
                                                    value={variation.name}
                                                    onChange={(e) =>
                                                        updateVariation(
                                                            index,
                                                            'name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Contoh: Personal License"
                                                    required
                                                />
                                                <InputError
                                                    message={
                                                        (errors as any)[
                                                            `variations.${index}.name`
                                                        ]
                                                    }
                                                />
                                            </div>

                                            <div className="grid gap-2">
                                                <Label>
                                                    Harga (Rp){' '}
                                                    <span className="text-red-500">
                                                        *
                                                    </span>
                                                </Label>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    value={variation.price}
                                                    onChange={(e) =>
                                                        updateVariation(
                                                            index,
                                                            'price',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="0"
                                                    required
                                                />
                                                <InputError
                                                    message={
                                                        (errors as any)[
                                                            `variations.${index}.price`
                                                        ]
                                                    }
                                                />
                                            </div>

                                            <div className="grid gap-2">
                                                <Label>
                                                    Platform Produk{' '}
                                                    <span className="text-red-500">
                                                        *
                                                    </span>
                                                </Label>
                                                <Select
                                                    value={
                                                        variation.platform_type
                                                    }
                                                    onValueChange={(value) =>
                                                        updateVariation(
                                                            index,
                                                            'platform_type',
                                                            value,
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Pilih Platform Produk" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="gdrive">
                                                            Google Drive (PDF /
                                                            Folder)
                                                        </SelectItem>
                                                        <SelectItem value="gsheet">
                                                            Google Sheet
                                                            (Template / Apps
                                                            Script)
                                                        </SelectItem>
                                                        <SelectItem value="canva">
                                                            Canva (Template
                                                            Desain)
                                                        </SelectItem>
                                                        <SelectItem value="webapp">
                                                            Web App / Repository
                                                            / ZIP Cloud
                                                        </SelectItem>
                                                        <SelectItem value="other">
                                                            Tautan Lainnya
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <InputError
                                                    message={
                                                        (errors as any)[
                                                            `variations.${index}.platform_type`
                                                        ]
                                                    }
                                                />
                                            </div>

                                            <div className="grid gap-2">
                                                <Label>Strategi Akses</Label>
                                                <Select
                                                    value={
                                                        variation.access_strategy
                                                    }
                                                    onValueChange={(value) =>
                                                        updateVariation(
                                                            index,
                                                            'access_strategy',
                                                            value,
                                                        )
                                                    }
                                                    disabled={
                                                        variation.platform_type !==
                                                        'gdrive'
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Pilih Strategi Akses" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="public_url">
                                                            Tautan Langsung
                                                            (Public / Copy Link)
                                                        </SelectItem>
                                                        {variation.platform_type ===
                                                            'gdrive' && (
                                                            <SelectItem value="gdrive_restricted">
                                                                Google Drive
                                                                Terbatas (Izin
                                                                per Email
                                                                Pembeli)
                                                            </SelectItem>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-muted-foreground text-xs">
                                                    {variation.access_strategy ===
                                                    'gdrive_restricted'
                                                        ? 'Izin Viewer Google Drive diberikan otomatis ke email Google pembeli setelah lunas.'
                                                        : 'Cocok untuk tautan /copy Google Sheet, template Canva, atau folder Drive standar.'}
                                                </p>
                                            </div>

                                            <div className="grid gap-2 md:col-span-2">
                                                <Label>
                                                    URL / Tautan Produk{' '}
                                                    <span className="text-red-500">
                                                        *
                                                    </span>
                                                </Label>
                                                <Input
                                                    type="url"
                                                    value={variation.file_url}
                                                    onChange={(e) =>
                                                        updateVariation(
                                                            index,
                                                            'file_url',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="https://drive.google.com/drive/folders/... atau https://docs.google.com/spreadsheets/d/.../copy"
                                                    required
                                                />
                                                {variation.platform_type ===
                                                    'gsheet' &&
                                                    variation.file_url.includes(
                                                        '/edit',
                                                    ) &&
                                                    !variation.file_url.includes(
                                                        '/copy',
                                                    ) && (
                                                        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                                            Perhatian: Tautan
                                                            Google Sheet
                                                            mengandung /edit.
                                                            Ubah ke /copy atau
                                                            /template/preview
                                                            agar pembeli
                                                            menyalin template
                                                            tanpa mengubah
                                                            berkas master.
                                                        </p>
                                                    )}
                                                {variation.platform_type ===
                                                    'canva' &&
                                                    variation.file_url &&
                                                    !variation.file_url.includes(
                                                        'template',
                                                    ) && (
                                                        <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                                                            Tips Canva: Gunakan
                                                            Template Link resmi
                                                            Canva agar pembeli
                                                            menduplikasi desain
                                                            ke akun mereka
                                                            sendiri.
                                                        </p>
                                                    )}
                                                <p className="text-muted-foreground text-xs">
                                                    Semua produk dikirim melalui
                                                    tautan cloud. Tautan ini
                                                    disembunyikan dari publik
                                                    dan dibuka melalui pengalih
                                                    akses berotorisasi.
                                                </p>
                                                <InputError
                                                    message={
                                                        (errors as any)[
                                                            `variations.${index}.file_url`
                                                        ]
                                                    }
                                                />
                                            </div>

                                            <div className="border-border bg-card grid gap-4 rounded-xl border p-4 sm:grid-cols-2 md:col-span-2">
                                                <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(
                                                            variation.is_active ??
                                                            true,
                                                        )}
                                                        onChange={(e) =>
                                                            updateVariation(
                                                                index,
                                                                'is_active',
                                                                e.target
                                                                    .checked,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary rounded"
                                                    />
                                                    <span className="text-foreground font-medium">
                                                        Variasi Aktif (Tersedia
                                                        untuk dibeli)
                                                    </span>
                                                </label>
                                                <label className="flex cursor-pointer items-start gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={
                                                            variation.requires_license_key
                                                        }
                                                        onChange={(e) =>
                                                            updateVariation(
                                                                index,
                                                                'requires_license_key',
                                                                e.target
                                                                    .checked,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary mt-0.5 rounded"
                                                    />
                                                    <span className="text-sm">
                                                        <span className="text-foreground block font-medium">
                                                            Terbitkan Kode
                                                            Lisensi Otomatis
                                                        </span>
                                                        <span className="text-muted-foreground block text-xs">
                                                            Untuk Google Sheet
                                                            Apps Script atau Web
                                                            App yang
                                                            memverifikasi kunci
                                                            ke API Miguna.
                                                        </span>
                                                    </span>
                                                </label>

                                                {variation.requires_license_key && (
                                                    <div className="grid gap-1.5">
                                                        <Label className="text-xs">
                                                            Batas Aktivasi
                                                            (Spreadsheet ID /
                                                            Domain)
                                                        </Label>
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            max={50}
                                                            value={
                                                                variation.max_activations
                                                            }
                                                            onChange={(e) =>
                                                                updateVariation(
                                                                    index,
                                                                    'max_activations',
                                                                    Number(
                                                                        e.target
                                                                            .value ||
                                                                            1,
                                                                    ),
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ),
                            )}
                        </div>
                    </section>

                    <div className="border-border flex items-center justify-end gap-3 border-t pt-6">
                        <Button type="button" variant="outline" asChild>
                            <Link href={admin.products.index()}>Batal</Link>
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                        >
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
