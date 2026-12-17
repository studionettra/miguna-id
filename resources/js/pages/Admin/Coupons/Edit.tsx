import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { toLocalDateTimeInputValue } from '@/lib/date';
import admin from '@/routes/admin';

interface OptionItem {
    id: number;
    title?: string;
    name?: string;
}

export default function CouponsEdit({
    coupon,
    products = [],
    categories = [],
}: {
    coupon: any;
    products?: OptionItem[];
    categories?: OptionItem[];
}) {
    const { data, setData, put, processing, errors } = useForm({
        code: coupon.code,
        description: coupon.description || '',
        discount_type: coupon.discount_type || 'fixed',
        discount_amount: coupon.discount_amount,
        min_purchase: coupon.min_purchase ?? '',
        max_uses: coupon.max_uses || '',
        max_uses_per_user: coupon.max_uses_per_user ?? '',
        valid_from: toLocalDateTimeInputValue(coupon.valid_from),
        valid_until: toLocalDateTimeInputValue(coupon.valid_until),
        is_active: coupon.is_active,
        applies_to: coupon.applies_to || 'all',
        product_ids: (coupon.products || []).map((p: any) => p.id) as number[],
        category_ids: (coupon.categories || []).map(
            (c: any) => c.id,
        ) as number[],
    });

    const toggleId = (field: 'product_ids' | 'category_ids', id: number) => {
        const current = data[field];
        if (current.includes(id)) {
            setData(
                field,
                current.filter((item) => item !== id),
            );
        } else {
            setData(field, [...current, id]);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(admin.coupons.update.url(coupon.id));
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Kupon Diskon', href: admin.coupons.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit Kupon ${coupon.code} | Admin`} />

            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <Link
                        href={admin.coupons.index()}
                        className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                    <div>
                        <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                            Edit Kupon: {coupon.code}
                        </h1>
                    </div>
                </div>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div className="md:col-span-2">
                                <label
                                    htmlFor="code"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Kode Kupon *
                                </label>
                                <input
                                    type="text"
                                    id="code"
                                    value={data.code}
                                    onChange={(e) =>
                                        setData(
                                            'code',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm uppercase shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    placeholder="PROMO2026"
                                    required
                                />
                                {errors.code && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.code}
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="description"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Deskripsi
                                </label>
                                <textarea
                                    id="description"
                                    rows={2}
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    placeholder="Diskon khusus untuk event..."
                                />
                                {errors.description && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.description}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="discount_type"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Tipe Diskon *
                                </label>
                                <select
                                    id="discount_type"
                                    value={data.discount_type}
                                    onChange={(e) =>
                                        setData('discount_type', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                >
                                    <option value="fixed">
                                        Nominal Tetap (Rp)
                                    </option>
                                    <option value="percentage">
                                        Persentase (%)
                                    </option>
                                </select>
                                {errors.discount_type && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.discount_type}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="discount_amount"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Nilai Diskon *
                                </label>
                                <input
                                    type="number"
                                    id="discount_amount"
                                    value={data.discount_amount}
                                    onChange={(e) =>
                                        setData(
                                            'discount_amount',
                                            e.target.value,
                                        )
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    placeholder={
                                        data.discount_type === 'percentage'
                                            ? '10'
                                            : '50000'
                                    }
                                    min="0"
                                    step={
                                        data.discount_type === 'percentage'
                                            ? '0.1'
                                            : '1'
                                    }
                                    required
                                />
                                {errors.discount_amount && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.discount_amount}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="min_purchase"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Minimal Belanja Rp (Opsional)
                                </label>
                                <input
                                    type="number"
                                    id="min_purchase"
                                    value={data.min_purchase}
                                    onChange={(e) =>
                                        setData('min_purchase', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    placeholder="Contoh: 100000"
                                    min="0"
                                />
                                {errors.min_purchase && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.min_purchase}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="max_uses"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Batas Kuota Total (Opsional)
                                </label>
                                <input
                                    type="number"
                                    id="max_uses"
                                    value={data.max_uses}
                                    onChange={(e) =>
                                        setData('max_uses', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    placeholder="Biarkan kosong untuk unlimited"
                                    min="1"
                                />
                                {errors.max_uses && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.max_uses}
                                    </p>
                                )}
                                <p className="text-muted-foreground mt-1 text-xs">
                                    Kupon ini telah digunakan{' '}
                                    {coupon.used_count} kali.
                                </p>
                            </div>

                            <div>
                                <label
                                    htmlFor="max_uses_per_user"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Maks. Pemakaian per Pembeli (Opsional)
                                </label>
                                <input
                                    type="number"
                                    id="max_uses_per_user"
                                    value={data.max_uses_per_user}
                                    onChange={(e) =>
                                        setData(
                                            'max_uses_per_user',
                                            e.target.value,
                                        )
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    placeholder="Contoh: 1"
                                    min="1"
                                />
                                {errors.max_uses_per_user && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.max_uses_per_user}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center pt-6">
                                <label className="flex cursor-pointer items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={data.is_active}
                                        onChange={(e) =>
                                            setData(
                                                'is_active',
                                                e.target.checked,
                                            )
                                        }
                                        className="text-primary focus:ring-primary dark:checked:bg-primary border-border h-4 w-4 rounded dark:bg-zinc-900"
                                    />
                                    <span className="text-foreground/90 text-sm font-medium">
                                        Kupon Aktif
                                    </span>
                                </label>
                            </div>

                            <div>
                                <label
                                    htmlFor="valid_from"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Berlaku Dari (Opsional)
                                </label>
                                <DateTimeInput
                                    id="valid_from"
                                    value={data.valid_from}
                                    onChange={(val) =>
                                        setData('valid_from', val)
                                    }
                                    className="mt-1 rounded-md py-2"
                                />
                                {errors.valid_from && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.valid_from}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="valid_until"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Berlaku Sampai (Opsional)
                                </label>
                                <DateTimeInput
                                    id="valid_until"
                                    value={data.valid_until}
                                    onChange={(val) =>
                                        setData('valid_until', val)
                                    }
                                    className="mt-1 rounded-md py-2"
                                />
                                {errors.valid_until && (
                                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        {errors.valid_until}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-3 md:col-span-2">
                                <div>
                                    <label
                                        htmlFor="applies_to"
                                        className="text-foreground/90 block text-sm font-medium"
                                    >
                                        Cakupan Kupon
                                    </label>
                                    <select
                                        id="applies_to"
                                        value={data.applies_to}
                                        onChange={(e) =>
                                            setData(
                                                'applies_to',
                                                e.target.value,
                                            )
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    >
                                        <option value="all">
                                            Semua Produk
                                        </option>
                                        <option value="products">
                                            Produk Tertentu Saja
                                        </option>
                                        <option value="categories">
                                            Kategori Tertentu Saja
                                        </option>
                                    </select>
                                    <p className="text-muted-foreground mt-1 text-xs">
                                        Kupon scoped menolak keranjang apabila
                                        terdapat produk di luar target.
                                    </p>
                                </div>

                                {data.applies_to === 'products' && (
                                    <div>
                                        <p className="text-foreground/90 mb-1.5 text-sm font-medium">
                                            Pilih Produk Eligible (
                                            {data.product_ids.length} dipilih)
                                        </p>
                                        <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-zinc-200 p-3 sm:grid-cols-2 dark:border-zinc-700">
                                            {products.map((product) => (
                                                <label
                                                    key={product.id}
                                                    className="flex cursor-pointer items-center gap-2 text-sm"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={data.product_ids.includes(
                                                            product.id,
                                                        )}
                                                        onChange={() =>
                                                            toggleId(
                                                                'product_ids',
                                                                product.id,
                                                            )
                                                        }
                                                        className="text-primary h-4 w-4 rounded border-zinc-300"
                                                    />
                                                    <span className="text-foreground/90 truncate">
                                                        {product.title}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                        {errors.product_ids && (
                                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                                {errors.product_ids}
                                            </p>
                                        )}
                                    </div>
                                )}

                                {data.applies_to === 'categories' && (
                                    <div>
                                        <p className="text-foreground/90 mb-1.5 text-sm font-medium">
                                            Pilih Kategori Eligible (
                                            {data.category_ids.length} dipilih)
                                        </p>
                                        <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-zinc-200 p-3 sm:grid-cols-2 dark:border-zinc-700">
                                            {categories.map((category) => (
                                                <label
                                                    key={category.id}
                                                    className="flex cursor-pointer items-center gap-2 text-sm"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={data.category_ids.includes(
                                                            category.id,
                                                        )}
                                                        onChange={() =>
                                                            toggleId(
                                                                'category_ids',
                                                                category.id,
                                                            )
                                                        }
                                                        className="text-primary h-4 w-4 rounded border-zinc-300"
                                                    />
                                                    <span className="text-foreground/90 truncate">
                                                        {category.name}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                        {errors.category_ids && (
                                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                                {errors.category_ids}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="border-border mt-6 flex items-center justify-end gap-4 border-t pt-6">
                            <Link
                                href={admin.coupons.index()}
                                className="text-muted-foreground text-sm font-medium hover:text-zinc-900 dark:hover:text-zinc-100"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className="bg-primary text-primary-foreground shadow-primary/20 hover:bg-primary/90 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
                            >
                                <Save className="mr-2 h-4 w-4" />
                                Simpan Perubahan
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}
