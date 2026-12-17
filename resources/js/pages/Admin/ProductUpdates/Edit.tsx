import { Head, Link, useForm } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, Info, Mail, Save } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { toLocalDateTimeInputValue } from '@/lib/date';
import admin from '@/routes/admin';

export default function ProductUpdatesEdit({
    productUpdate,
    products,
}: {
    productUpdate: any;
    products: any[];
}) {
    const { data, setData, put, processing, errors } = useForm({
        product_id: productUpdate.product_id,
        version: productUpdate.version,
        changelog: productUpdate.changelog,
        email_message: productUpdate.email_message || '',
        notify_users: false, // Default to false when editing
        published_at: toLocalDateTimeInputValue(productUpdate.published_at),
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(admin.productUpdates.update.url(productUpdate.id));
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Pembaruan Produk', href: admin.productUpdates.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit Pembaruan v${productUpdate.version} | Admin`} />

            <div className="space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link
                            href={admin.productUpdates.index()}
                            className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-2xs transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div>
                            <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                                Edit Pembaruan: v{productUpdate.version}
                            </h1>
                            <p className="text-muted-foreground text-sm">
                                Perbarui catatan perubahan atau informasi rilis
                                produk.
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
                                        htmlFor="product_id"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Pilih Produk{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="product_id"
                                        value={data.product_id}
                                        onChange={(e) =>
                                            setData(
                                                'product_id',
                                                e.target.value,
                                            )
                                        }
                                        className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                        required
                                    >
                                        {products.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.title}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.product_id && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.product_id}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="version"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Nomor Versi{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        id="version"
                                        value={data.version}
                                        onChange={(e) =>
                                            setData('version', e.target.value)
                                        }
                                        className="focus:border-primary focus:ring-primary border-border focus:bg-background dark:text-foreground w-full rounded-xl bg-zinc-50/50 px-4 py-3 font-mono shadow-sm transition-colors hover:bg-zinc-50 dark:bg-[#0b130a]/80"
                                        required
                                    />
                                    {errors.version && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.version}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label
                                        htmlFor="published_at"
                                        className="text-foreground/90 mb-2 block text-sm font-medium"
                                    >
                                        Tanggal & Waktu Rilis
                                    </label>
                                    <DateTimeInput
                                        id="published_at"
                                        value={data.published_at}
                                        onChange={(val) =>
                                            setData('published_at', val)
                                        }
                                        align="right"
                                        className="bg-background dark:bg-[#0b130a]/80"
                                    />
                                    {errors.published_at && (
                                        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                            {errors.published_at}
                                        </p>
                                    )}
                                </div>

                                <div className="border-border bg-muted/40 text-muted-foreground space-y-2 rounded-xl border p-4 text-xs">
                                    <div className="text-foreground/90 flex items-center gap-2 text-sm font-medium">
                                        <Info className="text-primary h-4 w-4" />
                                        Info Rilis
                                    </div>
                                    <p className="leading-relaxed">
                                        Memperbarui versi atau changelog akan
                                        langsung terlihat oleh pembeli di area
                                        unduhan produk mereka.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Middle Section: Changelog */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="changelog"
                                    className="text-foreground/90 block text-sm font-medium"
                                >
                                    Catatan Perubahan (Changelog Markdown){' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs font-medium">
                                    Markdown Didukung
                                </span>
                            </div>
                            <textarea
                                id="changelog"
                                value={data.changelog}
                                onChange={(e) =>
                                    setData('changelog', e.target.value)
                                }
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 min-h-[220px] w-full rounded-xl border px-4 py-3.5 font-mono text-sm leading-relaxed shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                required
                            />
                            {errors.changelog && (
                                <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                    {errors.changelog}
                                </p>
                            )}
                        </div>

                        {/* Secondary Section: Email Message */}
                        <div className="border-border bg-muted/40 space-y-4 rounded-2xl border p-6 lg:p-8">
                            <div className="flex items-center gap-3">
                                <div className="bg-primary/10 text-primary rounded-xl p-2.5">
                                    <Mail className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-foreground text-base font-semibold">
                                        Pesan Notifikasi Email Pelanggan
                                    </h3>
                                    <p className="text-muted-foreground text-sm">
                                        Pesan ekstra yang disisipkan ke dalam
                                        email notifikasi pembeli.
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="email_message"
                                    className="text-foreground/90 mb-2 block text-sm font-medium"
                                >
                                    Pesan Email Tambahan (Opsional)
                                </label>
                                <textarea
                                    id="email_message"
                                    value={data.email_message}
                                    onChange={(e) =>
                                        setData('email_message', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 min-h-[100px] w-full rounded-xl border px-4 py-3 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                />
                                {errors.email_message && (
                                    <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                                        {errors.email_message}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Bottom Section: Broadcast Email Checkbox or Notice */}
                        {!productUpdate.is_notified ? (
                            <div>
                                <label
                                    htmlFor="notify_users"
                                    className="border-border bg-muted/40 inline-flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors hover:bg-zinc-100/50 sm:items-center sm:p-5 dark:hover:bg-zinc-900/50"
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
                                        className="text-primary focus:ring-primary dark:checked:bg-primary mt-0.5 h-5 w-5 cursor-pointer rounded border-zinc-300 transition-colors sm:mt-0 dark:border-zinc-700 dark:bg-zinc-950"
                                    />
                                    <div className="select-none">
                                        <span className="text-foreground block text-sm font-medium">
                                            Kirim Email Notifikasi Sekarang
                                        </span>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Email blast belum pernah dikirimkan
                                            untuk rilis versi ini.
                                        </span>
                                    </div>
                                </label>
                            </div>
                        ) : (
                            <div className="flex items-start gap-3.5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-blue-800 sm:p-5 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
                                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                                <div className="text-sm">
                                    <p className="font-semibold text-blue-900 dark:text-blue-200">
                                        Email Notifikasi Telah Terkirim
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-blue-700 dark:text-blue-300/80">
                                        Sistem sudah pernah mengirimkan
                                        notifikasi ke pelanggan untuk versi ini.
                                        Perubahan konten di sini hanya akan
                                        memperbarui tampilan changelog di area
                                        member.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Form Actions */}
                        <div className="border-border flex justify-end gap-3 border-t pt-8">
                            <Link
                                href={admin.productUpdates.index()}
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
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}
