import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import InputError from '@/components/input-error';
import { localDateTimeInputToIso, toLocalDateTimeInputValue } from '@/lib/date';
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
    const { data, setData, transform, put, processing, errors } = useForm({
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
        require_login: Boolean(coupon.require_login),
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
        transform((formData) => ({
            ...formData,
            valid_from: localDateTimeInputToIso(formData.valid_from),
            valid_until: localDateTimeInputToIso(formData.valid_until),
        }));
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

            <PageHeader
                title={`Edit Kupon: ${coupon.code}`}
                description="Perbarui ketentuan diskon, batas kuota, masa berlaku, dan cakupan kupon promosi."
            >
                <Link
                    href={admin.coupons.index()}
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
                    {/* Card 1: Informasi Kupon */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Informasi Kupon
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Kode unik yang dimasukkan pembeli saat checkout
                                beserta catatan singkat mengenai promosi.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="code">
                                    Kode Kupon{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="code"
                                    type="text"
                                    value={data.code}
                                    onChange={(e) =>
                                        setData(
                                            'code',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="Contoh: PROMO2026"
                                    className="font-mono font-semibold tracking-wider uppercase"
                                    required
                                />
                                <InputError message={errors.code} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="description">
                                    Deskripsi Kupon (Opsional)
                                </Label>
                                <Textarea
                                    id="description"
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    placeholder="Diskon khusus untuk acara peluncuran produk..."
                                />
                                <InputError message={errors.description} />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Ketentuan Diskon & Kuota */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Ketentuan Diskon &amp; Kuota
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Tentukan tipe potongan harga, minimal belanja,
                                batas kuota pemakaian, dan jadwal masa berlaku.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="discount_type">
                                        Tipe Diskon{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <NativeSelect
                                        id="discount_type"
                                        value={data.discount_type}
                                        onChange={(e) =>
                                            setData(
                                                'discount_type',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="fixed">
                                            Nominal Tetap (Rp)
                                        </option>
                                        <option value="percentage">
                                            Persentase (%)
                                        </option>
                                        <option value="fixed_price">
                                            Harga Seragam per Item (Rp)
                                        </option>
                                    </NativeSelect>
                                    <InputError
                                        message={errors.discount_type}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="discount_amount">
                                        {data.discount_type === 'fixed_price'
                                            ? 'Harga Seragam per Item (Rp)'
                                            : 'Nilai Diskon'}{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="discount_amount"
                                        type="number"
                                        value={data.discount_amount}
                                        onChange={(e) =>
                                            setData(
                                                'discount_amount',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={
                                            data.discount_type === 'percentage'
                                                ? 'Contoh: 10'
                                                : data.discount_type ===
                                                    'fixed_price'
                                                  ? 'Contoh: 1'
                                                  : 'Contoh: 50000'
                                        }
                                        min={
                                            data.discount_type === 'fixed_price'
                                                ? '1'
                                                : '0'
                                        }
                                        step={
                                            data.discount_type === 'percentage'
                                                ? '0.1'
                                                : '1'
                                        }
                                        required
                                    />
                                    {data.discount_type === 'fixed_price' && (
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            Setiap produk berbayar di keranjang
                                            dihitung dengan harga akhir ini
                                            (contoh: 3 produk = Rp 3). Produk
                                            gratis (Rp 0) tetap Rp 0. Minimal Rp
                                            1 dan hanya berlaku selama metode
                                            pembayaran yang aktif hanya QRIS.
                                        </p>
                                    )}
                                    <InputError
                                        message={errors.discount_amount}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="min_purchase">
                                        Minimal Belanja Rp (Opsional)
                                    </Label>
                                    <Input
                                        id="min_purchase"
                                        type="number"
                                        value={data.min_purchase}
                                        onChange={(e) =>
                                            setData(
                                                'min_purchase',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: 100000"
                                        min="0"
                                    />
                                    <InputError message={errors.min_purchase} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="max_uses">
                                        Batas Kuota Total (Opsional)
                                    </Label>
                                    <Input
                                        id="max_uses"
                                        type="number"
                                        value={data.max_uses}
                                        onChange={(e) =>
                                            setData('max_uses', e.target.value)
                                        }
                                        placeholder="Kosongkan jika tanpa batas"
                                        min="1"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Kupon ini telah digunakan{' '}
                                        {coupon.used_count} kali.
                                    </p>
                                    <InputError message={errors.max_uses} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="max_uses_per_user">
                                        Maks. Pemakaian per Pembeli (Opsional)
                                    </Label>
                                    <Input
                                        id="max_uses_per_user"
                                        type="number"
                                        value={data.max_uses_per_user}
                                        onChange={(e) =>
                                            setData(
                                                'max_uses_per_user',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: 1 (kosongkan jika bebas)"
                                        min="1"
                                    />
                                    <InputError
                                        message={errors.max_uses_per_user}
                                    />
                                </div>
                            </div>

                            <label
                                htmlFor="require_login"
                                className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors"
                            >
                                <input
                                    id="require_login"
                                    type="checkbox"
                                    checked={Boolean(data.require_login)}
                                    onChange={(e) =>
                                        setData(
                                            'require_login',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span>
                                    <span className="text-foreground block text-sm font-medium">
                                        Wajib Login Member
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                        Hanya member yang sudah masuk dengan
                                        email terverifikasi (termasuk masuk
                                        dengan Google) yang dapat memakai kupon
                                        ini. Pembelian tanpa login (pembeli
                                        tamu) tetap berjalan normal. Disarankan
                                        aktif untuk promo sensitif seperti Rp 1.
                                    </span>
                                </span>
                            </label>

                            <div className="border-border/70 grid grid-cols-1 items-start gap-5 border-t pt-5 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="valid_from">
                                        Berlaku Mulai (Opsional)
                                    </Label>
                                    <DateTimeInput
                                        id="valid_from"
                                        value={data.valid_from}
                                        onChange={(val) =>
                                            setData('valid_from', val)
                                        }
                                        className="h-10 px-3.5 py-2"
                                    />
                                    <InputError message={errors.valid_from} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="valid_until">
                                        Berlaku Sampai (Opsional)
                                    </Label>
                                    <DateTimeInput
                                        id="valid_until"
                                        value={data.valid_until}
                                        onChange={(val) =>
                                            setData('valid_until', val)
                                        }
                                        className="h-10 px-3.5 py-2"
                                    />
                                    <InputError message={errors.valid_until} />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Card 3: Cakupan Kupon */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Cakupan Kupon
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Tentukan apakah kupon berlaku untuk semua produk
                                atau dibatasi pada produk maupun kategori
                                tertentu.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="applies_to">
                                    Target Cakupan
                                </Label>
                                <NativeSelect
                                    id="applies_to"
                                    value={data.applies_to}
                                    onChange={(e) =>
                                        setData('applies_to', e.target.value)
                                    }
                                    className="sm:max-w-sm"
                                >
                                    <option value="all">Semua Produk</option>
                                    <option value="products">
                                        Produk Tertentu Saja
                                    </option>
                                    <option value="categories">
                                        Kategori Tertentu Saja
                                    </option>
                                </NativeSelect>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Kupon bercakupan khusus hanya berlaku
                                    apabila seluruh item di keranjang sesuai
                                    dengan produk atau kategori yang dipilih.
                                </p>
                                <InputError message={errors.applies_to} />
                            </div>

                            {data.applies_to === 'products' && (
                                <div className="grid gap-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label>
                                            Pilih Produk yang Memenuhi Syarat
                                        </Label>
                                        <span className="bg-muted text-muted-foreground rounded-lg px-2.5 py-1 text-xs font-medium">
                                            {data.product_ids.length} dipilih
                                        </span>
                                    </div>
                                    <div className="border-border bg-muted/25 grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border p-2.5 sm:grid-cols-2">
                                        {products.map((product) => {
                                            const checked =
                                                data.product_ids.includes(
                                                    product.id,
                                                );
                                            return (
                                                <label
                                                    key={product.id}
                                                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-sm transition-colors ${
                                                        checked
                                                            ? 'bg-primary/5 text-foreground'
                                                            : 'text-foreground/90 hover:bg-accent/60'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleId(
                                                                'product_ids',
                                                                product.id,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                                    />
                                                    <span className="truncate">
                                                        {product.title}
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <InputError message={errors.product_ids} />
                                </div>
                            )}

                            {data.applies_to === 'categories' && (
                                <div className="grid gap-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label>
                                            Pilih Kategori yang Memenuhi Syarat
                                        </Label>
                                        <span className="bg-muted text-muted-foreground rounded-lg px-2.5 py-1 text-xs font-medium">
                                            {data.category_ids.length} dipilih
                                        </span>
                                    </div>
                                    <div className="border-border bg-muted/25 grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border p-2.5 sm:grid-cols-2">
                                        {categories.map((category) => {
                                            const checked =
                                                data.category_ids.includes(
                                                    category.id,
                                                );
                                            return (
                                                <label
                                                    key={category.id}
                                                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-sm transition-colors ${
                                                        checked
                                                            ? 'bg-primary/5 text-foreground'
                                                            : 'text-foreground/90 hover:bg-accent/60'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleId(
                                                                'category_ids',
                                                                category.id,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                                    />
                                                    <span className="truncate">
                                                        {category.name}
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <InputError message={errors.category_ids} />
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    {/* Card A: Status & Aksi */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Status &amp; Aksi
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Atur status aktif kupon dan simpan perubahan.
                            </p>
                        </div>

                        <label
                            htmlFor="is_active"
                            className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors"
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
                                    Kupon Aktif
                                </span>
                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                    Kupon dapat digunakan pembeli saat checkout
                                    sesuai jadwal dan kuota.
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
                                <Link href={admin.coupons.index()}>Batal</Link>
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

                    {/* Card B: Ringkasan Penggunaan */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-4 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Ringkasan Penggunaan
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Catatan pemakaian kupon hingga saat ini.
                            </p>
                        </div>

                        <div className="border-border bg-muted/25 space-y-2.5 rounded-xl border p-4 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground">
                                    Telah Digunakan
                                </span>
                                <span className="text-foreground font-semibold">
                                    {coupon.used_count} /{' '}
                                    {data.max_uses ? data.max_uses : '∞'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground">
                                    Batas Kuota
                                </span>
                                <span className="text-foreground font-medium">
                                    {data.max_uses
                                        ? `${data.max_uses} kali`
                                        : 'Tanpa batas'}
                                </span>
                            </div>
                        </div>

                        <div className="text-muted-foreground mt-4 space-y-2 text-xs leading-relaxed">
                            <p>
                                Mengubah batas kuota tidak menghapus riwayat
                                pemakaian kupon yang sudah tercatat.
                            </p>
                            <p>
                                Nonaktifkan kupon jika ingin menghentikan
                                promosi sementara tanpa menghapus data.
                            </p>
                        </div>
                    </section>
                </aside>
            </form>
        </AdminLayout>
    );
}
