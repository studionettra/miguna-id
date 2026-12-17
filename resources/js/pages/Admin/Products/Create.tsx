import { Head, useForm, Link } from '@inertiajs/react';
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
import {
    ArrowLeft,
    Save,
    Plus,
    Trash2,
    Layers,
    BookOpen,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import admin from '@/routes/admin';

export default function CreateProduct({ categories }: { categories: any[] }) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        category_id: '',
        description: '',
        meta_title: '',
        meta_description: '',
        demo_url: '',
        cover_image: null as File | null,
        gallery_images: [] as File[],
        gallery_alts: [] as string[],
        preview_pdf: null as File | null,
        code_snippet: '',
        code_snippet_lang: 'php',
        is_active: true,
        is_featured: false,
        featured_order: '',
        variations: [
            {
                name: 'Lisensi Personal',
                price: '',
                delivery_type: 'url',
                platform_type: 'gdrive',
                access_strategy: 'public_url',
                requires_license_key: false,
                max_activations: 1,
                file_url: '',
            },
        ],
    });

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Produk', href: admin.products.index() },
        { title: 'Tambah', href: '#' },
    ];

    const addVariation = () => {
        setData('variations', [
            ...data.variations,
            {
                name: '',
                price: '',
                delivery_type: 'url',
                platform_type: 'gdrive',
                access_strategy: 'public_url',
                requires_license_key: false,
                max_activations: 1,
                file_url: '',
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
        post('/admin/products');
    };

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Produk | Admin" />

            <PageHeader
                title="Tambah Produk Baru"
                description="Isi detail produk digital, cover gambar, harga, dan file yang akan dijual."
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
                    {/* Top Section: Basic Info */}
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                        <div className="space-y-6 md:col-span-2">
                            <div className="grid gap-2">
                                <Label htmlFor="title">
                                    Judul Produk{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="title"
                                    type="text"
                                    value={data.title}
                                    onChange={(e) =>
                                        setData('title', e.target.value)
                                    }
                                    placeholder="Contoh: Template Presentasi Modern"
                                    required
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-2">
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

                        <div className="space-y-6">
                            <div className="grid gap-2">
                                <Label htmlFor="category_id">
                                    Kategori Produk{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <NativeSelect
                                    id="category_id"
                                    value={data.category_id}
                                    onChange={(e) =>
                                        setData('category_id', e.target.value)
                                    }
                                    required
                                >
                                    <option value="">
                                        Pilih Kategori Produk
                                    </option>
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id.toString()}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError message={errors.category_id} />
                            </div>

                            <div className="grid gap-2">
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
                                    Tautan preview interaktif atau situs live
                                    demo.
                                </p>
                                <InputError message={errors.demo_url} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="cover_image">
                                    Cover Gambar (Max: 2MB){' '}
                                    <span className="text-red-500">*</span>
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
                                    required
                                />
                                {data.cover_image && (
                                    <div className="border-border relative mt-1 aspect-video w-full overflow-hidden rounded-xl border">
                                        <FilePreviewImage
                                            file={data.cover_image}
                                            alt="Preview"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                )}
                                <InputError message={errors.cover_image} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="gallery_images">
                                    Galeri Gambar Tambahan (Opsional, Maks. 8)
                                </Label>
                                <Input
                                    id="gallery_images"
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={(e) => {
                                        const files = e.target.files
                                            ? Array.from(e.target.files).slice(
                                                  0,
                                                  8,
                                              )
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
                                />
                                {data.gallery_images.length > 0 && (
                                    <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {data.gallery_images.map(
                                            (file, idx) => (
                                                <div
                                                    key={`${file.name}-${idx}`}
                                                    className="border-border bg-muted/40 space-y-2 rounded-xl border p-2"
                                                >
                                                    <div className="border-border group relative aspect-video overflow-hidden rounded-lg border">
                                                        <FilePreviewImage
                                                            file={file}
                                                            alt={
                                                                data
                                                                    .gallery_alts[
                                                                    idx
                                                                ] ||
                                                                `Galeri ${idx + 1}`
                                                            }
                                                            className="h-full w-full object-cover"
                                                        />
                                                        <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    idx === 0
                                                                }
                                                                onClick={() => {
                                                                    const imgs =
                                                                        [
                                                                            ...data.gallery_images,
                                                                        ];
                                                                    const alts =
                                                                        [
                                                                            ...data.gallery_alts,
                                                                        ];
                                                                    [
                                                                        imgs[
                                                                            idx -
                                                                                1
                                                                        ],
                                                                        imgs[
                                                                            idx
                                                                        ],
                                                                    ] = [
                                                                        imgs[
                                                                            idx
                                                                        ],
                                                                        imgs[
                                                                            idx -
                                                                                1
                                                                        ],
                                                                    ];
                                                                    [
                                                                        alts[
                                                                            idx -
                                                                                1
                                                                        ],
                                                                        alts[
                                                                            idx
                                                                        ],
                                                                    ] = [
                                                                        alts[
                                                                            idx
                                                                        ],
                                                                        alts[
                                                                            idx -
                                                                                1
                                                                        ],
                                                                    ];
                                                                    setData(
                                                                        (
                                                                            prev,
                                                                        ) => ({
                                                                            ...prev,
                                                                            gallery_images:
                                                                                imgs,
                                                                            gallery_alts:
                                                                                alts,
                                                                        }),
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
                                                                        .gallery_images
                                                                        .length -
                                                                        1
                                                                }
                                                                onClick={() => {
                                                                    const imgs =
                                                                        [
                                                                            ...data.gallery_images,
                                                                        ];
                                                                    const alts =
                                                                        [
                                                                            ...data.gallery_alts,
                                                                        ];
                                                                    [
                                                                        imgs[
                                                                            idx +
                                                                                1
                                                                        ],
                                                                        imgs[
                                                                            idx
                                                                        ],
                                                                    ] = [
                                                                        imgs[
                                                                            idx
                                                                        ],
                                                                        imgs[
                                                                            idx +
                                                                                1
                                                                        ],
                                                                    ];
                                                                    [
                                                                        alts[
                                                                            idx +
                                                                                1
                                                                        ],
                                                                        alts[
                                                                            idx
                                                                        ],
                                                                    ] = [
                                                                        alts[
                                                                            idx
                                                                        ],
                                                                        alts[
                                                                            idx +
                                                                                1
                                                                        ],
                                                                    ];
                                                                    setData(
                                                                        (
                                                                            prev,
                                                                        ) => ({
                                                                            ...prev,
                                                                            gallery_images:
                                                                                imgs,
                                                                            gallery_alts:
                                                                                alts,
                                                                        }),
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
                                                            onClick={() =>
                                                                setData(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        gallery_images:
                                                                            prev.gallery_images.filter(
                                                                                (
                                                                                    _,
                                                                                    i,
                                                                                ) =>
                                                                                    i !==
                                                                                    idx,
                                                                            ),
                                                                        gallery_alts:
                                                                            prev.gallery_alts.filter(
                                                                                (
                                                                                    _,
                                                                                    i,
                                                                                ) =>
                                                                                    i !==
                                                                                    idx,
                                                                            ),
                                                                    }),
                                                                )
                                                            }
                                                            className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white"
                                                            title="Hapus gambar"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                    <Input
                                                        type="text"
                                                        value={
                                                            data.gallery_alts[
                                                                idx
                                                            ] || ''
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
                                                        placeholder={`Alt text / keterangan gambar ${idx + 1}`}
                                                        className="h-8 rounded-lg px-2.5 py-1 text-xs"
                                                    />
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}
                                <InputError message={errors.gallery_images} />
                            </div>

                            <div className="space-y-3">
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
                                        Publikasikan Produk (Aktif)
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
                                        <div className="grid gap-1.5">
                                            <Label
                                                htmlFor="featured_order"
                                                className="text-xs"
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
                                                className="h-9"
                                            />
                                            <p className="text-muted-foreground text-xs">
                                                Angka lebih kecil tampil lebih
                                                awal. Kosongkan untuk urut
                                                otomatis terbaru.
                                            </p>
                                            <InputError
                                                message={errors.featured_order}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Preview Assets: Cuplikan PDF & Code Sandbox */}
                    <div className="border-border bg-muted/40 space-y-6 rounded-2xl border p-6 lg:p-7">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-[#ED2144]/10 p-2.5 text-[#ED2144] dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                <BookOpen className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-foreground text-base font-semibold">
                                    Cuplikan Sampel &amp; Sandbox (Opsional)
                                </h3>
                                <p className="text-muted-foreground text-sm">
                                    Tampilkan cuplikan dokumen atau kode
                                    arsitektur di halaman produk tanpa harus
                                    meninggalkan website.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            {/* Sampel PDF */}
                            <div className="grid gap-2">
                                <Label htmlFor="preview_pdf">
                                    Unggah Berkas Sampel PDF (Excerpt)
                                </Label>
                                <Input
                                    id="preview_pdf"
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    onChange={(e) =>
                                        setData(
                                            'preview_pdf',
                                            e.target.files
                                                ? e.target.files[0]
                                                : null,
                                        )
                                    }
                                />
                                <p className="text-muted-foreground text-xs">
                                    Maksimal 10MB (.pdf). Calon pembeli dapat
                                    membaca sampel beberapa halaman lewat popup
                                    viewer interaktif.
                                </p>
                                <InputError message={errors.preview_pdf} />
                            </div>

                            {/* Bahasa Cuplikan Kode */}
                            <div className="grid gap-2">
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
                        <div className="grid gap-2">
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
                    </div>

                    {/* SEO Section */}
                    <div className="border-border bg-muted/40 grid grid-cols-1 gap-6 rounded-2xl border p-6 md:grid-cols-2 lg:p-7">
                        <div className="grid gap-2">
                            <Label htmlFor="meta_title">
                                Meta Title (SEO, Opsional)
                            </Label>
                            <Input
                                id="meta_title"
                                type="text"
                                value={data.meta_title}
                                onChange={(e) =>
                                    setData('meta_title', e.target.value)
                                }
                                placeholder="Kosongkan untuk menggunakan judul produk otomatis"
                            />
                            <InputError message={errors.meta_title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="meta_description">
                                Meta Description (SEO, Opsional)
                            </Label>
                            <Textarea
                                id="meta_description"
                                rows={2}
                                value={data.meta_description}
                                onChange={(e) =>
                                    setData('meta_description', e.target.value)
                                }
                                className="min-h-10"
                                placeholder="Kosongkan untuk menggunakan ringkasan deskripsi produk"
                            />
                            <InputError message={errors.meta_description} />
                        </div>
                    </div>

                    {/* Middle Section: Variasi & File Utama */}
                    <div className="border-border bg-muted/40 space-y-6 rounded-2xl border p-6 lg:p-7">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-[#ED2144]/10 p-2.5 text-[#ED2144] dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                    <Layers className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-foreground text-base font-semibold">
                                        Harga, Lisensi &amp; File Digital
                                    </h3>
                                    <p className="text-muted-foreground text-sm">
                                        Atur harga serta tipe pengiriman file
                                        untuk variasi lisensi produk ini.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={addVariation}
                                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#ED2144]/10 px-4 py-2 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-[#ED2144]/20 dark:bg-[#ED2144]/20 dark:text-[#F85A89] dark:hover:bg-[#ED2144]/30"
                            >
                                <Plus className="mr-1.5 h-4 w-4" />
                                Tambah Lisensi/Variasi
                            </button>
                        </div>

                        {typeof errors === 'object' &&
                            Object.keys(errors).some((k) =>
                                k.startsWith('variations'),
                            ) && (
                                <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/30">
                                    <p className="text-sm font-medium text-red-700 dark:text-red-400">
                                        Terdapat kesalahan pada isian variasi di
                                        bawah. Harap periksa kolom harga dan
                                        nama lisensi.
                                    </p>
                                </div>
                            )}

                        <div className="space-y-6">
                            {data.variations.map((variation, index) => (
                                <div
                                    key={index}
                                    className="border-border bg-card relative space-y-6 rounded-xl border p-6 shadow-2xs"
                                >
                                    {data.variations.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeVariation(index)
                                            }
                                            className="border-border bg-card text-muted-foreground absolute -top-3 -right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-900 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                            title="Hapus variasi ini"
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
                                                Nama Lisensi / Variasi{' '}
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
                                                placeholder="Contoh: 150000"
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
                                            <NativeSelect
                                                value={variation.platform_type}
                                                onChange={(e) =>
                                                    updateVariation(
                                                        index,
                                                        'platform_type',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                <option value="gdrive">
                                                    Google Drive (PDF / Folder)
                                                </option>
                                                <option value="gsheet">
                                                    Google Sheet (Template /
                                                    Apps Script)
                                                </option>
                                                <option value="canva">
                                                    Canva (Template Desain)
                                                </option>
                                                <option value="webapp">
                                                    Web App / Repository / ZIP
                                                    Cloud
                                                </option>
                                                <option value="other">
                                                    Tautan Lainnya
                                                </option>
                                            </NativeSelect>
                                            <InputError
                                                message={
                                                    (errors as any)[
                                                        `variations.${index}.platform_type`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label>Strategi Akses Tautan</Label>
                                            <NativeSelect
                                                value={
                                                    variation.access_strategy
                                                }
                                                onChange={(e) =>
                                                    updateVariation(
                                                        index,
                                                        'access_strategy',
                                                        e.target.value,
                                                    )
                                                }
                                                disabled={
                                                    variation.platform_type !==
                                                    'gdrive'
                                                }
                                            >
                                                <option value="public_url">
                                                    Tautan Langsung (Public /
                                                    Copy Link)
                                                </option>
                                                {variation.platform_type ===
                                                    'gdrive' && (
                                                    <option value="gdrive_restricted">
                                                        Google Drive Terbatas
                                                        (Izin per Email Pembeli)
                                                    </option>
                                                )}
                                            </NativeSelect>
                                            <p className="text-muted-foreground text-xs">
                                                {variation.access_strategy ===
                                                'gdrive_restricted'
                                                    ? 'Sistem memberikan izin Viewer otomatis ke email Google pembeli setelah pesanan Lunas.'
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
                                                        Perhatian: Tautan Google
                                                        Sheet masih berakhiran
                                                        /edit. Ubah ke /copy
                                                        atau /template/preview
                                                        agar pembeli menyalin
                                                        template tanpa mengubah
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
                                                        menduplikasi desain ke
                                                        akun mereka sendiri.
                                                    </p>
                                                )}
                                            <p className="text-muted-foreground text-xs">
                                                Semua pengiriman produk
                                                menggunakan tautan cloud (tanpa
                                                unggah berkas ke server). Tautan
                                                disembunyikan dari publik dan
                                                hanya dibuka melalui pengalih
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

                                        <div className="border-border bg-muted/40 grid gap-4 rounded-xl border p-4 sm:grid-cols-2 md:col-span-2">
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
                                                            e.target.checked,
                                                        )
                                                    }
                                                    className="border-border text-primary focus:ring-primary mt-0.5 rounded"
                                                />
                                                <span className="text-sm">
                                                    <span className="text-foreground block font-medium">
                                                        Terbitkan Kode Lisensi
                                                        Otomatis
                                                    </span>
                                                    <span className="text-muted-foreground block text-xs">
                                                        Cocok untuk Google Sheet
                                                        Apps Script atau Web App
                                                        yang memverifikasi kunci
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
                                                        className="h-9"
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Form Actions */}
                    <div className="border-border flex justify-end gap-3 border-t pt-6">
                        <Button type="button" variant="outline" asChild>
                            <Link href={admin.products.index()}>Batal</Link>
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                        >
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Produk'}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
