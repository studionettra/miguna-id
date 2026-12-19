import { useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Search } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import InputError from '@/components/input-error';
import admin from '@/routes/admin';

type ProductOption = {
    id: number;
    title: string;
    slug: string;
    is_active?: boolean;
    category?: { id: number; name: string } | null;
    variations: Array<{ id: number; name: string; price: number }>;
};

type BundleFormData = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    discount_percentage: number;
    is_active: boolean;
    product_ids: number[];
};

export default function BundlesEdit({
    bundle,
    products,
}: {
    bundle: BundleFormData;
    products: ProductOption[];
}) {
    const { data, setData, put, processing, errors } = useForm<{
        name: string;
        slug: string;
        description: string;
        discount_percentage: number;
        is_active: boolean;
        product_ids: number[];
    }>({
        name: bundle.name,
        slug: bundle.slug,
        description: bundle.description || '',
        discount_percentage: bundle.discount_percentage,
        is_active: bundle.is_active,
        product_ids: bundle.product_ids || [],
    });

    const [productSearch, setProductSearch] = useState('');

    const filteredProducts = useMemo(() => {
        const q = productSearch.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
            (p) =>
                p.title.toLowerCase().includes(q) ||
                p.category?.name.toLowerCase().includes(q),
        );
    }, [products, productSearch]);

    const toggleProduct = (productId: number) => {
        const exists = data.product_ids.includes(productId);
        setData(
            'product_ids',
            exists
                ? data.product_ids.filter((id) => id !== productId)
                : [...data.product_ids, productId],
        );
    };

    const selectedProducts = useMemo(
        () => products.filter((p) => data.product_ids.includes(p.id)),
        [products, data.product_ids],
    );

    const regularPrice = selectedProducts.reduce(
        (sum, p) => sum + Number(p.variations?.[0]?.price || 0),
        0,
    );
    const pct = Math.min(
        Math.max(Number(data.discount_percentage || 0), 0),
        99,
    );
    const discountedPrice = Math.round(regularPrice * (1 - pct / 100));
    const savingsAmount = Math.max(0, regularPrice - discountedPrice);

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(
            val,
        );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/admin/bundles/${bundle.id}`);
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Paket Bundle', href: '/admin/bundles' },
        { title: 'Edit Bundle', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit Bundle: ${bundle.name} | Admin`} />

            <PageHeader
                title="Edit Paket Bundle"
                description={`Perbarui daftar produk, potongan diskon, dan informasi untuk ${bundle.name}.`}
            >
                <Link
                    href="/admin/bundles"
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
            >
                {/* Kolom Utama */}
                <div className="space-y-6 lg:col-span-8">
                    {/* Card 1: Informasi Paket Bundle */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Informasi Paket Bundle
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Atur nama paket, slug tautan, besaran diskon,
                                dan keterangan singkat yang tampil di halaman
                                penawaran.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="name">
                                    Nama Paket Bundle{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: Paket Lengkap Fullstack Starter Kit"
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="slug">
                                    Slug URL (Opsional)
                                </Label>
                                <Input
                                    id="slug"
                                    value={data.slug}
                                    onChange={(e) =>
                                        setData('slug', e.target.value)
                                    }
                                    placeholder="Otomatis dari nama paket"
                                    className="font-mono"
                                />
                                <InputError message={errors.slug} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="discount_percentage">
                                    Diskon Bundle (%){' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="discount_percentage"
                                    type="number"
                                    min={1}
                                    max={99}
                                    value={data.discount_percentage}
                                    onChange={(e) =>
                                        setData(
                                            'discount_percentage',
                                            Number(e.target.value),
                                        )
                                    }
                                    placeholder="Contoh: 20"
                                    required
                                />
                                <InputError
                                    message={errors.discount_percentage}
                                />
                            </div>

                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="description">
                                    Deskripsi Paket (Opsional)
                                </Label>
                                <Textarea
                                    id="description"
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    placeholder="Jelaskan manfaat dan isi paket bundle ini..."
                                />
                                <InputError message={errors.description} />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Pilih Produk dalam Paket */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Pilih Produk dalam Paket
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Pilih minimal 2 produk aktif untuk
                                    digabungkan ke dalam satu paket bundle.
                                </p>
                            </div>
                            <span className="bg-muted text-muted-foreground shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium">
                                Terpilih: {data.product_ids.length}
                            </span>
                        </div>

                        <div className="space-y-4">
                            <div className="relative">
                                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                                <Input
                                    value={productSearch}
                                    onChange={(e) =>
                                        setProductSearch(e.target.value)
                                    }
                                    placeholder="Cari nama produk atau kategori..."
                                    className="pl-10"
                                />
                            </div>

                            <InputError message={errors.product_ids} />

                            {filteredProducts.length > 0 ? (
                                <div className="border-border divide-border/70 max-h-96 divide-y overflow-y-auto rounded-xl border">
                                    {filteredProducts.map((product) => {
                                        const checked =
                                            data.product_ids.includes(
                                                product.id,
                                            );
                                        const basePrice =
                                            product.variations?.[0]?.price || 0;
                                        return (
                                            <label
                                                key={product.id}
                                                className={`flex cursor-pointer items-center justify-between gap-4 p-3.5 transition-colors ${
                                                    checked
                                                        ? 'bg-primary/5'
                                                        : 'hover:bg-accent/50'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleProduct(
                                                                product.id,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                                    />
                                                    <div>
                                                        <div className="text-foreground flex flex-wrap items-center gap-2 text-sm font-medium">
                                                            <span>
                                                                {product.title}
                                                            </span>
                                                            {product.is_active ===
                                                                false && (
                                                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                                                    Nonaktif
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-muted-foreground text-xs">
                                                            {product.category
                                                                ?.name ||
                                                                'Aset Digital'}{' '}
                                                            • Variasi dasar:{' '}
                                                            {product
                                                                .variations?.[0]
                                                                ?.name || '-'}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="text-foreground/90 shrink-0 font-mono text-xs font-semibold">
                                                    Rp {formatRupiah(basePrice)}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="border-border/80 bg-muted/20 flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-8 text-center">
                                    <Search className="text-muted-foreground size-5" />
                                    <p className="text-foreground text-sm font-medium">
                                        Produk tidak ditemukan
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        {productSearch.trim()
                                            ? `Tidak ada produk yang cocok dengan kata kunci "${productSearch}".`
                                            : 'Belum ada produk aktif yang tersedia untuk ditambahkan.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    {/* Card A: Publikasi & Ringkasan Harga */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Publikasi &amp; Ringkasan Harga
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pratinjau kalkulasi harga paket dan status
                                tampil di katalog.
                            </p>
                        </div>

                        <div className="border-border bg-muted/25 space-y-3 rounded-xl border p-4 text-sm">
                            <div className="text-muted-foreground flex justify-between">
                                <span>Produk Dipilih</span>
                                <span className="text-foreground font-semibold">
                                    {selectedProducts.length} produk
                                </span>
                            </div>
                            <div className="text-muted-foreground flex justify-between">
                                <span>Harga Normal Gabungan</span>
                                <span className="line-through">
                                    Rp {formatRupiah(regularPrice)}
                                </span>
                            </div>
                            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                <span>Hemat ({pct}%)</span>
                                <span className="font-semibold">
                                    - Rp {formatRupiah(savingsAmount)}
                                </span>
                            </div>
                            <div className="border-border/70 flex items-baseline justify-between border-t pt-3">
                                <span className="text-foreground font-semibold">
                                    Harga Paket
                                </span>
                                <span className="text-primary text-xl font-bold">
                                    Rp {formatRupiah(discountedPrice)}
                                </span>
                            </div>
                        </div>

                        <label
                            htmlFor="is_active"
                            className="border-border bg-muted/25 hover:bg-muted/40 mt-4 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors"
                        >
                            <input
                                id="is_active"
                                type="checkbox"
                                checked={Boolean(data.is_active)}
                                onChange={(e) =>
                                    setData('is_active', e.target.checked)
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span>
                                <span className="text-foreground block text-sm font-medium">
                                    Aktifkan Paket Bundle
                                </span>
                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                    Tampilkan penawaran paket bundle ini di
                                    halaman produk terkait.
                                </span>
                            </span>
                        </label>

                        <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href="/admin/bundles">Batal</Link>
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
