import { useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Layers, Save, Search, Tag } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';

type ProductOption = {
    id: number;
    title: string;
    slug: string;
    category?: { id: number; name: string } | null;
    variations: Array<{ id: number; name: string; price: number }>;
};

export default function BundlesCreate({
    products,
}: {
    products: ProductOption[];
}) {
    const { data, setData, post, processing, errors } = useForm<{
        name: string;
        slug: string;
        description: string;
        discount_percentage: number;
        is_active: boolean;
        product_ids: number[];
    }>({
        name: '',
        slug: '',
        description: '',
        discount_percentage: 20,
        is_active: true,
        product_ids: [],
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
        post('/admin/bundles');
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Paket Bundle', href: '/admin/bundles' },
        { title: 'Buat Bundle', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Paket Bundle | Admin" />

            <div className="space-y-6">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/admin/bundles"
                            className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-2xs transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div>
                            <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                                Buat Paket Bundle
                            </h1>
                            <p className="text-muted-foreground text-sm">
                                Gabungkan minimal 2 produk aktif menjadi satu
                                paket dengan potongan persentase otomatis.
                            </p>
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="grid gap-6 lg:grid-cols-12"
                >
                    <div className="space-y-6 lg:col-span-8">
                        <div className="border-border bg-card text-card-foreground space-y-5 rounded-2xl border p-6 shadow-2xs">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="grid gap-2 md:col-span-2">
                                    <Label htmlFor="name">
                                        Nama Paket Bundle *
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
                                    />
                                    <InputError message={errors.slug} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="discount_percentage">
                                        Diskon Bundle (%) *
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
                                        required
                                    />
                                    <InputError
                                        message={errors.discount_percentage}
                                    />
                                </div>

                                <div className="grid gap-2 md:col-span-2">
                                    <Label htmlFor="description">
                                        Deskripsi Paket
                                    </Label>
                                    <textarea
                                        id="description"
                                        rows={3}
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        className="border-input focus-visible:ring-ring w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:ring-1 focus-visible:outline-none"
                                        placeholder="Jelaskan keuntungan membeli paket ini..."
                                    />
                                    <InputError message={errors.description} />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="inline-flex cursor-pointer items-center gap-2.5">
                                        <input
                                            type="checkbox"
                                            checked={data.is_active}
                                            onChange={(e) =>
                                                setData(
                                                    'is_active',
                                                    e.target.checked,
                                                )
                                            }
                                            className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144] dark:text-[#F85A89]"
                                        />
                                        <span className="text-foreground text-sm font-medium">
                                            Aktifkan paket bundle ini di halaman
                                            produk
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Product Picker */}
                        <div className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-6 shadow-2xs">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                        <Layers className="h-4 w-4" /> Pilih
                                        Produk dalam Paket (Min. 2)
                                    </h2>
                                    <p className="text-muted-foreground text-xs">
                                        Terpilih: {data.product_ids.length}{' '}
                                        produk
                                    </p>
                                </div>
                                <div className="relative w-full sm:w-64">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                                    <Input
                                        value={productSearch}
                                        onChange={(e) =>
                                            setProductSearch(e.target.value)
                                        }
                                        placeholder="Cari produk..."
                                        className="pl-8 text-xs"
                                    />
                                </div>
                            </div>

                            <InputError message={errors.product_ids} />

                            <div className="border-border/80 max-h-96 divide-y divide-zinc-100 overflow-y-auto rounded-xl border dark:divide-zinc-800">
                                {filteredProducts.map((product) => {
                                    const checked = data.product_ids.includes(
                                        product.id,
                                    );
                                    const basePrice =
                                        product.variations?.[0]?.price || 0;
                                    return (
                                        <label
                                            key={product.id}
                                            className={`flex cursor-pointer items-center justify-between gap-4 p-3.5 transition-colors ${
                                                checked
                                                    ? 'bg-rose-50/60 dark:bg-rose-950/20'
                                                    : 'hover:bg-accent '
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
                                                    className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144] dark:text-[#F85A89]"
                                                />
                                                <div>
                                                    <div className="text-foreground text-sm font-medium">
                                                        {product.title}
                                                    </div>
                                                    <div className="text-muted-foreground text-xs">
                                                        {product.category
                                                            ?.name ||
                                                            'Aset Digital'}{' '}
                                                        • Variasi dasar:{' '}
                                                        {product.variations?.[0]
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
                        </div>
                    </div>

                    {/* Preview Pricing Sidebar */}
                    <div className="lg:col-span-4">
                        <div className="border-border bg-card text-card-foreground sticky top-24 space-y-5 rounded-2xl border p-6 shadow-2xs">
                            <div className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                <Tag className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                Pratinjau Harga Bundle
                            </div>

                            <div className="space-y-3 border-y border-zinc-100 py-4 text-sm dark:border-zinc-800">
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
                                <div className="flex items-baseline justify-between pt-2">
                                    <span className="text-foreground font-semibold">
                                        Harga Paket
                                    </span>
                                    <span className="text-2xl font-bold text-[#ED2144] dark:text-[#F85A89]">
                                        Rp {formatRupiah(discountedPrice)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={processing}
                                    className="w-full"
                                >
                                    <Save className="mr-2 h-4 w-4" />
                                    {processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Paket Bundle'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    asChild
                                    className="w-full"
                                >
                                    <Link href="/admin/bundles">Batal</Link>
                                </Button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
