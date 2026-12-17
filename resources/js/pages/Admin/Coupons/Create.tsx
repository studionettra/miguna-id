import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Info, Save, Tag } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { DateTimeInput } from '@/components/ui/datetime-input';
import admin from '@/routes/admin';

interface OptionItem {
    id: number;
    title?: string;
    name?: string;
}

export default function CouponsCreate({
    products = [],
    categories = [],
}: {
    products?: OptionItem[];
    categories?: OptionItem[];
}) {
    const { data, setData, post, processing, errors } = useForm({
        code: '',
        description: '',
        discount_type: 'fixed',
        discount_amount: '',
        min_purchase: '',
        max_uses: '',
        max_uses_per_user: '',
        valid_from: '',
        valid_until: '',
        is_active: true,
        applies_to: 'all',
        product_ids: [] as number[],
        category_ids: [] as number[],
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
        post(admin.coupons.store.url());
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Kupon Diskon', href: admin.coupons.index() },
        { title: 'Buat Baru', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Kupon Diskon | Admin" />

            <div className="space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link
                            href={admin.coupons.index()}
                            className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-2xs transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div>
                            <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                                Buat Kupon Baru
                            </h1>
                            <p className="text-muted-foreground text-sm">
                                Atur kode kupon promosi, besaran diskon, dan
                                batas kuota penggunaan.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs lg:p-8">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Top Section: Basic Info */}
                        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                            <div className="space-y-6 md:col-span-2">
                                <div>
                                    <label
                                        htmlFor="code"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Kode Kupon{' '}
                                        <span className="text-red-500">*</span>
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
                                        className="focus:border-primary focus:ring-primary border-border focus:bg-background dark:text-foreground w-full rounded-xl bg-zinc-50/50 px-4 py-3 font-mono font-semibold tracking-wider uppercase shadow-sm transition-colors hover:bg-zinc-50 dark:bg-[#0b130a]/80"
                                        placeholder="PROMO2026"
                                        required
                                    />
                                    {errors.code && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.code}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="description"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Deskripsi Kupon (Opsional)
                                    </label>
                                    <textarea
                                        id="description"
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        className="focus:border-primary focus:ring-primary border-border focus:bg-background dark:text-foreground min-h-[90px] w-full rounded-xl bg-zinc-50/50 px-4 py-3 shadow-sm transition-colors hover:bg-zinc-50 dark:bg-[#0b130a]/80"
                                        placeholder="Diskon khusus untuk event peluncuran..."
                                    />
                                    {errors.description && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="border-border bg-muted/40 text-muted-foreground space-y-3 rounded-2xl border p-5 text-xs">
                                    <div className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                        <Info className="text-primary h-4 w-4" />
                                        Tips Kupon Diskon
                                    </div>
                                    <p className="leading-relaxed">
                                        Gunakan kode yang mudah diingat seperti{' '}
                                        <strong>HEMAT10</strong> atau{' '}
                                        <strong>DISKON50K</strong>.
                                    </p>
                                    <p className="leading-relaxed">
                                        Batas kuota dan masa berlaku dapat
                                        dikosongkan jika kupon berlaku selamanya
                                        tanpa batas pengguna.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Middle Section: Discount Rules */}
                        <div className="border-border bg-muted/40 space-y-6 rounded-2xl border p-6 lg:p-8">
                            <div className="flex items-center gap-3">
                                <div className="bg-primary/10 text-primary rounded-xl p-2.5">
                                    <Tag className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-foreground text-base font-semibold">
                                        Ketentuan & Besaran Diskon
                                    </h3>
                                    <p className="text-muted-foreground text-sm">
                                        Tentukan persentase potongan harga atau
                                        nilai nominal tetap.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="discount_type"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Tipe Diskon{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="discount_type"
                                        value={data.discount_type}
                                        onChange={(e) =>
                                            setData(
                                                'discount_type',
                                                e.target.value,
                                            )
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                    >
                                        <option value="fixed">
                                            Nominal Tetap (Rp)
                                        </option>
                                        <option value="percentage">
                                            Persentase (%)
                                        </option>
                                    </select>
                                    {errors.discount_type && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.discount_type}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="discount_amount"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Nilai Diskon{' '}
                                        <span className="text-red-500">*</span>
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
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder={
                                            data.discount_type === 'percentage'
                                                ? 'Contoh: 10'
                                                : 'Contoh: 50000'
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
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.discount_amount}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="min_purchase"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Minimal Belanja Rp (Opsional)
                                    </label>
                                    <input
                                        type="number"
                                        id="min_purchase"
                                        value={data.min_purchase}
                                        onChange={(e) =>
                                            setData(
                                                'min_purchase',
                                                e.target.value,
                                            )
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder="Contoh: 100000"
                                        min="0"
                                    />
                                    {errors.min_purchase && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.min_purchase}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="max_uses"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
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
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder="Biarkan kosong untuk tanpa batas (unlimited)"
                                        min="1"
                                    />
                                    {errors.max_uses && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.max_uses}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="max_uses_per_user"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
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
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        placeholder="Contoh: 1 (kosongkan jika bebas)"
                                        min="1"
                                    />
                                    {errors.max_uses_per_user && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.max_uses_per_user}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="valid_from"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Berlaku Mulai (Opsional)
                                    </label>
                                    <DateTimeInput
                                        id="valid_from"
                                        value={data.valid_from}
                                        onChange={(val) =>
                                            setData('valid_from', val)
                                        }
                                    />
                                    {errors.valid_from && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.valid_from}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="valid_until"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Berlaku Sampai (Opsional)
                                    </label>
                                    <DateTimeInput
                                        id="valid_until"
                                        value={data.valid_until}
                                        onChange={(val) =>
                                            setData('valid_until', val)
                                        }
                                    />
                                    {errors.valid_until && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.valid_until}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Target Scope Section */}
                        <div className="border-border bg-muted/40 space-y-4 rounded-2xl border p-6 lg:p-8">
                            <div>
                                <label
                                    htmlFor="applies_to"
                                    className="text-foreground/90 mb-2 block text-sm font-medium"
                                >
                                    Cakupan Kupon
                                </label>
                                <select
                                    id="applies_to"
                                    value={data.applies_to}
                                    onChange={(e) =>
                                        setData('applies_to', e.target.value)
                                    }
                                    className="focus:border-primary focus:ring-primary border-border bg-background dark:text-foreground w-full rounded-xl px-4 py-3 shadow-sm transition-colors md:max-w-sm dark:bg-[#0b130a]/80"
                                >
                                    <option value="all">Semua Produk</option>
                                    <option value="products">
                                        Produk Tertentu Saja
                                    </option>
                                    <option value="categories">
                                        Kategori Tertentu Saja
                                    </option>
                                </select>
                                <p className="text-muted-foreground mt-2 text-xs">
                                    Jika memilih produk atau kategori tertentu,
                                    kupon hanya berlaku bila seluruh item di
                                    keranjang sesuai dengan target tersebut.
                                </p>
                            </div>

                            {data.applies_to === 'products' && (
                                <div>
                                    <p className="text-foreground/90 mb-2 text-sm font-medium">
                                        Pilih Produk Eligible (
                                        {data.product_ids.length} dipilih)
                                    </p>
                                    <div className="border-border bg-background grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-xl border p-3 sm:grid-cols-2 dark:bg-[#0b130a]/80">
                                        {products.map((product) => (
                                            <label
                                                key={product.id}
                                                className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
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
                                                    className="text-primary focus:ring-primary h-4 w-4 rounded border-zinc-300"
                                                />
                                                <span className="text-foreground/90 truncate">
                                                    {product.title}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                    {errors.product_ids && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.product_ids}
                                        </p>
                                    )}
                                </div>
                            )}

                            {data.applies_to === 'categories' && (
                                <div>
                                    <p className="text-foreground/90 mb-2 text-sm font-medium">
                                        Pilih Kategori Eligible (
                                        {data.category_ids.length} dipilih)
                                    </p>
                                    <div className="border-border bg-background grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-xl border p-3 sm:grid-cols-2 dark:bg-[#0b130a]/80">
                                        {categories.map((category) => (
                                            <label
                                                key={category.id}
                                                className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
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
                                                    className="text-primary focus:ring-primary h-4 w-4 rounded border-zinc-300"
                                                />
                                                <span className="text-foreground/90 truncate">
                                                    {category.name}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                    {errors.category_ids && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.category_ids}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Bottom Section: Active Status Checkbox */}
                        <div>
                            <label
                                htmlFor="is_active"
                                className="border-border bg-muted/40 inline-flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-zinc-100/50 dark:hover:bg-zinc-900/50"
                            >
                                <input
                                    id="is_active"
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(e) =>
                                        setData('is_active', e.target.checked)
                                    }
                                    className="text-primary focus:ring-primary dark:checked:bg-primary h-5 w-5 cursor-pointer rounded border-zinc-300 transition-colors dark:border-zinc-700 dark:bg-zinc-950"
                                />
                                <span className="text-foreground/90 pr-2 text-sm font-medium select-none">
                                    Aktifkan Kupon Ini Sekarang
                                </span>
                            </label>
                        </div>

                        {/* Form Actions */}
                        <div className="border-border flex justify-end gap-3 border-t pt-8">
                            <Link
                                href={admin.coupons.index()}
                                className="bg-card text-card-foreground text-foreground/90 hover:bg-accent inline-flex items-center justify-center rounded-full border border-zinc-300 px-6 py-2.5 text-sm font-medium shadow-sm transition-colors focus:outline-none dark:border-zinc-700"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className="bg-primary text-primary-foreground shadow-primary/20 hover:bg-primary/90 inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 focus:outline-none active:translate-y-0 disabled:opacity-50"
                            >
                                <Save className="mr-2 h-4 w-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Kupon'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}
