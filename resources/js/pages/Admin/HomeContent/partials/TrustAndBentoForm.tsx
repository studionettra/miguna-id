import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { AlertTriangle, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AppSelect } from '@/components/ui/app-select';
import InputError from '@/components/input-error';
import { ICON_LABELS } from '@/lib/icon-registry';
import type {
    HomeBentoContent,
    HomeTrustBarContent,
} from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

const COLOR_THEME_LABELS: Record<string, string> = {
    rose: 'Merah',
    emerald: 'Hijau',
    purple: 'Ungu',
    amber: 'Kuning',
    zinc: 'Abu-abu Netral',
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
            <div className="min-w-0 space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-foreground text-base font-semibold">
                                    Daftar Poin Keunggulan Toko
                                </h2>
                                <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                    {data.items.length}/6
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Menampilkan 1 hingga 6 poin jaminan layanan
                                secara sejajar di bagian bawah setelah ulasan
                                pembeli.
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

                                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                    <div className="grid min-w-0 grid-cols-1 gap-2">
                                        <Label htmlFor={`trust_icon_${idx}`}>
                                            Ikon
                                        </Label>
                                        <AppSelect
                                            id={`trust_icon_${idx}`}
                                            value={item.icon}
                                            onChange={(val) => {
                                                const next = [...data.items];
                                                next[idx] = {
                                                    ...next[idx],
                                                    icon: val,
                                                };
                                                setData('items', next);
                                            }}
                                            searchable
                                            searchPlaceholder="Cari ikon..."
                                            options={iconOptions.map(
                                                (icon) => ({
                                                    value: icon,
                                                    label:
                                                        ICON_LABELS[icon] ||
                                                        icon,
                                                }),
                                            )}
                                        />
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
                                        <AppSelect
                                            id={`trust_color_${idx}`}
                                            value={item.color_theme}
                                            onChange={(val) => {
                                                const next = [...data.items];
                                                next[idx] = {
                                                    ...next[idx],
                                                    color_theme: val as any,
                                                };
                                                setData('items', next);
                                            }}
                                            options={colorThemes.map(
                                                (theme) => ({
                                                    value: theme,
                                                    label:
                                                        COLOR_THEME_LABELS[
                                                            theme
                                                        ] || theme,
                                                }),
                                            )}
                                        />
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
            <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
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
                                Aktifkan Keunggulan Toko
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Tampilkan bar poin jaminan layanan setelah
                                bagian ulasan pembeli.
                            </span>
                        </span>
                    </label>
                </SectionFormActions>
            </aside>
        </form>
    );
}

const BENTO_LAYOUT_LABELS: Record<string, { title: string; desc: string }> = {
    steps: {
        title: 'Panduan Langkah Membeli (01, 02, 03)',
        desc: 'Menampilkan nomor langkah berurutan, garis penghubung alur di desktop, dan tampilan vertikal ringkas di ponsel.',
    },
    bento: {
        title: 'Kartu Fitur (Lebar Kolom 1–3)',
        desc: 'Menampilkan kartu fitur sesuai pengaturan lebar kolom per kartu.',
    },
};

