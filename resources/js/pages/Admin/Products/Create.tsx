import { Head, useForm, Link } from '@inertiajs/react';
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
import {
    VariationDeliverablesEditor,
    type GuideOption,
    type VariationDeliverableDraft,
} from '@/components/admin/variation-deliverables-editor';
import {
    ArrowLeft,
    Save,
    Plus,
    Trash2,
    ChevronLeft,
    ChevronRight,
    ImagePlus,
} from 'lucide-react';
import admin from '@/routes/admin';

function slugifyProductPreview(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 240);
}

export default function CreateProduct({
    categories,
    availableGuides = [],
    baseProductUrl = 'https://miguna.id/products/',
}: {
    categories: any[];
    availableGuides?: GuideOption[];
    baseProductUrl?: string;
}) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        slug: '',
        category_id: '',
        description: '',
        meta_title: '',
        meta_description: '',
        demo_url: '',
        tags: '',
        cover_image: null as File | null,
        gallery_images: [] as File[],
        gallery_alts: [] as string[],
        is_active: true,
        is_featured: false,
        featured_order: '',
        variations: [
            {
                name: 'Lisensi Personal',
                price: '',
                compare_at_price: '',
                delivery_type: 'url',
                platform_type: 'gdrive',
                access_strategy: 'public_url',
                requires_license_key: false,
                max_activations: 1,
                file_url: '',
                summary: '',
                features: [] as string[],
                post_purchase_note: '',
                deliverables: [] as VariationDeliverableDraft[],
            },
        ],
    });

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Produk', href: admin.products.index() },
        { title: 'Tambah', href: '#' },
    ];

    const addVariation = () => {
        setData('variations', [
            ...data.variations,
            {
                name: '',
                price: '',
                compare_at_price: '',
                delivery_type: 'url',
                platform_type: 'gdrive',
                access_strategy: 'public_url',
                requires_license_key: false,
                max_activations: 1,
                file_url: '',
                summary: '',
                features: [] as string[],
                post_purchase_note: '',
                deliverables: [] as VariationDeliverableDraft[],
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

        if (
            field === 'platform_type' &&
            value !== 'gdrive' &&
            value !== 'gsheet'
        ) {
            (newVariations[index] as any).access_strategy = 'public_url';
        }

        setData('variations', newVariations);
    };

    const moveGalleryImage = (fromIndex: number, toIndex: number) => {
        const imgs = [...data.gallery_images];
        const alts = [...data.gallery_alts];
        [imgs[toIndex], imgs[fromIndex]] = [imgs[fromIndex], imgs[toIndex]];
        [alts[toIndex], alts[fromIndex]] = [alts[fromIndex], alts[toIndex]];
        setData((prev) => ({
            ...prev,
            gallery_images: imgs,
            gallery_alts: alts,
        }));
    };

    const removeGalleryImage = (index: number) => {
        setData((prev) => ({
            ...prev,
            gallery_images: prev.gallery_images.filter((_, i) => i !== index),
            gallery_alts: prev.gallery_alts.filter((_, i) => i !== index),
        }));
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/products');
    };

    const hasVariationErrors =
        typeof errors === 'object' &&
        Object.keys(errors).some((k) => k.startsWith('variations'));

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Produk | Admin" />

            <PageHeader
                title="Tambah Produk Baru"
                description="Isi detail produk digital, media gambar, varian, dan link akses."
            >
                <Link
                    href={admin.products.index()}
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
                    {/* Card 1: Informasi Produk */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Informasi Produk
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Judul dan deskripsi produk yang tampil di
                                halaman toko.
                            </p>
                        </div>

                        <div className="space-y-5">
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
                                    placeholder="Contoh: Paket Worksheet Aktivitas Anak PAUD"
                                    required
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="slug">Link Produk</Label>
                                <Input
                                    id="slug"
                                    type="text"
                                    value={data.slug}
                                    onChange={(e) =>
                                        setData('slug', e.target.value)
                                    }
                                    className="font-mono"
                                    placeholder="Contoh: paket-worksheet-anak-paud"
                                />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Jika kosong, dibuat otomatis dari judul
                                    produk.
                                </p>
                                <div className="border-border bg-muted/40 rounded-xl border px-3.5 py-2.5">
                                    <p className="text-muted-foreground text-[11px] font-medium">
                                        Tampilan Link
                                    </p>
                                    <p className="text-foreground mt-0.5 font-mono text-xs font-semibold break-all">
                                        {`${baseProductUrl}${
                                            slugifyProductPreview(data.slug) ||
                                            slugifyProductPreview(data.title) ||
                                            '(dibuat otomatis)'
                                        }`}
                                    </p>
                                </div>
                                <InputError message={errors.slug} />
                            </div>

                            <div className="grid gap-2">
                                <Label>Deskripsi Produk</Label>
                                <TrixEditor
                                    value={data.description}
                                    onChange={(html) =>
                                        setData('description', html)
                                    }
                                    placeholder="Tuliskan deskripsi, fitur, isi produk, dan cara pemakaian..."
                                />
                                <InputError message={errors.description} />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Media & Galeri Produk */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Media &amp; Galeri Produk
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Gunakan rasio 16:9 agar sampul dan pratinjau
                                    halaman tampil proporsional di katalog.
                                </p>
                            </div>
                            <span className="bg-muted text-muted-foreground shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium">
                                Galeri {data.gallery_images.length}/8
                            </span>
                        </div>

                        <div className="space-y-6">
                            {/* Cover Image */}
                            <div className="grid gap-2">
                                <Label htmlFor="cover_image">
                                    Gambar Cover (Maks. 2MB){' '}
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
                                    <div className="border-border bg-muted/30 relative mt-1 aspect-video max-w-md overflow-hidden rounded-xl border">
                                        <FilePreviewImage
                                            file={data.cover_image}
                                            alt="Pratinjau cover produk"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                )}
                                <InputError message={errors.cover_image} />
                            </div>

                            {/* Gallery Images */}
                            <div className="border-border/70 grid gap-3 border-t pt-5">
                                <div className="grid gap-2">
                                    <Label htmlFor="gallery_images">
                                        Galeri Gambar Tambahan (Maks. 8)
                                    </Label>
                                    <Input
                                        id="gallery_images"
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        onChange={(e) => {
                                            const files = e.target.files
                                                ? Array.from(
                                                      e.target.files,
                                                  ).slice(0, 8)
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
                                            e.target.value = '';
                                        }}
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Tampilkan cuplikan halaman worksheet,
                                        tampilan Google Sheet, slide Canva, atau
                                        aplikasi web (maks. 2MB per gambar).
                                    </p>
                                </div>

                                {data.gallery_images.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                        {data.gallery_images.map(
                                            (file, idx) => (
                                                <div
                                                    key={`${file.name}-${idx}`}
                                                    className="border-border bg-muted/25 space-y-2 rounded-xl border p-2.5"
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
                                                                onClick={() =>
                                                                    moveGalleryImage(
                                                                        idx,
                                                                        idx - 1,
                                                                    )
                                                                }
                                                                className="rounded-md bg-black/75 p-1 text-white transition-opacity hover:bg-black disabled:opacity-40"
                                                                title="Geser ke kiri"
                                                            >
                                                                <ChevronLeft className="h-3.5 w-3.5" />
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
                                                                onClick={() =>
                                                                    moveGalleryImage(
                                                                        idx,
                                                                        idx + 1,
                                                                    )
                                                                }
                                                                className="rounded-md bg-black/75 p-1 text-white transition-opacity hover:bg-black disabled:opacity-40"
                                                                title="Geser ke kanan"
                                                            >
                                                                <ChevronRight className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeGalleryImage(
                                                                    idx,
                                                                )
                                                            }
                                                            className="absolute top-1.5 right-1.5 rounded-md bg-black/75 p-1 text-white transition-colors hover:bg-red-600"
                                                            title="Hapus gambar"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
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
                                                        placeholder={`Keterangan gambar ${idx + 1}`}
                                                        className="h-8 rounded-lg px-2.5 py-1 text-xs"
                                                    />
                                                    <InputError
                                                        message={
                                                            (
                                                                errors as Record<
                                                                    string,
                                                                    string
                                                                >
                                                            )[
                                                                `gallery_images.${idx}`
                                                            ]
                                                        }
                                                    />
                                                </div>
                                            ),
                                        )}
                                    </div>
                                ) : (
                                    <div className="border-border/80 bg-muted/20 flex items-center gap-3 rounded-xl border border-dashed px-4 py-3 text-xs">
                                        <ImagePlus className="text-muted-foreground size-4 shrink-0" />
                                        <span className="text-muted-foreground">
                                            Belum ada gambar galeri tambahan
                                            yang dipilih.
                                        </span>
                                    </div>
                                )}
                                <InputError message={errors.gallery_images} />
                            </div>
                        </div>
                    </section>

                    {/* Card 3: Harga, Lisensi & Link Akses */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Harga, Lisensi &amp; Link Akses
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Atur varian, harga jual, dan link produk
                                    yang diterima pembeli setelah pembayaran
                                    lunas.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addVariation}
                                className="shrink-0 whitespace-nowrap"
                            >
                                <Plus className="size-4" />
                                Tambah Varian
                            </Button>
                        </div>

                        {hasVariationErrors && (
                            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 dark:border-red-900/50 dark:bg-red-950/30">
                                <p className="text-xs font-medium text-red-700 dark:text-red-300">
                                    Ada isian varian yang belum sesuai. Periksa
                                    nama varian, harga, dan link produk.
                                </p>
                            </div>
                        )}

                        <div className="space-y-5">
                            {data.variations.map((variation, index) => (
                                <div
                                    key={index}
                                    className="border-border bg-muted/25 space-y-5 rounded-xl border p-5"
                                >
                                    <div className="border-border/70 flex items-center justify-between gap-3 border-b pb-3">
                                        <span className="text-foreground text-xs font-semibold tracking-wide uppercase">
                                            Varian #{index + 1}
                                        </span>
                                        {data.variations.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeVariation(index)
                                                }
                                                className="text-muted-foreground inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                            >
                                                <Trash2 className="size-3.5" />
                                                Hapus
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor={`variation-name-${index}`}
                                            >
                                                Nama Varian{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id={`variation-name-${index}`}
                                                value={variation.name}
                                                onChange={(e) =>
                                                    updateVariation(
                                                        index,
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: Lisensi Personal"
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
                                            <Label
                                                htmlFor={`variation-price-${index}`}
                                            >
                                                Harga (Rp){' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id={`variation-price-${index}`}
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

                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor={`variation-compare-price-${index}`}
                                                className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
                                            >
                                                Harga Coret (Rp)
                                            </Label>
                                            <Input
                                                id={`variation-compare-price-${index}`}
                                                type="number"
                                                min="0"
                                                value={
                                                    variation.compare_at_price
                                                }
                                                onChange={(e) =>
                                                    updateVariation(
                                                        index,
                                                        'compare_at_price',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: 250000"
                                            />
                                            <InputError
                                                message={
                                                    (errors as any)[
                                                        `variations.${index}.compare_at_price`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor={`variation-platform-${index}`}
                                            >
                                                Platform Produk{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </Label>
                                            <AppSelect
                                                id={`variation-platform-${index}`}
                                                value={variation.platform_type}
                                                onChange={(val) =>
                                                    updateVariation(
                                                        index,
                                                        'platform_type',
                                                        val,
                                                    )
                                                }
                                                options={[
                                                    {
                                                        value: 'gdrive',
                                                        label: 'Google Drive (PDF / Folder)',
                                                    },
                                                    {
                                                        value: 'gsheet',
                                                        label: 'Google Sheet (Template / Apps Script)',
                                                    },
                                                    {
                                                        value: 'canva',
                                                        label: 'Canva (Template Desain)',
                                                    },
                                                    {
                                                        value: 'webapp',
                                                        label: 'Aplikasi Web / File ZIP',
                                                    },
                                                    {
                                                        value: 'other',
                                                        label: 'Link Lainnya',
                                                    },
                                                ]}
                                            />
                                            <InputError
                                                message={
                                                    (errors as any)[
                                                        `variations.${index}.platform_type`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor={`variation-access-${index}`}
                                            >
                                                Cara Akses Link
                                            </Label>
                                            <AppSelect
                                                id={`variation-access-${index}`}
                                                value={
                                                    variation.access_strategy
                                                }
                                                onChange={(val) =>
                                                    updateVariation(
                                                        index,
                                                        'access_strategy',
                                                        val,
                                                    )
                                                }
                                                disabled={
                                                    variation.platform_type !==
                                                        'gdrive' &&
                                                    variation.platform_type !==
                                                        'gsheet'
                                                }
                                                options={[
                                                    {
                                                        value: 'public_url',
                                                        label: 'Link Langsung',
                                                    },
                                                    ...(variation.platform_type ===
                                                        'gdrive' ||
                                                    variation.platform_type ===
                                                        'gsheet'
                                                        ? [
                                                              {
                                                                  value: 'gdrive_restricted',
                                                                  label: 'Google Drive / Sheet Terbatas (Izin per Email Pembeli)',
                                                              },
                                                          ]
                                                        : []),
                                                ]}
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                {variation.access_strategy ===
                                                'gdrive_restricted'
                                                    ? 'Sistem memberikan izin Viewer otomatis ke email Google pembeli setelah pesanan Lunas.'
                                                    : 'Cocok untuk link salin (/copy) Google Sheet, template Canva, atau folder Drive standar.'}
                                            </p>
                                        </div>

                                        <div className="grid gap-2 sm:col-span-2">
                                            <Label
                                                htmlFor={`variation-url-${index}`}
                                            >
                                                Link Produk{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id={`variation-url-${index}`}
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
                                                        Perhatian: Link Google
                                                        Sheet masih berakhiran
                                                        /edit. Ubah ke /copy
                                                        atau /template/preview
                                                        agar pembeli menyalin
                                                        template tanpa mengubah
                                                        file asli.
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
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Semua produk dikirim lewat link
                                                cloud (tanpa unggah file ke
                                                server). Link disembunyikan dan
                                                hanya bisa dibuka oleh pembeli
                                                yang sudah bayar.
                                            </p>
                                            <InputError
                                                message={
                                                    (errors as any)[
                                                        `variations.${index}.file_url`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="border-border bg-card space-y-4 rounded-xl border p-4 sm:col-span-2">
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
                                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 shrink-0 rounded"
                                                />
                                                <span className="min-w-0 text-sm">
                                                    <span className="text-foreground block font-medium">
                                                        Terbitkan Kode Lisensi
                                                        Otomatis
                                                    </span>
                                                    <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                        Untuk Google Sheet atau
                                                        aplikasi web yang
                                                        memerlukan kunci
                                                        aktivasi.
                                                    </span>
                                                </span>
                                            </label>

                                            {variation.requires_license_key && (
                                                <div className="grid max-w-xs gap-1.5 pl-7">
                                                    <Label
                                                        htmlFor={`variation-max-activations-${index}`}
                                                        className="text-xs"
                                                    >
                                                        Batas Jumlah Aktivasi
                                                    </Label>
                                                    <Input
                                                        id={`variation-max-activations-${index}`}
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

                                        <VariationDeliverablesEditor
                                            variationIndex={index}
                                            summary={variation.summary || ''}
                                            features={variation.features || []}
                                            postPurchaseNote={
                                                variation.post_purchase_note ||
                                                ''
                                            }
                                            deliverables={
                                                variation.deliverables || []
                                            }
                                            availableGuides={availableGuides}
                                            errors={
                                                errors as Record<string, string>
                                            }
                                            onChange={(field, value) =>
                                                updateVariation(
                                                    index,
                                                    field,
                                                    value,
                                                )
                                            }
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Card 4: Tampilan di Google */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Tampilan di Google
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Sesuaikan judul dan deskripsi yang tampil di
                                hasil pencarian Google. Kosongkan untuk memakai
                                data produk otomatis.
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
                                    placeholder="Kosongkan untuk menggunakan judul produk otomatis"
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
                                    placeholder="Kosongkan untuk menggunakan ringkasan deskripsi produk"
                                />
                                <InputError message={errors.meta_description} />
                            </div>
                        </div>
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    {/* Card A: Publikasi & Aksi */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Publikasi &amp; Status
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Atur tampil atau tidaknya produk di toko dan
                                beranda.
                            </p>
                        </div>

                        <div className="space-y-3">
                            <label className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.is_active)}
                                    onChange={(e) =>
                                        setData('is_active', e.target.checked)
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span>
                                    <span className="text-foreground block text-sm font-medium">
                                        Tampilkan di Toko
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                        Produk langsung tampil dan bisa dibeli
                                        di toko.
                                    </span>
                                </span>
                            </label>

                            <div className="border-border bg-muted/25 space-y-3 rounded-xl border p-3.5">
                                <label className="flex w-full cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(data.is_featured)}
                                        onChange={(e) =>
                                            setData(
                                                'is_featured',
                                                e.target.checked,
                                            )
                                        }
                                        className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                    />
                                    <span>
                                        <span className="text-foreground block text-sm font-medium">
                                            Tandai sebagai Produk Unggulan
                                        </span>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Tampilkan di bagian pilihan utama
                                            halaman beranda.
                                        </span>
                                    </span>
                                </label>

                                {data.is_featured && (
                                    <div className="border-border/70 grid gap-1.5 border-t pt-3">
                                        <Label
                                            htmlFor="featured_order"
                                            className="text-xs"
                                        >
                                            Urutan Tampil di Beranda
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
                                            Angka lebih kecil tampil lebih awal.
                                            Kosongkan untuk urutan terbaru.
                                        </p>
                                        <InputError
                                            message={errors.featured_order}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href={admin.products.index()}>Batal</Link>
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="flex-1 whitespace-nowrap"
                            >
                                <Save className="size-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Produk'}
                            </Button>
                        </div>
                    </section>

                    {/* Card B: Kategori & Preview */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Kategori &amp; Preview
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pilih kategori produk dan link preview.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="category_id">
                                    Kategori Produk{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <AppSelect
                                    id="category_id"
                                    value={String(data.category_id ?? '')}
                                    onChange={(val) =>
                                        setData('category_id', val)
                                    }
                                    searchable="auto"
                                    searchPlaceholder="Cari kategori..."
                                    invalid={Boolean(errors.category_id)}
                                    options={[
                                        {
                                            value: '',
                                            label: 'Pilih Kategori Produk',
                                        },
                                        ...categories.map((category) => ({
                                            value: category.id.toString(),
                                            label: category.name,
                                        })),
                                    ]}
                                />
                                <InputError message={errors.category_id} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="demo_url">
                                    Link Demo / Preview
                                </Label>
                                <Input
                                    id="demo_url"
                                    type="url"
                                    value={data.demo_url}
                                    onChange={(e) =>
                                        setData('demo_url', e.target.value)
                                    }
                                    placeholder="https://pratinjau.miguna.id/..."
                                />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Link yang bisa dibuka calon pembeli sebelum
                                    membeli (demo aplikasi web, preview Google
                                    Sheet/Canva, atau contoh PDF di Google
                                    Drive).
                                </p>
                                <InputError message={errors.demo_url} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="tags">Tag Produk</Label>
                                <Input
                                    id="tags"
                                    type="text"
                                    value={data.tags}
                                    onChange={(e) =>
                                        setData('tags', e.target.value)
                                    }
                                    placeholder="Contoh: Google Sheet, UMKM, Keuangan, Canva"
                                />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Pisahkan beberapa tag dengan tanda koma
                                    untuk mempermudah pencarian lintas kategori.
                                </p>
                                <InputError message={errors.tags} />
                            </div>
                        </div>
                    </section>
                </aside>
            </form>
        </AdminLayout>
    );
}
