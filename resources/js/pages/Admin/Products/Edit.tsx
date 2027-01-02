import { Head, useForm, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppSelect } from '@/components/ui/app-select';
import {
    AsyncCombobox,
    type AsyncComboboxOption,
} from '@/components/ui/async-combobox';
import {
    fetchAdminProductOptions,
    type LookupProductItem,
    type LookupProductVariation,
} from '@/lib/catalog-lookup';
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
    Tag,
} from 'lucide-react';
import admin from '@/routes/admin';

type BumpProductOption = {
    id: number;
    title: string;
    variations: Array<{
        id: number;
        name: string;
        price: number;
    }>;
};

type ExistingOrderBump = {
    id: number;
    bump_product_id: number;
    bump_product_variation_id: number;
    bump_price: number | null;
    headline: string;
    description: string | null;
    is_active: boolean;
    bump_product?: {
        id: number;
        title: string;
    } | null;
    bump_variation?: {
        id: number;
        name: string;
        price: number;
    } | null;
};

function slugifyProductPreview(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 240);
}

export default function EditProduct({
    product,
    categories,
    availableBumpProducts = [],
    availableGuides = [],
    baseProductUrl = 'https://miguna.id/products/',
}: {
    product: any;
    categories: any[];
    availableBumpProducts?: BumpProductOption[];
    availableGuides?: GuideOption[];
    baseProductUrl?: string;
}) {
    const [deletingBumpId, setDeletingBumpId] = useState<number | null>(null);
    const [selectedBumpOption, setSelectedBumpOption] =
        useState<AsyncComboboxOption | null>(null);
    const [bumpVariations, setBumpVariations] = useState<
        LookupProductVariation[]
    >([]);
    const bumpForm = useForm({
        bump_product_id: '',
        bump_product_variation_id: '',
        bump_price: '',
        headline: '',
        description: '',
    });

    const orderBumps: ExistingOrderBump[] = product.order_bumps || [];

    const handleBumpProductSelect = (option: AsyncComboboxOption | null) => {
        setSelectedBumpOption(option);
        if (!option) {
            setBumpVariations([]);
            bumpForm.setData({
                ...bumpForm.data,
                bump_product_id: '',
                bump_product_variation_id: '',
            });

            return;
        }

        const meta = option.meta as LookupProductItem | undefined;
        const nextVariations = meta?.variations ?? [];
        setBumpVariations(nextVariations);
        bumpForm.setData({
            ...bumpForm.data,
            bump_product_id: String(option.id),
            bump_product_variation_id: nextVariations[0]
                ? String(nextVariations[0].id)
                : '',
        });
    };

    const handleAddOrderBump = (e: FormEvent) => {
        e.preventDefault();
        bumpForm.post(admin.products.orderBumps.store.url(product.id), {
            preserveScroll: true,
            onSuccess: () => {
                bumpForm.reset();
                setSelectedBumpOption(null);
                setBumpVariations([]);
            },
        });
    };

    const [pendingDeleteBumpId, setPendingDeleteBumpId] = useState<
        number | null
    >(null);

    const handleDeleteOrderBump = (bumpId: number) => {
        setPendingDeleteBumpId(bumpId);
    };

    const executeDeleteOrderBump = () => {
        if (pendingDeleteBumpId === null) {
            return;
        }
        const bumpId = pendingDeleteBumpId;
        setDeletingBumpId(bumpId);
        router.delete(
            admin.products.orderBumps.destroy.url({
                product: product.id,
                bump: bumpId,
            }),
            {
                preserveScroll: true,
                onFinish: () => {
                    setDeletingBumpId(null);
                    setPendingDeleteBumpId(null);
                },
            },
        );
    };

    const formatRupiah = (amount: number) =>
        new Intl.NumberFormat('id-ID', {
            maximumFractionDigits: 0,
        }).format(Number(amount));
    const { data, setData, post, processing, errors } = useForm({
        _method: 'PUT',
        title: product.title || '',
        slug: product.slug || '',
        category_id: product.category_id?.toString() || '',
        description: product.description || '',
        meta_title: product.meta_title || '',
        meta_description: product.meta_description || '',
        demo_url: product.demo_url || '',
        tags: (product.tags || []).map((t: any) => t.name).join(', '),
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
                      compare_at_price:
                          v.compare_at_price !== null &&
                          v.compare_at_price !== undefined
                              ? v.compare_at_price.toString()
                              : '',
                      delivery_type: 'url',
                      platform_type: v.platform_type || 'gdrive',
                      access_strategy: v.access_strategy || 'public_url',
                      requires_license_key: Boolean(
                          v.requires_license_key ?? false,
                      ),
                      max_activations: Number(v.max_activations ?? 1),
                      file_url: v.file_url || '',
                      is_active: Boolean(v.is_active ?? true),
                      summary: v.summary || '',
                      features: Array.isArray(v.features)
                          ? v.features.map((f: any) => String(f))
                          : [],
                      post_purchase_note: v.post_purchase_note || '',
                      deliverables: Array.isArray(v.deliverables)
                          ? v.deliverables.map((d: any, dIdx: number) => ({
                                id: d.id,
                                type: d.type || 'guide',
                                label: d.label || '',
                                description: d.description || '',
                                target_url: d.target_url || '',
                                product_guide_id: d.product_guide_id
                                    ? String(d.product_guide_id)
                                    : '',
                                file: null,
                                file_original_name:
                                    d.file_original_name || null,
                                file_size_bytes: d.file_size_bytes || null,
                                booking_channel:
                                    d.booking_channel || 'whatsapp',
                                booking_instructions:
                                    d.booking_instructions || '',
                                sort_order: Number(d.sort_order ?? dIdx),
                                is_active: Boolean(d.is_active ?? true),
                            }))
                          : ([] as VariationDeliverableDraft[]),
                  }))
                : [
                      {
                          id: null as number | null,
                          name: 'Lisensi Personal',
                          price: '',
                          compare_at_price: '',
                          delivery_type: 'url',
                          platform_type: 'gdrive',
                          access_strategy: 'public_url',
                          requires_license_key: false,
                          max_activations: 1,
                          file_url: '',
                          is_active: true,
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
        { title: 'Edit', href: '#' },
    ];

    const addVariation = () => {
        setData('variations', [
            ...data.variations,
            {
                id: null,
                name: '',
                price: '',
                compare_at_price: '',
                delivery_type: 'url',
                platform_type: 'gdrive',
                access_strategy: 'public_url',
                requires_license_key: false,
                max_activations: 1,
                file_url: '',
                is_active: true,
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

    const moveExistingImage = (fromIndex: number, toIndex: number) => {
        const list = [...data.existing_images];
        [list[toIndex], list[fromIndex]] = [list[fromIndex], list[toIndex]];
        setData(
            'existing_images',
            list.map((item, i) => ({
                ...item,
                sort_order: i,
            })),
        );
    };

    const removeExistingImage = (imageId: number) => {
        const remaining = data.existing_images
            .filter((item: any) => item.id !== imageId)
            .map((item: any, i: number) => ({
                ...item,
                sort_order: i,
            }));
        setData((prev) => ({
            ...prev,
            existing_images: remaining,
            removed_image_ids: [...prev.removed_image_ids, imageId],
        }));
    };

    const moveNewGalleryImage = (fromIndex: number, toIndex: number) => {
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

    const removeNewGalleryImage = (index: number) => {
        setData((prev) => ({
            ...prev,
            gallery_images: prev.gallery_images.filter((_, i) => i !== index),
            gallery_alts: prev.gallery_alts.filter((_, i) => i !== index),
        }));
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/admin/products/${product.id}`);
    };

    const totalGalleryCount =
        data.existing_images.length + data.gallery_images.length;

    const hasVariationErrors =
        typeof errors === 'object' &&
        Object.keys(errors).some((k) => k.startsWith('variations'));

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Produk | Admin" />

            <PageHeader
                title="Edit Produk"
                description={`Memperbarui detail untuk produk: ${product.title}`}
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
                                    Jika link diubah, alamat lama otomatis
                                    dialihkan ke link baru.
                                </p>
                                <div className="border-border bg-muted/40 rounded-xl border px-3.5 py-2.5">
                                    <p className="text-muted-foreground text-[11px] font-medium">
                                        Tampilan Link
                                    </p>
                                    <p className="text-foreground mt-0.5 font-mono text-xs font-semibold break-all">
                                        {`${baseProductUrl}${
                                            slugifyProductPreview(data.slug) ||
                                            product.slug ||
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
                                Galeri {totalGalleryCount}/8
                            </span>
                        </div>

                        <div className="space-y-6">
                            {/* Cover Image */}
                            <div className="grid gap-2">
                                <Label htmlFor="cover_image">
                                    Ganti Gambar Cover (Maks. 2MB)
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
                                    Kosongkan jika tidak ingin mengganti gambar
                                    cover saat ini.
                                </p>
                                {(data.cover_image || product.cover_image) && (
                                    <div className="border-border bg-muted/30 relative mt-1 aspect-video max-w-md overflow-hidden rounded-xl border">
                                        {data.cover_image ? (
                                            <FilePreviewImage
                                                file={data.cover_image}
                                                alt="Pratinjau cover baru produk"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <img
                                                src={`/storage/${product.cover_image}`}
                                                alt={product.title}
                                                className="h-full w-full object-cover"
                                            />
                                        )}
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
                                            const remainingSlots = Math.max(
                                                0,
                                                8 - data.existing_images.length,
                                            );
                                            const files = e.target.files
                                                ? Array.from(
                                                      e.target.files,
                                                  ).slice(0, remainingSlots)
                                                : [];
                                            const nextImages = [
                                                ...data.gallery_images,
                                                ...files,
                                            ].slice(0, remainingSlots);
                                            const nextAlts = [
                                                ...data.gallery_alts,
                                                ...files.map(() => ''),
                                            ].slice(0, remainingSlots);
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

                                {totalGalleryCount > 0 ? (
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                        {data.existing_images.map(
                                            (img: any, idx: number) => (
                                                <div
                                                    key={`existing-${img.id}`}
                                                    className="border-border bg-muted/25 space-y-2 rounded-xl border p-2.5"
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
                                                                disabled={
                                                                    idx === 0
                                                                }
                                                                onClick={() =>
                                                                    moveExistingImage(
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
                                                                        .existing_images
                                                                        .length -
                                                                        1
                                                                }
                                                                onClick={() =>
                                                                    moveExistingImage(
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
                                                                removeExistingImage(
                                                                    img.id,
                                                                )
                                                            }
                                                            className="absolute top-1.5 right-1.5 rounded-md bg-black/75 p-1 text-white transition-colors hover:bg-red-600"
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
                                                                    e.target
                                                                        .value,
                                                            };
                                                            setData(
                                                                'existing_images',
                                                                list,
                                                            );
                                                        }}
                                                        placeholder={`Keterangan gambar ${idx + 1}`}
                                                        className="h-8 rounded-lg px-2.5 py-1 text-xs"
                                                    />
                                                </div>
                                            ),
                                        )}

                                        {data.gallery_images.map(
                                            (file, idx) => (
                                                <div
                                                    key={`new-${file.name}-${idx}`}
                                                    className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50/30 p-2.5 dark:border-emerald-800 dark:bg-emerald-950/20"
                                                >
                                                    <div className="group relative aspect-video overflow-hidden rounded-lg border border-emerald-300 dark:border-emerald-800">
                                                        <FilePreviewImage
                                                            file={file}
                                                            alt={
                                                                data
                                                                    .gallery_alts[
                                                                    idx
                                                                ] ||
                                                                `Galeri baru ${idx + 1}`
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
                                                                    moveNewGalleryImage(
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
                                                                    moveNewGalleryImage(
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
                                                                removeNewGalleryImage(
                                                                    idx,
                                                                )
                                                            }
                                                            className="absolute top-1.5 right-1.5 rounded-md bg-black/75 p-1 text-white transition-colors hover:bg-red-600"
                                                            title="Batal unggah"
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
                                                        placeholder={`Keterangan gambar baru ${idx + 1}`}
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
                            {data.variations.map(
                                (variation: any, index: number) => (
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
                                                    value={
                                                        variation.platform_type
                                                    }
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
                                                            Perhatian: Link
                                                            Google Sheet masih
                                                            berakhiran /edit.
                                                            Ubah ke /copy atau
                                                            /template/preview
                                                            agar pembeli
                                                            menyalin template
                                                            tanpa mengubah file
                                                            asli.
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
                                                <p className="text-muted-foreground text-xs leading-relaxed">
                                                    Semua produk dikirim lewat
                                                    link cloud (tanpa unggah
                                                    file ke server). Link
                                                    disembunyikan dan hanya bisa
                                                    dibuka oleh pembeli yang
                                                    sudah bayar.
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
                                                <label className="border-border/70 flex cursor-pointer items-center gap-3 border-b pb-3.5 text-sm">
                                                    <input
                                                        id={`variation-active-${index}`}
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
                                                        className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                                    />
                                                    <span className="text-foreground font-medium">
                                                        Aktifkan Varian Ini
                                                    </span>
                                                </label>

                                                <div className="space-y-4">
                                                    <label className="flex cursor-pointer items-start gap-3">
                                                        <input
                                                            id={`variation-license-${index}`}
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
                                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 shrink-0 rounded"
                                                        />
                                                        <span className="min-w-0 text-sm">
                                                            <span className="text-foreground block font-medium">
                                                                Terbitkan Kode
                                                                Lisensi Otomatis
                                                            </span>
                                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                                Untuk Google
                                                                Sheet atau
                                                                aplikasi web
                                                                yang memerlukan
                                                                kunci aktivasi.
                                                            </span>
                                                        </span>
                                                    </label>

                                                    {variation.requires_license_key && (
                                                        <div className="grid max-w-xs gap-1.5 pl-7">
                                                            <Label
                                                                htmlFor={`variation-max-activations-${index}`}
                                                                className="text-xs"
                                                            >
                                                                Batas Jumlah
                                                                Aktivasi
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
                                                                            e
                                                                                .target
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

                                            <VariationDeliverablesEditor
                                                variationIndex={index}
                                                summary={
                                                    variation.summary || ''
                                                }
                                                features={
                                                    variation.features || []
                                                }
                                                postPurchaseNote={
                                                    variation.post_purchase_note ||
                                                    ''
                                                }
                                                deliverables={
                                                    variation.deliverables || []
                                                }
                                                availableGuides={
                                                    availableGuides
                                                }
                                                errors={
                                                    errors as Record<
                                                        string,
                                                        string
                                                    >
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
                                ),
                            )}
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
                    {/* Card A: Publikasi & Status */}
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
                                        Tampilkan di Katalog
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                        Produk tampil dan bisa dibeli di
                                        katalog.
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
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Perubahan'}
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

            {/* Section Terpisah: Penawaran Tambahan */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="border-border bg-card text-card-foreground min-w-0 rounded-2xl border p-6 shadow-2xs lg:col-span-8">
                    <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                        <div className="flex items-start gap-3">
                            <div className="rounded-xl bg-rose-50 p-2 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                <Tag className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Penawaran Tambahan
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Tawarkan produk pelengkap dengan harga
                                    khusus di halaman keranjang saat pembeli
                                    memilih produk ini.
                                </p>
                            </div>
                        </div>
                        <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                            {orderBumps.length} Aktif
                        </span>
                    </div>

                    {orderBumps.length > 0 ? (
                        <div className="mb-6 space-y-3">
                            {orderBumps.map((bump) => {
                                const normalPrice =
                                    bump.bump_variation?.price ?? 0;
                                const specialPrice =
                                    bump.bump_price !== null
                                        ? Math.min(normalPrice, bump.bump_price)
                                        : normalPrice;

                                return (
                                    <div
                                        key={bump.id}
                                        className="border-border bg-muted/25 flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                                    >
                                        <div className="min-w-0 space-y-1">
                                            <p className="text-foreground text-sm font-semibold">
                                                {bump.headline}
                                            </p>
                                            <p className="text-muted-foreground text-xs">
                                                Produk:{' '}
                                                <span className="text-foreground font-medium">
                                                    {bump.bump_product?.title ??
                                                        `#${bump.bump_product_id}`}
                                                </span>
                                                {bump.bump_variation && (
                                                    <>
                                                        {' '}
                                                        &middot; Varian:{' '}
                                                        <span className="text-foreground font-medium">
                                                            {
                                                                bump
                                                                    .bump_variation
                                                                    .name
                                                            }
                                                        </span>
                                                    </>
                                                )}
                                            </p>
                                            {bump.description && (
                                                <p className="text-muted-foreground text-xs">
                                                    {bump.description}
                                                </p>
                                            )}
                                            <div className="flex items-baseline gap-2 pt-0.5 text-xs">
                                                <span className="font-bold text-[#ED2144] dark:text-[#F85A89]">
                                                    Rp{' '}
                                                    {formatRupiah(specialPrice)}
                                                </span>
                                                {specialPrice < normalPrice && (
                                                    <span className="text-muted-foreground line-through">
                                                        Rp{' '}
                                                        {formatRupiah(
                                                            normalPrice,
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                                deletingBumpId === bump.id
                                            }
                                            onClick={() =>
                                                handleDeleteOrderBump(bump.id)
                                            }
                                            className="shrink-0 cursor-pointer rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                        >
                                            <Trash2 className="size-3.5" />
                                            {deletingBumpId === bump.id
                                                ? 'Menghapus...'
                                                : 'Hapus'}
                                        </Button>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="border-border bg-muted/20 text-muted-foreground mb-6 rounded-xl border border-dashed p-4 text-center text-xs">
                            Belum ada Penawaran Tambahan untuk produk ini.
                        </div>
                    )}

                    {availableBumpProducts.length === 0 ? (
                        <p className="text-muted-foreground text-xs">
                            Tambahkan minimal satu produk aktif lainnya untuk
                            membuat Penawaran Tambahan.
                        </p>
                    ) : (
                        <form
                            onSubmit={handleAddOrderBump}
                            className="border-border bg-muted/20 space-y-4 rounded-xl border p-4"
                        >
                            <h3 className="text-foreground text-sm font-semibold">
                                Tambah Penawaran Tambahan
                            </h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid min-w-0 grid-cols-1 gap-1.5">
                                    <Label htmlFor="bump_product_id">
                                        Produk Pelengkap{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <AsyncCombobox
                                        id="bump_product_id"
                                        cacheKey={`order-bump-${product.id}`}
                                        value={bumpForm.data.bump_product_id}
                                        selectedOption={selectedBumpOption}
                                        onChange={handleBumpProductSelect}
                                        fetchOptions={(query, signal) =>
                                            fetchAdminProductOptions({
                                                query,
                                                signal,
                                                limit: 10,
                                                activeOnly: true,
                                                activeVariationsOnly: true,
                                                excludeId: product.id,
                                                withVariations: true,
                                            })
                                        }
                                        placeholder="Pilih produk pelengkap"
                                        searchPlaceholder="Cari judul produk..."
                                        emptyInitialMessage="Belum ada produk aktif lain."
                                        emptySearchMessage="Produk tidak ditemukan."
                                        itemUnit="produk"
                                        invalid={Boolean(
                                            bumpForm.errors.bump_product_id,
                                        )}
                                    />
                                    <InputError
                                        message={
                                            bumpForm.errors.bump_product_id
                                        }
                                    />
                                </div>

                                <div className="grid min-w-0 grid-cols-1 gap-1.5">
                                    <Label htmlFor="bump_product_variation_id">
                                        Varian Produk{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <AppSelect
                                        id="bump_product_variation_id"
                                        value={
                                            bumpForm.data
                                                .bump_product_variation_id
                                        }
                                        onChange={(val) =>
                                            bumpForm.setData(
                                                'bump_product_variation_id',
                                                val,
                                            )
                                        }
                                        disabled={
                                            !bumpForm.data.bump_product_id ||
                                            bumpVariations.length === 0
                                        }
                                        placeholder="Pilih varian"
                                        invalid={Boolean(
                                            bumpForm.errors
                                                .bump_product_variation_id,
                                        )}
                                        options={[
                                            {
                                                value: '',
                                                label: 'Pilih varian',
                                            },
                                            ...bumpVariations.map((v) => ({
                                                value: String(v.id),
                                                label: `${v.name} (Rp ${formatRupiah(v.price)})`,
                                            })),
                                        ]}
                                    />
                                    <InputError
                                        message={
                                            bumpForm.errors
                                                .bump_product_variation_id
                                        }
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="bump_headline">
                                        Judul Penawaran{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="bump_headline"
                                        type="text"
                                        value={bumpForm.data.headline}
                                        onChange={(e) =>
                                            bumpForm.setData(
                                                'headline',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Tambah Template Laporan Keuangan UMKM"
                                        required
                                    />
                                    <InputError
                                        message={bumpForm.errors.headline}
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="bump_price">
                                        Harga Khusus Penawaran Tambahan
                                    </Label>
                                    <Input
                                        id="bump_price"
                                        type="number"
                                        min={0}
                                        value={bumpForm.data.bump_price}
                                        onChange={(e) =>
                                            bumpForm.setData(
                                                'bump_price',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Kosongkan untuk pakai harga normal varian"
                                    />
                                    <InputError
                                        message={bumpForm.errors.bump_price}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="bump_description">
                                    Deskripsi Singkat
                                </Label>
                                <Textarea
                                    id="bump_description"
                                    rows={2}
                                    value={bumpForm.data.description}
                                    onChange={(e) =>
                                        bumpForm.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Jelaskan manfaat singkat produk pelengkap ini..."
                                />
                                <InputError
                                    message={bumpForm.errors.description}
                                />
                            </div>

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={bumpForm.processing}
                                    className="cursor-pointer rounded-xl"
                                >
                                    <Plus className="size-4" />
                                    {bumpForm.processing
                                        ? 'Menyimpan...'
                                        : 'Tambah Penawaran Tambahan'}
                                </Button>
                            </div>
                        </form>
                    )}
                </section>
            </div>

            <ConfirmDialog
                open={pendingDeleteBumpId !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDeleteBumpId(null);
                }}
                title="Hapus Penawaran Tambahan?"
                description="Penawaran Tambahan ini tidak akan muncul lagi di halaman keranjang untuk produk ini."
                confirmLabel="Ya, Hapus"
                processing={deletingBumpId !== null}
                onConfirm={executeDeleteOrderBump}
            />
        </AdminLayout>
    );
}
