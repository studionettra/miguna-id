import { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { ArrowRight, Plus, Settings, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import InputError from '@/components/input-error';
import admin from '@/routes/admin';
import type { FooterContent, FooterNavLink } from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

export function FooterSectionForm({
    value,
    defaultValue,
}: {
    value: FooterContent;
    defaultValue: FooterContent;
}) {
    const { data, setData, put, processing, errors } =
        useForm<FooterContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/footer', { preserveScroll: true });
    };

    const updateColumnLink = (
        columnKey: 'products_column' | 'legal_column',
        idx: number,
        patch: Partial<FooterNavLink>,
    ) => {
        const col = data[columnKey];
        const nextLinks = [...col.links];
        nextLinks[idx] = { ...nextLinks[idx], ...patch };
        setData(columnKey, { ...col, links: nextLinks });
    };

    const addColumnLink = (columnKey: 'products_column' | 'legal_column') => {
        const col = data[columnKey];
        if (col.links.length >= 10) return;
        setData(columnKey, {
            ...col,
            links: [
                ...col.links,
                { label: 'Tautan Baru', href: '/', is_external: false },
            ],
        });
    };

    const removeColumnLink = (
        columnKey: 'products_column' | 'legal_column',
        idx: number,
    ) => {
        const col = data[columnKey];
        if (col.links.length <= 1) return;
        setData(columnKey, {
            ...col,
            links: col.links.filter((_, i) => i !== idx),
        });
    };

    const navigationColumns = [
        {
            key: 'products_column' as const,
            heading: 'Kolom Navigasi Produk',
            description:
                'Daftar tautan utama ke halaman katalog, kategori, atau artikel di footer.',
        },
        {
            key: 'legal_column' as const,
            heading: 'Kolom Navigasi Legalitas',
            description:
                'Daftar tautan ke syarat ketentuan, kebijakan privasi, dan pengembalian dana.',
        },
    ] as const;

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                {/* Card 1: Informasi Brand, Sub-Footer & WhatsApp */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Informasi Brand, Sub-Footer &amp; WhatsApp
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur deskripsi brand di footer, catatan hak cipta,
                            serta pesan bawaan tombol WhatsApp mengambang.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="footer_description">
                                Deskripsi Toko di Kolom Brand
                            </Label>
                            <Textarea
                                id="footer_description"
                                rows={3}
                                maxLength={500}
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.description} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="footer_trust_badge">
                                Teks Lencana Keamanan
                            </Label>
                            <Input
                                id="footer_trust_badge"
                                value={data.trust_badge}
                                onChange={(e) =>
                                    setData('trust_badge', e.target.value)
                                }
                                maxLength={80}
                                required
                            />
                            <InputError message={flatErrors.trust_badge} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="footer_subfooter_note">
                                Catatan Kanan Sub-Footer
                            </Label>
                            <Input
                                id="footer_subfooter_note"
                                value={data.subfooter_note}
                                onChange={(e) =>
                                    setData('subfooter_note', e.target.value)
                                }
                                maxLength={120}
                                required
                            />
                            <InputError message={flatErrors.subfooter_note} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="footer_copyright_text">
                                Teks Hak Cipta (Setelah Nama Toko)
                            </Label>
                            <Input
                                id="footer_copyright_text"
                                value={data.copyright_text}
                                onChange={(e) =>
                                    setData('copyright_text', e.target.value)
                                }
                                maxLength={120}
                                required
                            />
                            <InputError message={flatErrors.copyright_text} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="account_column_title">
                                Judul Kolom Akun &amp; Layanan
                            </Label>
                            <Input
                                id="account_column_title"
                                value={data.account_column_title}
                                onChange={(e) =>
                                    setData(
                                        'account_column_title',
                                        e.target.value,
                                    )
                                }
                                maxLength={50}
                                required
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Isi tautan kolom ini otomatis menyesuaikan
                                status masuk pengguna.
                            </p>
                            <InputError
                                message={flatErrors.account_column_title}
                            />
                        </div>

                        <div className="space-y-4 md:col-span-2">
                            <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                                <input
                                    type="checkbox"
                                    checked={Boolean(
                                        data.whatsapp_cta_enabled ?? true,
                                    )}
                                    onChange={(e) =>
                                        setData(
                                            'whatsapp_cta_enabled',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="text-sm">
                                    <span className="text-foreground block font-medium">
                                        Aktifkan Tombol WhatsApp Mengambang
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                        Menampilkan tombol Chat WhatsApp
                                        melayang di pojok kanan bawah seluruh
                                        halaman publik (memerlukan Nomor
                                        WhatsApp di Pengaturan Toko).
                                    </span>
                                </span>
                            </label>

                            <div className="grid gap-2">
                                <Label htmlFor="whatsapp_cta_message">
                                    Pesan Bawaan Tombol WhatsApp Mengambang
                                </Label>
                                <Input
                                    id="whatsapp_cta_message"
                                    value={data.whatsapp_cta_message}
                                    onChange={(e) =>
                                        setData(
                                            'whatsapp_cta_message',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={250}
                                    required
                                />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Gunakan variabel{' '}
                                    <code>{'{site_name}'}</code> untuk
                                    menyisipkan nama toko secara otomatis.
                                </p>
                                <InputError
                                    message={flatErrors.whatsapp_cta_message}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Card 2 & 3: Kolom Navigasi Produk & Legalitas (Full 8-col width) */}
                {navigationColumns.map(({ key, heading, description }) => {
                    const col = data[key];
                    return (
                        <section
                            key={key}
                            className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs"
                        >
                            <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-foreground text-base font-semibold">
                                            {heading}
                                        </h2>
                                        <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                            {col.links.length}/10
                                        </span>
                                    </div>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        {description}
                                    </p>
                                </div>

                                {col.links.length < 10 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="shrink-0 whitespace-nowrap"
                                        onClick={() => addColumnLink(key)}
                                    >
                                        <Plus className="size-4" />
                                        Tambah Tautan
                                    </Button>
                                )}
                            </div>

                            <div className="space-y-5">
                                <div className="grid gap-2">
                                    <Label htmlFor={`footer_${key}_title`}>
                                        Judul Kolom
                                    </Label>
                                    <Input
                                        id={`footer_${key}_title`}
                                        value={col.title}
                                        onChange={(e) =>
                                            setData(key, {
                                                ...col,
                                                title: e.target.value,
                                            })
                                        }
                                        maxLength={50}
                                        required
                                    />
                                    <InputError
                                        message={flatErrors[`${key}.title`]}
                                    />
                                </div>

                                <div className="space-y-3">
                                    {col.links.map((link, idx) => (
                                        <div
                                            key={idx}
                                            className="border-border bg-muted/25 space-y-3.5 rounded-xl border p-4"
                                        >
                                            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                                                <div className="grid gap-1.5">
                                                    <Label
                                                        htmlFor={`footer_${key}_label_${idx}`}
                                                        className="text-xs"
                                                    >
                                                        Label Tautan #{idx + 1}
                                                    </Label>
                                                    <Input
                                                        id={`footer_${key}_label_${idx}`}
                                                        value={link.label}
                                                        onChange={(e) =>
                                                            updateColumnLink(
                                                                key,
                                                                idx,
                                                                {
                                                                    label: e
                                                                        .target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                        placeholder="Contoh: Semua Produk"
                                                        maxLength={60}
                                                        required
                                                    />
                                                    <InputError
                                                        message={
                                                            flatErrors[
                                                                `${key}.links.${idx}.label`
                                                            ]
                                                        }
                                                    />
                                                </div>

                                                <div className="grid gap-1.5">
                                                    <Label
                                                        htmlFor={`footer_${key}_href_${idx}`}
                                                        className="text-xs"
                                                    >
                                                        URL Tautan #{idx + 1}
                                                    </Label>
                                                    <Input
                                                        id={`footer_${key}_href_${idx}`}
                                                        value={link.href}
                                                        onChange={(e) =>
                                                            updateColumnLink(
                                                                key,
                                                                idx,
                                                                {
                                                                    href: e
                                                                        .target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                        placeholder="/products atau https://..."
                                                        required
                                                    />
                                                    <InputError
                                                        message={
                                                            flatErrors[
                                                                `${key}.links.${idx}.href`
                                                            ]
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            <div className="border-border/60 flex items-center justify-between gap-3 border-t pt-2.5">
                                                <label className="text-muted-foreground flex cursor-pointer items-center gap-2 text-xs">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(
                                                            link.is_external,
                                                        )}
                                                        onChange={(e) =>
                                                            updateColumnLink(
                                                                key,
                                                                idx,
                                                                {
                                                                    is_external:
                                                                        e.target
                                                                            .checked,
                                                                },
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary h-4 w-4 rounded"
                                                    />
                                                    <span>
                                                        Buka di tab baru
                                                        (eksternal)
                                                    </span>
                                                </label>

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    disabled={
                                                        col.links.length <= 1
                                                    }
                                                    onClick={() =>
                                                        removeColumnLink(
                                                            key,
                                                            idx,
                                                        )
                                                    }
                                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2 text-xs"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                    Hapus
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <InputError
                                    message={flatErrors[`${key}.links`]}
                                />
                            </div>
                        </section>
                    );
                })}
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="footer"
                    processing={processing}
                    onResetSuccess={() => setData(defaultValue)}
                >
                    <div className="border-border/70 bg-muted/20 space-y-2 rounded-xl border p-3.5 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Tombol WhatsApp Mengambang
                            </span>
                            <span
                                className={`font-semibold ${
                                    (data.whatsapp_cta_enabled ?? true)
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                {(data.whatsapp_cta_enabled ?? true)
                                    ? 'Aktif'
                                    : 'Nonaktif'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Tautan Kolom Produk
                            </span>
                            <span className="text-foreground font-semibold">
                                {data.products_column.links.length}/10
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Tautan Kolom Legalitas
                            </span>
                            <span className="text-foreground font-semibold">
                                {data.legal_column.links.length}/10
                            </span>
                        </div>
                    </div>
                </SectionFormActions>

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 flex items-center gap-2 border-b pb-4">
                        <Settings className="text-muted-foreground size-4 shrink-0" />
                        <h2 className="text-foreground text-base font-semibold">
                            Catatan Pengaturan Toko
                        </h2>
                    </div>

                    <div className="space-y-4">
                        <p className="text-muted-foreground text-xs leading-relaxed">
                            Perlu mengganti logo, nama toko, alamat, email,
                            nomor WhatsApp, atau banner promo? Seluruh informasi
                            kontak dan identitas dikelola terpusat di menu
                            Pengaturan Toko.
                        </p>
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href={admin.settings.index()}>
                                Buka Pengaturan Toko
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}
