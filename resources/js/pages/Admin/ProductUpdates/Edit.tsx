import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Info, Save } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import {
    AsyncCombobox,
    type AsyncComboboxOption,
} from '@/components/ui/async-combobox';
import { Button } from '@/components/ui/button';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import InputError from '@/components/input-error';
import {
    fetchAdminProductOptions,
    type LookupProductItem,
} from '@/lib/catalog-lookup';
import { localDateTimeInputToIso, toLocalDateTimeInputValue } from '@/lib/date';
import admin from '@/routes/admin';

export default function ProductUpdatesEdit({
    productUpdate,
    selectedProduct,
}: {
    productUpdate: any;
    selectedProduct?: LookupProductItem | null;
}) {
    const [selectedProductOption, setSelectedProductOption] =
        useState<AsyncComboboxOption | null>(
            selectedProduct
                ? {
                      id: selectedProduct.id,
                      title: selectedProduct.title,
                      subtitle: `/products/${selectedProduct.slug}`,
                      badge:
                          selectedProduct.is_active === false
                              ? 'Nonaktif'
                              : null,
                      meta: selectedProduct,
                  }
                : null,
        );
    const [availableVariations, setAvailableVariations] = useState<
        Array<{ id: number; name: string }>
    >(selectedProduct?.variations ?? []);

    const { data, setData, transform, put, processing, errors } = useForm({
        product_id: String(productUpdate.product_id),
        product_variation_id: productUpdate.product_variation_id
            ? String(productUpdate.product_variation_id)
            : '',
        version: productUpdate.version,
        changelog: productUpdate.changelog,
        email_message: productUpdate.email_message || '',
        notify_users: Boolean(productUpdate.notify_users),
        published_at: toLocalDateTimeInputValue(productUpdate.published_at),
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            published_at: localDateTimeInputToIso(formData.published_at),
        }));
        put(admin.productUpdates.update.url(productUpdate.id));
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Pembaruan Produk', href: admin.productUpdates.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit Pembaruan v${productUpdate.version} | Admin`} />

            <PageHeader
                title={`Edit Pembaruan: v${productUpdate.version}`}
                description="Perbarui catatan perubahan atau informasi rilis produk."
            >
                <Link
                    href={admin.productUpdates.index()}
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
                <div className="min-w-0 space-y-6 lg:col-span-8">
                    {/* Card 1: Informasi Rilis & Catatan Perubahan */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Informasi Rilis &amp; Catatan Perubahan
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pilih produk terkait, tentukan nomor versi, dan
                                perbarui rincian pembaruan untuk pelanggan.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                <div className="grid min-w-0 grid-cols-1 gap-2">
                                    <Label htmlFor="product_id">
                                        Pilih Produk{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <AsyncCombobox
                                        id="product_id"
                                        cacheKey="product-updates-edit"
                                        value={data.product_id}
                                        selectedOption={selectedProductOption}
                                        onChange={(opt) => {
                                            setSelectedProductOption(opt);
                                            const meta = opt?.meta as
                                                | LookupProductItem
                                                | undefined;
                                            setAvailableVariations(
                                                meta?.variations ?? [],
                                            );
                                            setData((prev) => ({
                                                ...prev,
                                                product_id: opt
                                                    ? String(opt.id)
                                                    : '',
                                                product_variation_id: '',
                                            }));
                                        }}
                                        fetchOptions={(query, signal) =>
                                            fetchAdminProductOptions({
                                                query,
                                                signal,
                                                limit: 10,
                                                withVariations: true,
                                            })
                                        }
                                        placeholder="Pilih produk"
                                        searchPlaceholder="Cari judul produk..."
                                        emptyInitialMessage="Belum ada produk."
                                        emptySearchMessage="Produk tidak ditemukan."
                                        itemUnit="produk"
                                        invalid={Boolean(errors.product_id)}
                                    />
                                    <InputError message={errors.product_id} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="version">
                                        Nomor Versi{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="version"
                                        type="text"
                                        value={data.version}
                                        onChange={(e) =>
                                            setData('version', e.target.value)
                                        }
                                        className="font-mono"
                                        placeholder="Contoh: 1.0.1 atau 2.0.0"
                                        required
                                    />
                                    <InputError message={errors.version} />
                                </div>

                                <div className="grid min-w-0 grid-cols-1 gap-2 sm:col-span-2">
                                    <Label htmlFor="product_variation_id">
                                        Target Varian
                                    </Label>
                                    <AppSelect
                                        id="product_variation_id"
                                        value={data.product_variation_id}
                                        onChange={(val) =>
                                            setData('product_variation_id', val)
                                        }
                                        disabled={
                                            !data.product_id ||
                                            availableVariations.length === 0
                                        }
                                        options={[
                                            {
                                                value: '',
                                                label: 'Semua Varian Produk',
                                            },
                                            ...availableVariations.map((v) => ({
                                                value: String(v.id),
                                                label: v.name,
                                            })),
                                        ]}
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Kosongkan agar pembaruan tampil &amp;
                                        terkirim ke semua pembeli produk ini.
                                    </p>
                                    <InputError
                                        message={errors.product_variation_id}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="changelog">
                                    Daftar Perubahan{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Tuliskan rincian fitur baru, perbaikan, atau
                                    info pembaruan yang akan tampil di halaman
                                    akses produk pembeli.
                                </p>
                                <Textarea
                                    id="changelog"
                                    value={data.changelog}
                                    onChange={(e) =>
                                        setData('changelog', e.target.value)
                                    }
                                    className="min-h-[220px] font-mono"
                                    placeholder={
                                        '### Pembaruan Terbaru\n- Menambah tab ringkasan laba bersih bulanan\n- Merapikan rumus rekap transaksi harian\n\n### Perbaikan\n- Memperbaiki perhitungan diskon otomatis di halaman kasir'
                                    }
                                    required
                                />
                                <InputError message={errors.changelog} />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Pesan Notifikasi Email */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Pesan Notifikasi Email
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pesan tambahan atau salam pembuka yang
                                disisipkan ke dalam email notifikasi pembeli
                                produk.
                            </p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="email_message">
                                Pesan Email Tambahan
                            </Label>
                            <Textarea
                                id="email_message"
                                rows={4}
                                value={data.email_message}
                                onChange={(e) =>
                                    setData('email_message', e.target.value)
                                }
                                placeholder="Halo, pembaruan terbaru telah dirilis untuk produk Anda. Silakan buka halaman akses produk pembeli untuk mendapatkan versi terbaru."
                            />
                            <InputError message={errors.email_message} />
                        </div>
                    </section>
                </div>

                {/* Kolom Samping (Sticky di Desktop) */}
                <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    {/* Card A: Publikasi & Notifikasi */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Publikasi &amp; Notifikasi
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Atur waktu rilis dan status pengiriman
                                notifikasi email ke pembeli.
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="published_at">
                                    Tanggal &amp; Waktu Rilis
                                </Label>
                                <DateTimeInput
                                    id="published_at"
                                    value={data.published_at}
                                    onChange={(val) =>
                                        setData('published_at', val)
                                    }
                                    align="right"
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground hover:bg-background focus:bg-background h-10 px-3.5 py-2 shadow-2xs"
                                />
                                <InputError message={errors.published_at} />
                            </div>

                            {!productUpdate.is_notified ? (
                                <label
                                    htmlFor="notify_users"
                                    className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors"
                                >
                                    <input
                                        id="notify_users"
                                        type="checkbox"
                                        checked={data.notify_users}
                                        onChange={(e) =>
                                            setData(
                                                'notify_users',
                                                e.target.checked,
                                            )
                                        }
                                        className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                    />
                                    <span className="select-none">
                                        <span className="text-foreground block text-sm font-medium">
                                            Kirim Email Notifikasi Sekarang
                                        </span>
                                        <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                            Email notifikasi belum pernah
                                            dikirimkan untuk rilis versi ini.
                                        </span>
                                    </span>
                                </label>
                            ) : (
                                <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
                                    <div className="text-xs leading-relaxed">
                                        <p className="font-semibold text-blue-900 dark:text-blue-200">
                                            Email Notifikasi Telah Terkirim
                                        </p>
                                        <p className="mt-1 text-blue-700 dark:text-blue-300/85">
                                            Sistem sudah mengirimkan notifikasi
                                            ke pelanggan untuk versi ini.
                                            Perubahan konten di sini hanya
                                            memperbarui daftar perubahan di
                                            halaman akses produk pembeli.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href={admin.productUpdates.index()}>
                                    Batal
                                </Link>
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

                    {/* Card B: Info Rilis */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-4 border-b pb-4">
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <Info className="text-primary size-4" />
                                Info Rilis
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Dampak pembaruan pada tampilan pembeli.
                            </p>
                        </div>

                        <p className="text-muted-foreground text-xs leading-relaxed">
                            Memperbarui versi atau daftar perubahan akan
                            langsung terlihat oleh pembeli di halaman akses
                            produk pembeli.
                        </p>
                    </section>
                </aside>
            </form>
        </AdminLayout>
    );
}
