import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { EyeOff, Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import InputError from '@/components/input-error';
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
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-foreground text-base font-semibold">
                                    Daftar Poin Trust Bar
                                </h2>
                                <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                    {data.items.length}/6
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Menampilkan 1 hingga 6 poin jaminan layanan
                                secara sejajar di bawah bagian hero.
                            </p>
                        </div>

                        {data.items.length < 6 && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="shrink-0 whitespace-nowrap"
                                onClick={() =>
                                    setData('items', [
                                        ...data.items,
                                        {
                                            icon: 'check-circle',
                                            color_theme: 'emerald',
                                            title: 'Keunggulan Baru',
                                            description:
                                                'Deskripsi singkat keunggulan.',
                                        },
                                    ])
                                }
                            >
                                <Plus className="size-4" />
                                Tambah Poin
                            </Button>
                        )}
                    </div>

                    <div className="space-y-4">
                        {data.items.map((item, idx) => (
                            <div
                                key={idx}
                                className="border-border bg-muted/25 space-y-4 rounded-xl border p-5"
                            >
                                <div className="border-border/70 flex items-center justify-between gap-3 border-b pb-3">
                                    <span className="text-foreground text-xs font-semibold tracking-wide uppercase">
                                        Poin #{idx + 1}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={data.items.length <= 1}
                                        onClick={() =>
                                            setData(
                                                'items',
                                                data.items.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2 text-xs"
                                    >
                                        <Trash2 className="size-3.5" />
                                        Hapus
                                    </Button>
                                </div>

                                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor={`trust_icon_${idx}`}>
                                            Ikon
                                        </Label>
                                        <NativeSelect
                                            id={`trust_icon_${idx}`}
                                            value={item.icon}
                                            onChange={(e) => {
                                                const next = [...data.items];
                                                next[idx] = {
                                                    ...next[idx],
                                                    icon: e.target.value,
                                                };
                                                setData('items', next);
                                            }}
                                        >
                                            {iconOptions.map((icon) => (
                                                <option key={icon} value={icon}>
                                                    {ICON_LABELS[icon] || icon}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <InputError
                                            message={
                                                flatErrors[`items.${idx}.icon`]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor={`trust_color_${idx}`}>
                                            Warna Aksen
                                        </Label>
                                        <NativeSelect
                                            id={`trust_color_${idx}`}
                                            value={item.color_theme}
                                            onChange={(e) => {
                                                const next = [...data.items];
                                                next[idx] = {
                                                    ...next[idx],
                                                    color_theme: e.target
                                                        .value as any,
                                                };
                                                setData('items', next);
                                            }}
                                        >
                                            {colorThemes.map((theme) => (
                                                <option
                                                    key={theme}
                                                    value={theme}
                                                >
                                                    {COLOR_THEME_LABELS[
                                                        theme
                                                    ] || theme}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <InputError
                                            message={
                                                flatErrors[
                                                    `items.${idx}.color_theme`
                                                ]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2 md:col-span-2">
                                        <Label htmlFor={`trust_title_${idx}`}>
                                            Judul Singkat
                                        </Label>
                                        <Input
                                            id={`trust_title_${idx}`}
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
                                        <InputError
                                            message={
                                                flatErrors[`items.${idx}.title`]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2 md:col-span-4">
                                        <Label htmlFor={`trust_desc_${idx}`}>
                                            Deskripsi Singkat
                                        </Label>
                                        <Input
                                            id={`trust_desc_${idx}`}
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
                                        <InputError
                                            message={
                                                flatErrors[
                                                    `items.${idx}.description`
                                                ]
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <InputError message={flatErrors.items} className="mt-3" />
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="trust_bar"
                    processing={processing}
                    onResetSuccess={() => setData(defaultValue)}
                >
                    <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                        <input
                            type="checkbox"
                            checked={Boolean(data.enabled)}
                            onChange={(e) =>
                                setData('enabled', e.target.checked)
                            }
                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                        />
                        <span className="text-sm">
                            <span className="text-foreground block font-medium">
                                Aktifkan Trust Bar
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Tampilkan bar poin jaminan layanan di bawah
                                bagian hero.
                            </span>
                        </span>
                    </label>
                </SectionFormActions>
            </aside>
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
    const totalColSpan = data.cards.reduce(
        (sum, card) => sum + Number(card.col_span || 1),
        0,
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/bento', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                {/* Card 1: Judul & Pengantar Bagian */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Judul &amp; Pengantar Bagian
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur teks pembuka bagian grid keunggulan produk di
                            halaman beranda.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="bento_eyebrow">Eyebrow</Label>
                            <Input
                                id="bento_eyebrow"
                                value={data.eyebrow}
                                onChange={(e) =>
                                    setData('eyebrow', e.target.value)
                                }
                                maxLength={50}
                                required
                            />
                            <InputError message={flatErrors.eyebrow} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="bento_title">Judul Bagian</Label>
                            <Input
                                id="bento_title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                maxLength={120}
                                required
                            />
                            <InputError message={flatErrors.title} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="bento_subtitle">
                                Subjudul / Deskripsi Bagian
                            </Label>
                            <Textarea
                                id="bento_subtitle"
                                rows={2}
                                maxLength={300}
                                value={data.subtitle}
                                onChange={(e) =>
                                    setData('subtitle', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.subtitle} />
                        </div>
                    </div>
                </section>

                {/* Card 2: Kartu Fitur Grid */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-foreground text-base font-semibold">
                                    Kartu Fitur Grid
                                </h2>
                                <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                    {data.cards.length}/4
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Susun hingga 4 kartu keunggulan dalam tata letak
                                grid 3 kolom.
                            </p>
                        </div>

                        {data.cards.length < 4 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="shrink-0 whitespace-nowrap"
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
                                <Plus className="size-4" />
                                Tambah Kartu
                            </Button>
                        )}
                    </div>

                    <div className="space-y-4">
                        {data.cards.map((card, idx) => (
                            <div
                                key={idx}
                                className="border-border bg-muted/25 space-y-4 rounded-xl border p-5"
                            >
                                <div className="border-border/70 flex items-center justify-between gap-3 border-b pb-3">
                                    <span className="text-foreground text-xs font-semibold tracking-wide uppercase">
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
                                                data.cards.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2 text-xs"
                                    >
                                        <Trash2 className="size-3.5" />
                                        Hapus
                                    </Button>
                                </div>

                                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor={`bento_icon_${idx}`}>
                                            Ikon
                                        </Label>
                                        <NativeSelect
                                            id={`bento_icon_${idx}`}
                                            value={card.icon}
                                            onChange={(e) => {
                                                const next = [...data.cards];
                                                next[idx] = {
                                                    ...next[idx],
                                                    icon: e.target.value,
                                                };
                                                setData('cards', next);
                                            }}
                                        >
                                            {iconOptions.map((icon) => (
                                                <option key={icon} value={icon}>
                                                    {ICON_LABELS[icon] || icon}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <InputError
                                            message={
                                                flatErrors[`cards.${idx}.icon`]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor={`bento_span_${idx}`}>
                                            Lebar Kolom (Grid 3)
                                        </Label>
                                        <NativeSelect
                                            id={`bento_span_${idx}`}
                                            value={card.col_span}
                                            onChange={(e) => {
                                                const next = [...data.cards];
                                                next[idx] = {
                                                    ...next[idx],
                                                    col_span: Number(
                                                        e.target.value,
                                                    ) as 1 | 2 | 3,
                                                };
                                                setData('cards', next);
                                            }}
                                        >
                                            <option value={1}>1 Kolom</option>
                                            <option value={2}>2 Kolom</option>
                                            <option value={3}>
                                                3 Kolom (Penuh)
                                            </option>
                                        </NativeSelect>
                                        <InputError
                                            message={
                                                flatErrors[
                                                    `cards.${idx}.col_span`
                                                ]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2 md:col-span-2">
                                        <Label htmlFor={`bento_title_${idx}`}>
                                            Judul Kartu
                                        </Label>
                                        <Input
                                            id={`bento_title_${idx}`}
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
                                        <InputError
                                            message={
                                                flatErrors[`cards.${idx}.title`]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2 md:col-span-4">
                                        <Label htmlFor={`bento_desc_${idx}`}>
                                            Deskripsi Kartu
                                        </Label>
                                        <Textarea
                                            id={`bento_desc_${idx}`}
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
                                            required
                                        />
                                        <InputError
                                            message={
                                                flatErrors[
                                                    `cards.${idx}.description`
                                                ]
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <InputError message={flatErrors.cards} className="mt-3" />
                </section>

                {/* Card 3: Banner CTA Bawah */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                Banner CTA Bawah
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Banner ajakan tindakan di bawah grid kartu
                                kelebihan.
                            </p>
                        </div>
                        <span
                            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium ${
                                data.cta_banner.enabled
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-muted text-muted-foreground'
                            }`}
                        >
                            {data.cta_banner.enabled ? 'Aktif' : 'Nonaktif'}
                        </span>
                    </div>

                    {!data.cta_banner.enabled ? (
                        <div className="border-border/80 bg-muted/20 flex items-center gap-3 rounded-xl border border-dashed px-4 py-4 text-xs">
                            <EyeOff className="text-muted-foreground size-4 shrink-0" />
                            <span className="text-muted-foreground">
                                Banner CTA bawah sedang dinonaktifkan. Aktifkan
                                melalui panel Publikasi &amp; Aksi di sebelah
                                kanan.
                            </span>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="bento_cta_icon">
                                    Ikon Banner
                                </Label>
                                <NativeSelect
                                    id="bento_cta_icon"
                                    value={data.cta_banner.icon}
                                    onChange={(e) =>
                                        setData('cta_banner', {
                                            ...data.cta_banner,
                                            icon: e.target.value,
                                        })
                                    }
                                >
                                    {iconOptions.map((icon) => (
                                        <option key={icon} value={icon}>
                                            {ICON_LABELS[icon] || icon}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError
                                    message={flatErrors['cta_banner.icon']}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="bento_cta_title">
                                    Judul Banner
                                </Label>
                                <Input
                                    id="bento_cta_title"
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
                                <InputError
                                    message={flatErrors['cta_banner.title']}
                                />
                            </div>

                            <div className="grid gap-2 md:col-span-2">
                                <Label htmlFor="bento_cta_description">
                                    Deskripsi Banner
                                </Label>
                                <Input
                                    id="bento_cta_description"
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
                                <InputError
                                    message={
                                        flatErrors['cta_banner.description']
                                    }
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="bento_cta_button_label">
                                    Label Tombol
                                </Label>
                                <Input
                                    id="bento_cta_button_label"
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
                                <InputError
                                    message={
                                        flatErrors['cta_banner.button_label']
                                    }
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="bento_cta_button_href">
                                    Tautan Tombol
                                </Label>
                                <Input
                                    id="bento_cta_button_href"
                                    value={data.cta_banner.button_href}
                                    onChange={(e) =>
                                        setData('cta_banner', {
                                            ...data.cta_banner,
                                            button_href: e.target.value,
                                        })
                                    }
                                    required
                                />
                                <InputError
                                    message={
                                        flatErrors['cta_banner.button_href']
                                    }
                                />
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="bento"
                    processing={processing}
                    onResetSuccess={() => setData(defaultValue)}
                >
                    <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                        <input
                            type="checkbox"
                            checked={Boolean(data.enabled)}
                            onChange={(e) =>
                                setData('enabled', e.target.checked)
                            }
                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                        />
                        <span className="text-sm">
                            <span className="text-foreground block font-medium">
                                Aktifkan Bagian Bento
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Tampilkan bagian kelebihan produk di beranda.
                            </span>
                        </span>
                    </label>

                    <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                        <input
                            type="checkbox"
                            checked={Boolean(data.cta_banner.enabled)}
                            onChange={(e) =>
                                setData('cta_banner', {
                                    ...data.cta_banner,
                                    enabled: e.target.checked,
                                })
                            }
                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                        />
                        <span className="text-sm">
                            <span className="text-foreground block font-medium">
                                Tampilkan Banner CTA Bawah
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Menampilkan banner ajakan tindakan di bawah
                                kartu.
                            </span>
                        </span>
                    </label>

                    <div className="border-border/70 bg-muted/20 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs">
                        <span className="text-muted-foreground">
                            Total Lebar Kolom
                        </span>
                        <span className="text-foreground font-semibold">
                            {totalColSpan} kolom ({data.cards.length} kartu)
                        </span>
                    </div>
                </SectionFormActions>
            </aside>
        </form>
    );
}
