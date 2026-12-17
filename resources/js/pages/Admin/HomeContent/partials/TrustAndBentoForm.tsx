import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ICON_LABELS } from '@/lib/icon-registry';
import type {
    HomeBentoContent,
    HomeTrustBarContent,
} from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

const COLOR_THEME_LABELS: Record<string, string> = {
    rose: 'Merah / Rose',
    emerald: 'Hijau / Emerald',
    purple: 'Ungu / Purple',
    amber: 'Kuning / Amber',
    zinc: 'Netral / Zinc',
};

export function TrustBarForm({
    value,
    defaultValue,
    iconOptions,
    colorThemes,
}: {
    value: HomeTrustBarContent;
    defaultValue: HomeTrustBarContent;
    iconOptions: string[];
    colorThemes: string[];
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeTrustBarContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/trust_bar', { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-foreground text-base font-semibold">
                        Trust Bar (Bar Keunggulan di Bawah Hero)
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        Menampilkan 1 hingga 6 poin jaminan layanan secara
                        sejajar.
                    </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2">
                    <input
                        type="checkbox"
                        checked={Boolean(data.enabled)}
                        onChange={(e) => setData('enabled', e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                    />
                    <span className="text-sm font-medium">
                        Aktifkan Trust Bar
                    </span>
                </label>
            </div>

            <div className="space-y-3">
                {data.items.map((item, idx) => (
                    <div
                        key={idx}
                        className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold uppercase">
                                Item #{idx + 1}
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={data.items.length <= 1}
                                onClick={() =>
                                    setData(
                                        'items',
                                        data.items.filter((_, i) => i !== idx),
                                    )
                                }
                                className="text-rose-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>

                        <div className="grid gap-3 md:grid-cols-4">
                            <div className="grid gap-1.5">
                                <Label>Ikon</Label>
                                <select
                                    value={item.icon}
                                    onChange={(e) => {
                                        const next = [...data.items];
                                        next[idx] = {
                                            ...next[idx],
                                            icon: e.target.value,
                                        };
                                        setData('items', next);
                                    }}
                                    className="border-border bg-card text-card-foreground rounded-md border px-2.5 py-2 text-sm"
                                >
                                    {iconOptions.map((icon) => (
                                        <option key={icon} value={icon}>
                                            {ICON_LABELS[icon] || icon}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid gap-1.5">
                                <Label>Warna Aksen</Label>
                                <select
                                    value={item.color_theme}
                                    onChange={(e) => {
                                        const next = [...data.items];
                                        next[idx] = {
                                            ...next[idx],
                                            color_theme: e.target.value as any,
                                        };
                                        setData('items', next);
                                    }}
                                    className="border-border bg-card text-card-foreground rounded-md border px-2.5 py-2 text-sm"
                                >
                                    {colorThemes.map((theme) => (
                                        <option key={theme} value={theme}>
                                            {COLOR_THEME_LABELS[theme] || theme}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid gap-1.5 md:col-span-2">
                                <Label>Judul Singkat</Label>
                                <Input
                                    value={item.title}
                                    onChange={(e) => {
                                        const next = [...data.items];
                                        next[idx] = {
                                            ...next[idx],
                                            title: e.target.value,
                                        };
                                        setData('items', next);
                                    }}
                                    maxLength={60}
                                    required
                                />
                            </div>

                            <div className="grid gap-1.5 md:col-span-4">
                                <Label>Deskripsi Singkat</Label>
                                <Input
                                    value={item.description}
                                    onChange={(e) => {
                                        const next = [...data.items];
                                        next[idx] = {
                                            ...next[idx],
                                            description: e.target.value,
                                        };
                                        setData('items', next);
                                    }}
                                    maxLength={160}
                                    required
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {data.items.length < 6 && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        setData('items', [
                            ...data.items,
                            {
                                icon: 'check-circle',
                                color_theme: 'emerald',
                                title: 'Keunggulan Baru',
                                description: 'Deskripsi singkat keunggulan.',
                            },
                        ])
                    }
                >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Tambah Item Trust Bar
                </Button>
            )}

            {flatErrors.items && (
                <p className="text-xs text-red-600 dark:text-red-400">
                    {flatErrors.items}
                </p>
            )}

            <SectionFormActions
                section="trust_bar"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
        </form>
    );
}

export function BentoSectionForm({
    value,
    defaultValue,
    iconOptions,
}: {
    value: HomeBentoContent;
    defaultValue: HomeBentoContent;
    iconOptions: string[];
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeBentoContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/bento', { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-foreground text-base font-semibold">
                        Bento Grid Features (Kelebihan Utama)
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        Section grid keunggulan produk beserta banner CTA
                        pendaftaran di bagian bawah.
                    </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2">
                    <input
                        type="checkbox"
                        checked={Boolean(data.enabled)}
                        onChange={(e) => setData('enabled', e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                    />
                    <span className="text-sm font-medium">
                        Aktifkan Section Bento
                    </span>
                </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-1.5">
                    <Label>Eyebrow</Label>
                    <Input
                        value={data.eyebrow}
                        onChange={(e) => setData('eyebrow', e.target.value)}
                        maxLength={50}
                        required
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label>Judul Section</Label>
                    <Input
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        maxLength={120}
                        required
                    />
                </div>
                <div className="grid gap-1.5 md:col-span-2">
                    <Label>Subjudul / Deskripsi Section</Label>
                    <textarea
                        rows={2}
                        maxLength={300}
                        value={data.subtitle}
                        onChange={(e) => setData('subtitle', e.target.value)}
                        className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-3 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                        required
                    />
                </div>
            </div>

            {/* Cards */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label>Kartu Fitur Grid (Maks. 4)</Label>
                    {data.cards.length < 4 && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                setData('cards', [
                                    ...data.cards,
                                    {
                                        icon: 'box',
                                        title: 'Fitur Baru',
                                        description: 'Penjelasan fitur.',
                                        col_span: 1,
                                    },
                                ])
                            }
                        >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Tambah Kartu
                        </Button>
                    )}
                </div>

                {data.cards.map((card, idx) => (
                    <div
                        key={idx}
                        className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold uppercase">
                                Kartu #{idx + 1}
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={data.cards.length <= 1}
                                onClick={() =>
                                    setData(
                                        'cards',
                                        data.cards.filter((_, i) => i !== idx),
                                    )
                                }
                                className="text-rose-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>

                        <div className="grid gap-3 md:grid-cols-4">
                            <div className="grid gap-1.5">
                                <Label>Ikon</Label>
                                <select
                                    value={card.icon}
                                    onChange={(e) => {
                                        const next = [...data.cards];
                                        next[idx] = {
                                            ...next[idx],
                                            icon: e.target.value,
                                        };
                                        setData('cards', next);
                                    }}
                                    className="border-border bg-card text-card-foreground rounded-md border px-2.5 py-2 text-sm"
                                >
                                    {iconOptions.map((icon) => (
                                        <option key={icon} value={icon}>
                                            {ICON_LABELS[icon] || icon}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Lebar Kolom (Grid 3)</Label>
                                <select
                                    value={card.col_span}
                                    onChange={(e) => {
                                        const next = [...data.cards];
                                        next[idx] = {
                                            ...next[idx],
                                            col_span: Number(e.target.value) as
                                                | 1
                                                | 2
                                                | 3,
                                        };
                                        setData('cards', next);
                                    }}
                                    className="border-border bg-card text-card-foreground rounded-md border px-2.5 py-2 text-sm"
                                >
                                    <option value={1}>1 Kolom</option>
                                    <option value={2}>2 Kolom</option>
                                    <option value={3}>3 Kolom (Penuh)</option>
                                </select>
                            </div>
                            <div className="grid gap-1.5 md:col-span-2">
                                <Label>Judul Kartu</Label>
                                <Input
                                    value={card.title}
                                    onChange={(e) => {
                                        const next = [...data.cards];
                                        next[idx] = {
                                            ...next[idx],
                                            title: e.target.value,
                                        };
                                        setData('cards', next);
                                    }}
                                    maxLength={80}
                                    required
                                />
                            </div>
                            <div className="grid gap-1.5 md:col-span-4">
                                <Label>Deskripsi Kartu</Label>
                                <textarea
                                    rows={2}
                                    maxLength={300}
                                    value={card.description}
                                    onChange={(e) => {
                                        const next = [...data.cards];
                                        next[idx] = {
                                            ...next[idx],
                                            description: e.target.value,
                                        };
                                        setData('cards', next);
                                    }}
                                    className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-2.5 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                                    required
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Banner CTA */}
            <div className="space-y-4 rounded-xl border border-rose-200/70 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-rose-950/10">
                <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">
                        Banner CTA Gradien Bawah
                    </Label>
                    <label className="flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={Boolean(data.cta_banner.enabled)}
                            onChange={(e) =>
                                setData('cta_banner', {
                                    ...data.cta_banner,
                                    enabled: e.target.checked,
                                })
                            }
                            className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                        />
                        <span className="text-xs font-medium">Tampilkan</span>
                    </label>
                </div>

                {data.cta_banner.enabled && (
                    <div className="grid gap-3 md:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label>Ikon Banner</Label>
                            <select
                                value={data.cta_banner.icon}
                                onChange={(e) =>
                                    setData('cta_banner', {
                                        ...data.cta_banner,
                                        icon: e.target.value,
                                    })
                                }
                                className="border-border bg-card text-card-foreground rounded-md border px-2.5 py-2 text-sm"
                            >
                                {iconOptions.map((icon) => (
                                    <option key={icon} value={icon}>
                                        {ICON_LABELS[icon] || icon}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Judul Banner</Label>
                            <Input
                                value={data.cta_banner.title}
                                onChange={(e) =>
                                    setData('cta_banner', {
                                        ...data.cta_banner,
                                        title: e.target.value,
                                    })
                                }
                                maxLength={100}
                                required
                            />
                        </div>
                        <div className="grid gap-1.5 md:col-span-2">
                            <Label>Deskripsi Banner</Label>
                            <Input
                                value={data.cta_banner.description}
                                onChange={(e) =>
                                    setData('cta_banner', {
                                        ...data.cta_banner,
                                        description: e.target.value,
                                    })
                                }
                                maxLength={250}
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Label Tombol</Label>
                            <Input
                                value={data.cta_banner.button_label}
                                onChange={(e) =>
                                    setData('cta_banner', {
                                        ...data.cta_banner,
                                        button_label: e.target.value,
                                    })
                                }
                                maxLength={50}
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Tautan Tombol</Label>
                            <Input
                                value={data.cta_banner.button_href}
                                onChange={(e) =>
                                    setData('cta_banner', {
                                        ...data.cta_banner,
                                        button_href: e.target.value,
                                    })
                                }
                                required
                            />
                            {flatErrors['cta_banner.button_href'] && (
                                <p className="text-xs text-red-600 dark:text-red-400">
                                    {flatErrors['cta_banner.button_href']}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <SectionFormActions
                section="bento"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
        </form>
    );
}