export function BentoSectionForm({
    value,
    defaultValue,
    iconOptions,
    layoutModes = ['steps', 'bento'],
    bentoBundleCtaWarning,
}: {
    value: HomeBentoContent;
    defaultValue: HomeBentoContent;
    iconOptions: string[];
    layoutModes?: string[];
    bentoBundleCtaWarning?: string | null;
}) {
    const normalizedInitial: HomeBentoContent = {
        ...defaultValue,
        ...value,
        eyebrow: value.eyebrow ?? '',
        layout_mode: value.layout_mode || defaultValue.layout_mode || 'steps',
        show_payment_methods:
            value.show_payment_methods ??
            defaultValue.show_payment_methods ??
            true,
        payment_methods_label:
            value.payment_methods_label ??
            defaultValue.payment_methods_label ??
            '',
        member_benefit_note:
            value.member_benefit_note ?? defaultValue.member_benefit_note ?? '',
    };

    const { data, setData, put, processing, errors } =
        useForm<HomeBentoContent>(normalizedInitial);

    useEffect(() => {
        setData({
            ...defaultValue,
            ...value,
            eyebrow: value.eyebrow ?? '',
            layout_mode:
                value.layout_mode || defaultValue.layout_mode || 'steps',
            show_payment_methods:
                value.show_payment_methods ??
                defaultValue.show_payment_methods ??
                true,
            payment_methods_label:
                value.payment_methods_label ??
                defaultValue.payment_methods_label ??
                '',
            member_benefit_note:
                value.member_benefit_note ??
                defaultValue.member_benefit_note ??
                '',
        });
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;
    const isStepsMode = (data.layout_mode || 'steps') === 'steps';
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
            <div className="min-w-0 space-y-6 lg:col-span-8">
                {/* Card 1: Judul & Pengantar Bagian */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Judul, Mode Tampilan &amp; Pengantar
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Optimalkan bagian ini sebagai Panduan Cara Membeli
                            bernomor (01, 02, 03) atau Kartu Fitur.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="bento_layout_mode">
                                Mode Tampilan Bagian
                            </Label>
                            <AppSelect
                                id="bento_layout_mode"
                                value={data.layout_mode || 'steps'}
                                onChange={(val) =>
                                    setData('layout_mode', val as any)
                                }
                                options={layoutModes.map((mode) => ({
                                    value: mode,
                                    label:
                                        BENTO_LAYOUT_LABELS[mode]?.title ||
                                        mode,
                                }))}
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                {
                                    BENTO_LAYOUT_LABELS[
                                        data.layout_mode || 'steps'
                                    ]?.desc
                                }
                            </p>
                            <InputError message={flatErrors.layout_mode} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="bento_eyebrow">
                                Label Kecil di Atas Judul
                            </Label>
                            <Input
                                id="bento_eyebrow"
                                value={data.eyebrow ?? ''}
                                onChange={(e) =>
                                    setData('eyebrow', e.target.value)
                                }
                                maxLength={50}
                                placeholder="Contoh: Cara Membeli"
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
                                    {isStepsMode
                                        ? 'Daftar Langkah Pembelian'
                                        : 'Kartu Fitur Grid'}
                                </h2>
                                <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                    {data.cards.length}/4
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                {isStepsMode
                                    ? 'Susun 1 hingga 4 langkah alur transaksi (disarankan 3 langkah agar pas di 3 kolom desktop).'
                                    : 'Susun hingga 4 kartu keunggulan dalam tata letak grid 3 kolom.'}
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
                                        {isStepsMode
                                            ? `Langkah 0${idx + 1}`
                                            : `Kartu #${idx + 1}`}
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

                                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                    <div className="grid min-w-0 grid-cols-1 gap-2">
                                        <Label htmlFor={`bento_icon_${idx}`}>
                                            Ikon
                                        </Label>
                                        <AppSelect
                                            id={`bento_icon_${idx}`}
                                            value={card.icon}
                                            onChange={(val) => {
                                                const next = [...data.cards];
                                                next[idx] = {
                                                    ...next[idx],
                                                    icon: val,
                                                };
                                                setData('cards', next);
                                            }}
                                            searchable
                                            searchPlaceholder="Cari ikon..."
                                            options={iconOptions.map(
                                                (icon) => ({
                                                    value: icon,
                                                    label:
                                                        ICON_LABELS[icon] ||
                                                        icon,
                                                }),
                                            )}
                                        />
                                        <InputError
                                            message={
                                                flatErrors[`cards.${idx}.icon`]
                                            }
                                        />
                                    </div>

                                    {!isStepsMode && (
                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor={`bento_span_${idx}`}
                                            >
                                                Lebar Kolom (Grid 3)
                                            </Label>
                                            <AppSelect
                                                id={`bento_span_${idx}`}
                                                value={String(card.col_span)}
                                                onChange={(val) => {
                                                    const next = [
                                                        ...data.cards,
                                                    ];
                                                    next[idx] = {
                                                        ...next[idx],
                                                        col_span: Number(
                                                            val,
                                                        ) as 1 | 2 | 3,
                                                    };
                                                    setData('cards', next);
                                                }}
                                                options={[
                                                    {
                                                        value: '1',
                                                        label: '1 Kolom',
                                                    },
                                                    {
                                                        value: '2',
                                                        label: '2 Kolom',
                                                    },
                                                    {
                                                        value: '3',
                                                        label: '3 Kolom (Penuh)',
                                                    },
                                                ]}
                                            />
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        `cards.${idx}.col_span`
                                                    ]
                                                }
                                            />
                                        </div>
                                    )}

                                    <div
                                        className={`grid gap-2 ${isStepsMode ? 'md:col-span-3' : 'md:col-span-2'}`}
                                    >
                                        <Label htmlFor={`bento_title_${idx}`}>
                                            {isStepsMode
                                                ? 'Judul Langkah'
                                                : 'Judul Kartu'}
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

                    {/* Strip Metode Pembayaran DOKU */}
                    <div className="border-border/70 mt-6 space-y-4 border-t pt-5">
                        <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                            <input
                                type="checkbox"
                                checked={Boolean(data.show_payment_methods)}
                                onChange={(e) =>
                                    setData(
                                        'show_payment_methods',
                                        e.target.checked,
                                    )
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span className="text-xs">
                                <span className="text-foreground block font-medium">
                                    Tampilkan Strip Metode Pembayaran DOKU
                                </span>
                                <span className="text-muted-foreground mt-0.5 block">
                                    Menampilkan daftar kanal pembayaran otomatis
                                    di bawah kartu langkah pembelian.
                                </span>
                            </span>
                        </label>

                        {data.show_payment_methods && (
                            <div className="grid gap-2">
                                <Label htmlFor="bento_payment_methods">
                                    Daftar Metode Pembayaran (pisahkan dengan
                                    koma)
                                </Label>
                                <Input
                                    id="bento_payment_methods"
                                    value={data.payment_methods_label ?? ''}
                                    onChange={(e) =>
                                        setData(
                                            'payment_methods_label',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={160}
                                    placeholder="QRIS, Virtual Account Bank, e-Wallet, Alfamart & Indomaret"
                                />
                                <InputError
                                    message={flatErrors.payment_methods_label}
                                />
                            </div>
                        )}

                        <div className="grid gap-2 pt-1">
                            <Label htmlFor="bento_member_benefit_note">
                                Catatan Manfaat Akun Member
                            </Label>
                            <Textarea
                                id="bento_member_benefit_note"
                                rows={2}
                                maxLength={320}
                                value={data.member_benefit_note ?? ''}
                                onChange={(e) =>
                                    setData(
                                        'member_benefit_note',
                                        e.target.value,
                                    )
                                }
                                placeholder="Kosongkan untuk menyembunyikan catatan manfaat Member."
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Ditampilkan ringkas di bawah strip pembayaran
                                DOKU untuk menjelaskan kemudahan akses ulang dan
                                invoice di Dashboard Member.
                            </p>
                            <InputError
                                message={flatErrors.member_benefit_note}
                            />
                        </div>
                    </div>
                </section>

                {/* Card 3: Banner Promosi Bawah */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                Banner Promosi Bawah
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Banner promosi di bagian bawah halaman beranda.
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
                                Banner promosi bawah sedang dinonaktifkan.
                                Aktifkan melalui panel Publikasi &amp; Aksi di
                                sebelah kanan.
                            </span>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                            {bentoBundleCtaWarning && (
                                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800 md:col-span-2 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                    <span>{bentoBundleCtaWarning}</span>
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="bento_cta_icon">
                                    Ikon Banner
                                </Label>
                                <AppSelect
                                    id="bento_cta_icon"
                                    value={data.cta_banner.icon}
                                    onChange={(val) =>
                                        setData('cta_banner', {
                                            ...data.cta_banner,
                                            icon: val,
                                        })
                                    }
                                    searchable
                                    searchPlaceholder="Cari ikon..."
                                    options={iconOptions.map((icon) => ({
                                        value: icon,
                                        label: ICON_LABELS[icon] || icon,
                                    }))}
                                />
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
                                    Link Tombol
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
            <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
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
                                Aktifkan Bagian Cara Membeli
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Tampilkan bagian cara membeli di beranda.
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
                                Tampilkan Banner Promosi Bawah
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Menampilkan banner promosi di bawah kartu.
                            </span>
                        </span>
                    </label>

                    <div className="border-border/70 bg-muted/20 space-y-2 rounded-xl border px-3.5 py-2.5 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Mode Aktif
                            </span>
                            <span className="text-foreground font-semibold">
                                {isStepsMode
                                    ? 'Panduan Langkah'
                                    : 'Kartu Fitur'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                {isStepsMode
                                    ? 'Jumlah Langkah'
                                    : 'Total Lebar Kolom'}
                            </span>
                            <span className="text-foreground font-semibold">
                                {isStepsMode
                                    ? `${data.cards.length} langkah`
                                    : `${totalColSpan} kolom (${data.cards.length} kartu)`}
                            </span>
                        </div>
                    </div>
                </SectionFormActions>
            </aside>
        </form>
    );
}
