import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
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

    return (
        <form onSubmit={submit} className="space-y-8">
            <div className="space-y-4">
                <div>
                    <h3 className="text-foreground text-base font-semibold">
                        Fat Footer, Sub-Footer &amp; Floating WhatsApp
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        Kontak (alamat, email, nomor WhatsApp) dan logo dikelola
                        dari menu Pengaturan Toko.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-1.5 md:col-span-2">
                        <Label htmlFor="footer_description">
                            Deskripsi Toko di Kolom Brand
                        </Label>
                        <textarea
                            id="footer_description"
                            rows={3}
                            maxLength={500}
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                            className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-3 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                            required
                        />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="footer_trust_badge">
                            Teks Trust Badge Keamanan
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
                    </div>

                    <div className="grid gap-1.5">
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
                    </div>

                    <div className="grid gap-1.5">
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
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="account_column_title">
                            Judul Kolom Akun &amp; Layanan
                        </Label>
                        <Input
                            id="account_column_title"
                            value={data.account_column_title}
                            onChange={(e) =>
                                setData('account_column_title', e.target.value)
                            }
                            maxLength={50}
                            required
                        />
                        <p className="text-muted-foreground text-[11px]">
                            Isi tautan kolom ini otomatis menyesuaikan status
                            login pengguna.
                        </p>
                    </div>

                    <div className="grid gap-1.5 md:col-span-2">
                        <Label htmlFor="whatsapp_cta_message">
                            Pesan Default Tombol WhatsApp Mengambang
                        </Label>
                        <Input
                            id="whatsapp_cta_message"
                            value={data.whatsapp_cta_message}
                            onChange={(e) =>
                                setData('whatsapp_cta_message', e.target.value)
                            }
                            maxLength={250}
                            required
                        />
                        <p className="text-muted-foreground text-[11px]">
                            Gunakan variabel <code>{'{site_name}'}</code> untuk
                            menyisipkan nama toko secara otomatis.
                        </p>
                    </div>
                </div>
            </div>

            {/* Kolom Produk & Legalitas */}
            <div className="border-border grid gap-6 border-t pt-6 lg:grid-cols-2">
                {(
                    [
                        {
                            key: 'products_column' as const,
                            heading: 'Kolom Navigasi Produk',
                        },
                        {
                            key: 'legal_column' as const,
                            heading: 'Kolom Navigasi Legalitas',
                        },
                    ] as const
                ).map(({ key, heading }) => {
                    const col = data[key];
                    return (
                        <div
                            key={key}
                            className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
                        >
                            <div className="flex items-center justify-between">
                                <h4 className="text-foreground text-sm font-semibold">
                                    {heading}
                                </h4>
                                {col.links.length < 10 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => addColumnLink(key)}
                                    >
                                        <Plus className="mr-1 h-3.5 w-3.5" />
                                        Tautan
                                    </Button>
                                )}
                            </div>

                            <div className="grid gap-1.5">
                                <Label>Judul Kolom</Label>
                                <Input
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
                            </div>

                            <div className="space-y-2">
                                {col.links.map((link, idx) => (
                                    <div
                                        key={idx}
                                        className="border-border bg-background space-y-2 rounded-lg border p-2.5 dark:bg-[#0b130a]/80"
                                    >
                                        <div className="grid gap-2 sm:grid-cols-2">
                                            <Input
                                                value={link.label}
                                                onChange={(e) =>
                                                    updateColumnLink(key, idx, {
                                                        label: e.target.value,
                                                    })
                                                }
                                                placeholder="Label tautan"
                                                maxLength={60}
                                                required
                                            />
                                            <Input
                                                value={link.href}
                                                onChange={(e) =>
                                                    updateColumnLink(key, idx, {
                                                        href: e.target.value,
                                                    })
                                                }
                                                placeholder="/products atau https://..."
                                                required
                                            />
                                        </div>
                                        {flatErrors[
                                            `${key}.links.${idx}.href`
                                        ] && (
                                            <p className="text-xs text-red-600 dark:text-red-400">
                                                {
                                                    flatErrors[
                                                        `${key}.links.${idx}.href`
                                                    ]
                                                }
                                            </p>
                                        )}
                                        <div className="flex items-center justify-between">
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
                                                    className="h-3.5 w-3.5 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                                                />
                                                Buka di tab baru (eksternal)
                                            </label>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={col.links.length <= 1}
                                                onClick={() =>
                                                    removeColumnLink(key, idx)
                                                }
                                                className="h-7 px-2 text-rose-600"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            <SectionFormActions
                section="footer"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
        </form>
    );
}
