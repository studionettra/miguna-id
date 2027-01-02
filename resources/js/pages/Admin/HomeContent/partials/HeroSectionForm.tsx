import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    EyeOff,
    Image as ImageIcon,
    LayoutTemplate,
    ListChecks,
    Plus,
    Trash2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AppSelect } from '@/components/ui/app-select';
import InputError from '@/components/input-error';
import { ICON_LABELS } from '@/lib/icon-registry';
import type {
    HeroFeaturedProductOption,
    HeroMockupFeaturedProductsConfig,
    HeroMockupImageConfig,
    HeroMockupMode,
    HeroProductOption,
    HomeHeroContent,
} from '@/types/home-content';
import { HeroMockupImageFields } from './HeroMockupImageFields';
import { HeroMockupFeaturedProductsFields } from './HeroMockupFeaturedProductsFields';
import { HeroTypingFields } from './HeroTypingFields';
import { SectionFormActions } from './SectionFormActions';

type HeroFormValues = HomeHeroContent & {
    _method: 'PUT';
    mockup_image_file: File | null;
    remove_mockup_image: boolean;
};

type Props = {
    value: HomeHeroContent;
    defaultValue: HomeHeroContent;
    iconOptions: string[];
    productOptions: HeroProductOption[];
    featuredProductOptions: HeroFeaturedProductOption[];
    heroSearchVisibilityModes?: string[];
    heroChipSources?: string[];
    activeTagCount?: number;
    selectedProductWarning?: string | null;
    featuredProductsWarning?: string | null;
    heroBundleCtaWarning?: string | null;
};

const SEARCH_VISIBILITY_LABELS: Record<
    string,
    { title: string; desc: string }
> = {
    mobile_only: {
        title: 'Hanya Ponsel & Tablet (Disarankan)',
        desc: 'Sembunyikan di desktop karena menu atas sudah menyediakan kotak pencarian langsung.',
    },
    always: {
        title: 'Tampil di Semua Layar',
        desc: 'Tampilkan kotak pencarian banner utama baik di ponsel maupun desktop.',
    },
    hidden: {
        title: 'Sembunyikan Kotak Pencarian Banner Utama',
        desc: 'Pengunjung mencari produk lewat ikon atau kotak cari di menu atas.',
    },
};

const CHIP_SOURCE_LABELS: Record<string, { title: string; desc: string }> = {
    categories: {
        title: 'Kategori Produk Aktif',
        desc: 'Menampilkan kategori produk yang sedang aktif.',
    },
    tags: {
        title: 'Tag Kebutuhan Populer',
        desc: 'Menampilkan tag produk terbanyak (otomatis memakai kategori jika belum ada tag).',
    },
};

function toFormValues(hero: HomeHeroContent): HeroFormValues {
    return {
        ...hero,
        search_bar_visibility: hero.search_bar_visibility || 'mobile_only',
        chip_source: hero.chip_source || 'categories',
        _method: 'PUT',
        mockup_image_file: null,
        remove_mockup_image: false,
    };
}

export function HeroSectionForm({
    value,
    defaultValue,
    iconOptions,
    productOptions,
    featuredProductOptions,
    heroSearchVisibilityModes = ['mobile_only', 'always', 'hidden'],
    heroChipSources = ['categories', 'tags'],
    activeTagCount = 0,
    selectedProductWarning,
    featuredProductsWarning,
    heroBundleCtaWarning,
}: Props) {
    const { data, setData, post, processing, errors } = useForm<HeroFormValues>(
        toFormValues(value),
    );

    useEffect(() => {
        setData(toFormValues(value));
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/home-content/hero', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const updateImageConfig = (patch: Partial<HeroMockupImageConfig>) => {
        setData('mockup', {
            ...data.mockup,
            image: {
                ...data.mockup.image,
                ...patch,
            },
        });
    };

    const updateFeaturedProductsConfig = (
        patch: Partial<HeroMockupFeaturedProductsConfig>,
    ) => {
        setData('mockup', {
            ...data.mockup,
            featured_products: {
                ...data.mockup.featured_products,
                ...patch,
            },
        });
    };

    const switchMockupMode = (nextMode: HeroMockupMode) => {
        const nextFeaturedItems =
            nextMode === 'featured_products' &&
            (data.mockup.featured_products?.items?.length ?? 0) === 0
                ? [{ product_id: null, tab_title: '', tab_subtitle: '' }]
                : (data.mockup.featured_products?.items ?? []);

        const firstPhrase =
            data.typing_phrases_by_mode?.[nextMode]?.[0]?.trim() ||
            data.title_highlight;

        setData((prev) => ({
            ...prev,
            title_highlight: firstPhrase,
            mockup: {
                ...prev.mockup,
                mode: nextMode,
                featured_products: {
                    ...prev.mockup.featured_products,
                    items: nextFeaturedItems,
                },
            },
        }));
    };

    const updateTypingPhrases = (mode: HeroMockupMode, phrases: string[]) => {
        setData((prev) => {
            const nextByMode = {
                ...prev.typing_phrases_by_mode,
                [mode]: phrases,
            };
            const activeFirstPhrase =
                nextByMode[prev.mockup.mode]?.[0]?.trim() ||
                prev.title_highlight;

            return {
                ...prev,
                title_highlight: activeFirstPhrase,
                typing_phrases_by_mode: nextByMode,
            };
        });
    };

    const updateStatCard = (
        index: number,
        field: 'label' | 'value' | 'tone',
        nextVal: string,
    ) => {
        const next = [...data.mockup.stat_cards];
        next[index] = { ...next[index], [field]: nextVal };
        setData('mockup', { ...data.mockup, stat_cards: next });
    };

    const updateTerminalLine = (index: number, nextVal: string) => {
        const next = [...data.mockup.terminal_lines];
        next[index] = nextVal;
        setData('mockup', { ...data.mockup, terminal_lines: next });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="min-w-0 space-y-6 lg:col-span-8">
                {/* Card 1: Konten Utama Hero */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Konten Banner Utama
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Gunakan bahasa yang jelas dan faktual sesuai katalog
                            produk Anda di kolom kiri banner utama.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="hero_badge_text">
                                Label Kecil di Atas Judul
                            </Label>
                            <Input
                                id="hero_badge_text"
                                value={data.badge_text}
                                onChange={(e) =>
                                    setData('badge_text', e.target.value)
                                }
                                maxLength={80}
                                required
                            />
                            <InputError message={flatErrors.badge_text} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="hero_search_placeholder">
                                Teks Petunjuk Kotak Pencarian
                            </Label>
                            <Input
                                id="hero_search_placeholder"
                                value={data.search_placeholder}
                                onChange={(e) =>
                                    setData(
                                        'search_placeholder',
                                        e.target.value,
                                    )
                                }
                                maxLength={80}
                                required
                            />
                            <InputError
                                message={flatErrors.search_placeholder}
                            />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="hero_title_prefix">
                                Judul Utama (Baris Pertama)
                            </Label>
                            <Input
                                id="hero_title_prefix"
                                value={data.title_prefix}
                                onChange={(e) =>
                                    setData('title_prefix', e.target.value)
                                }
                                maxLength={120}
                                required
                            />
                            <InputError message={flatErrors.title_prefix} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="hero_subtitle">
                                Subjudul / Deskripsi
                            </Label>
                            <Textarea
                                id="hero_subtitle"
                                rows={3}
                                maxLength={400}
                                value={data.subtitle}
                                onChange={(e) =>
                                    setData('subtitle', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.subtitle} />
                        </div>
                    </div>

                    {/* Teks Sorotan & Animasi Typing per Mode Mockup */}
                    <HeroTypingFields
                        activeMockupMode={data.mockup.mode}
                        titlePrefix={data.title_prefix}
                        typingEnabled={data.typing_enabled}
                        phrasesByMode={data.typing_phrases_by_mode}
                        errors={flatErrors}
                        onChangeTypingEnabled={(enabled) =>
                            setData('typing_enabled', enabled)
                        }
                        onChangePhrases={updateTypingPhrases}
                    />

                    {/* Tombol Utama & Kedua */}
                    <div className="border-border/70 mt-6 grid grid-cols-1 items-start gap-5 border-t pt-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="hero_primary_cta_label">
                                Tombol Utama — Label
                            </Label>
                            <Input
                                id="hero_primary_cta_label"
                                value={data.primary_cta.label}
                                onChange={(e) =>
                                    setData('primary_cta', {
                                        ...data.primary_cta,
                                        label: e.target.value,
                                    })
                                }
                                maxLength={50}
                                required
                            />
                            <InputError
                                message={flatErrors['primary_cta.label']}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="hero_primary_cta_href">
                                Tombol Utama — Link
                            </Label>
                            <Input
                                id="hero_primary_cta_href"
                                value={data.primary_cta.href}
                                onChange={(e) =>
                                    setData('primary_cta', {
                                        ...data.primary_cta,
                                        href: e.target.value,
                                    })
                                }
                                placeholder="/products"
                                required
                            />
                            <InputError
                                message={flatErrors['primary_cta.href']}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="hero_secondary_cta_label">
                                Tombol Kedua — Label
                            </Label>
                            <Input
                                id="hero_secondary_cta_label"
                                value={data.secondary_cta.label}
                                onChange={(e) =>
                                    setData('secondary_cta', {
                                        ...data.secondary_cta,
                                        label: e.target.value,
                                    })
                                }
                                maxLength={50}
                                required
                            />
                            <InputError
                                message={flatErrors['secondary_cta.label']}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="hero_secondary_cta_href">
                                Tombol Kedua — Link
                            </Label>
                            <Input
                                id="hero_secondary_cta_href"
                                value={data.secondary_cta.href}
                                onChange={(e) =>
                                    setData('secondary_cta', {
                                        ...data.secondary_cta,
                                        href: e.target.value,
                                    })
                                }
                                placeholder="/articles"
                                required
                            />
                            <InputError
                                message={flatErrors['secondary_cta.href']}
                            />
                        </div>

                        {heroBundleCtaWarning && (
                            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800 md:col-span-2 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                <span>{heroBundleCtaWarning}</span>
                            </div>
                        )}
                    </div>
                </section>

                {/* Card 2: Kartu Mockup */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                Kartu Mockup
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pilih satu dari tiga tampilan kolom kanan hero:
                                Mockup Interaktif, Mockup Gambar, atau 3 Produk
                                Pilihan. Disarankan memakai Mockup Gambar atau 3
                                Produk Pilihan agar pengunjung langsung melihat
                                contoh produk nyata.
                            </p>
                        </div>
                        <span
                            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium ${
                                data.mockup.enabled
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-muted text-muted-foreground'
                            }`}
                        >
                            {data.mockup.enabled ? 'Aktif' : 'Disembunyikan'}
                        </span>
                    </div>

                    {!data.mockup.enabled ? (
                        <div className="border-border/80 bg-muted/20 flex items-center gap-3 rounded-xl border border-dashed px-4 py-4 text-xs">
                            <EyeOff className="text-muted-foreground size-4 shrink-0" />
                            <span className="text-muted-foreground">
                                Kartu mockup sedang disembunyikan. Aktifkan opsi{' '}
                                <strong className="text-foreground font-medium">
                                    Tampilkan Kartu Mockup
                                </strong>{' '}
                                pada panel Opsi Tampilan Hero di sebelah kanan
                                untuk mengatur isinya.
                            </span>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Switcher Mode Mockup (3 Kolom Rapi) */}
                            <div className="space-y-2.5">
                                <Label className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                                    Jenis Kartu Mockup
                                </Label>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            switchMockupMode('interactive')
                                        }
                                        className={`relative flex h-full min-w-0 cursor-pointer flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] xl:p-4 ${
                                            data.mockup.mode === 'interactive'
                                                ? 'border-primary bg-primary/5 ring-primary/20 ring-1'
                                                : 'border-border bg-muted/20 hover:bg-muted/45'
                                        }`}
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#313A2E] text-white dark:bg-[#f4f7f3] dark:text-[#081007]">
                                                <LayoutTemplate className="size-4" />
                                            </div>
                                            {data.mockup.mode ===
                                                'interactive' && (
                                                <span className="bg-primary/15 text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                                                    Aktif
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-foreground text-sm font-semibold">
                                                Mockup Interaktif
                                            </div>
                                            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                                                Jendela browser, kartu kategori
                                                ringkas, dan simulasi terminal.
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            switchMockupMode('image')
                                        }
                                        className={`relative flex h-full min-w-0 cursor-pointer flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] xl:p-4 ${
                                            data.mockup.mode === 'image'
                                                ? 'border-primary bg-primary/5 ring-primary/20 ring-1'
                                                : 'border-border bg-muted/20 hover:bg-muted/45'
                                        }`}
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <div className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                                                <ImageIcon className="size-4" />
                                            </div>
                                            {data.mockup.mode === 'image' && (
                                                <span className="bg-primary/15 text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                                                    Aktif
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-foreground text-sm font-semibold">
                                                Mockup Gambar
                                            </div>
                                            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                                                Cover salah satu produk atau
                                                gambar visual unggahan manual.
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            switchMockupMode(
                                                'featured_products',
                                            )
                                        }
                                        className={`relative flex h-full min-w-0 cursor-pointer flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] xl:p-4 ${
                                            data.mockup.mode ===
                                            'featured_products'
                                                ? 'border-primary bg-primary/5 ring-primary/20 ring-1'
                                                : 'border-border bg-muted/20 hover:bg-muted/45'
                                        }`}
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                                <ListChecks className="size-4" />
                                            </div>
                                            {data.mockup.mode ===
                                                'featured_products' && (
                                                <span className="bg-primary/15 text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                                                    Aktif
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-foreground text-sm font-semibold">
                                                3 Produk Pilihan
                                            </div>
                                            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                                                3 tab pilihan manual dengan
                                                preview harga dan live demo.
                                            </p>
                                        </div>
                                    </button>
                                </div>
                                <p className="text-muted-foreground text-xs">
                                    Pengaturan mode yang tidak aktif tetap
                                    tersimpan sehingga Anda dapat berpindah
                                    kapan saja tanpa mengisi ulang.
                                </p>
                            </div>

                            {data.mockup.mode === 'image' ? (
                                <HeroMockupImageFields
                                    image={data.mockup.image}
                                    browserUrl={data.mockup.browser_url}
                                    liveLabel={data.mockup.live_label}
                                    productOptions={productOptions}
                                    selectedProductWarning={
                                        selectedProductWarning
                                    }
                                    uploadedFile={data.mockup_image_file}
                                    removeUploadedFile={
                                        data.remove_mockup_image
                                    }
                                    errors={flatErrors}
                                    onChangeImage={updateImageConfig}
                                    onChangeBrowserMeta={(field, nextVal) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            [field]: nextVal,
                                        })
                                    }
                                    onChangeFile={(file) =>
                                        setData('mockup_image_file', file)
                                    }
                                    onToggleRemoveFile={(remove) =>
                                        setData('remove_mockup_image', remove)
                                    }
                                />
                            ) : data.mockup.mode === 'featured_products' ? (
                                <HeroMockupFeaturedProductsFields
                                    config={data.mockup.featured_products}
                                    productOptions={featuredProductOptions}
                                    warning={featuredProductsWarning}
                                    errors={flatErrors}
                                    onChange={updateFeaturedProductsConfig}
                                />
                            ) : (
                                <div className="border-border/70 space-y-6 border-t pt-5">
                                    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
                                        <div className="grid gap-2">
                                            <Label htmlFor="hero_mockup_browser_url">
                                                Teks Alamat Browser
                                            </Label>
                                            <Input
                                                id="hero_mockup_browser_url"
                                                value={data.mockup.browser_url}
                                                onChange={(e) =>
                                                    setData('mockup', {
                                                        ...data.mockup,
                                                        browser_url:
                                                            e.target.value,
                                                    })
                                                }
                                                maxLength={80}
                                            />
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        'mockup.browser_url'
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="hero_mockup_live_label">
                                                Label Status Bar
                                            </Label>
                                            <Input
                                                id="hero_mockup_live_label"
                                                value={data.mockup.live_label}
                                                onChange={(e) =>
                                                    setData('mockup', {
                                                        ...data.mockup,
                                                        live_label:
                                                            e.target.value,
                                                    })
                                                }
                                                maxLength={20}
                                            />
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        'mockup.live_label'
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="hero_mockup_status_badge">
                                                Label Status Kartu
                                            </Label>
                                            <Input
                                                id="hero_mockup_status_badge"
                                                value={data.mockup.status_badge}
                                                onChange={(e) =>
                                                    setData('mockup', {
                                                        ...data.mockup,
                                                        status_badge:
                                                            e.target.value,
                                                    })
                                                }
                                                maxLength={30}
                                            />
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        'mockup.status_badge'
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="hero_mockup_eyebrow">
                                                Label Kecil di Atas Judul
                                            </Label>
                                            <Input
                                                id="hero_mockup_eyebrow"
                                                value={data.mockup.eyebrow}
                                                onChange={(e) =>
                                                    setData('mockup', {
                                                        ...data.mockup,
                                                        eyebrow: e.target.value,
                                                    })
                                                }
                                                maxLength={40}
                                            />
                                            <InputError
                                                message={
                                                    flatErrors['mockup.eyebrow']
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2 md:col-span-2">
                                            <Label htmlFor="hero_mockup_title">
                                                Judul Mockup
                                            </Label>
                                            <Input
                                                id="hero_mockup_title"
                                                value={data.mockup.title}
                                                onChange={(e) =>
                                                    setData('mockup', {
                                                        ...data.mockup,
                                                        title: e.target.value,
                                                    })
                                                }
                                                maxLength={80}
                                            />
                                            <InputError
                                                message={
                                                    flatErrors['mockup.title']
                                                }
                                            />
                                        </div>
                                    </div>

                                    {/* Stat cards */}
                                    <div className="border-border/70 space-y-3 border-t pt-5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Label>
                                                    Kartu Kategori Ringkas
                                                </Label>
                                                <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                                                    {
                                                        data.mockup.stat_cards
                                                            .length
                                                    }
                                                    /4
                                                </span>
                                            </div>
                                            {data.mockup.stat_cards.length <
                                                4 && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setData('mockup', {
                                                            ...data.mockup,
                                                            stat_cards: [
                                                                ...data.mockup
                                                                    .stat_cards,
                                                                {
                                                                    label: 'Kategori',
                                                                    value: 'Produk Baru',
                                                                    tone: 'neutral',
                                                                },
                                                            ],
                                                        })
                                                    }
                                                >
                                                    <Plus className="size-3.5" />
                                                    Tambah Kartu
                                                </Button>
                                            )}
                                        </div>

                                        <div className="space-y-2.5">
                                            {data.mockup.stat_cards.map(
                                                (card, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="border-border bg-muted/25 grid grid-cols-1 items-start gap-2.5 rounded-xl border p-3 xl:grid-cols-12"
                                                    >
                                                        <div className="grid min-w-0 gap-1 xl:col-span-3">
                                                            <Input
                                                                aria-label={`Label kartu ${idx + 1}`}
                                                                value={
                                                                    card.label
                                                                }
                                                                onChange={(e) =>
                                                                    updateStatCard(
                                                                        idx,
                                                                        'label',
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="Label kecil"
                                                            />
                                                            <InputError
                                                                message={
                                                                    flatErrors[
                                                                        `mockup.stat_cards.${idx}.label`
                                                                    ]
                                                                }
                                                            />
                                                        </div>
                                                        <div className="grid min-w-0 gap-1 xl:col-span-5">
                                                            <Input
                                                                aria-label={`Nilai kartu ${idx + 1}`}
                                                                value={
                                                                    card.value
                                                                }
                                                                onChange={(e) =>
                                                                    updateStatCard(
                                                                        idx,
                                                                        'value',
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="Nilai utama"
                                                            />
                                                            <InputError
                                                                message={
                                                                    flatErrors[
                                                                        `mockup.stat_cards.${idx}.value`
                                                                    ]
                                                                }
                                                            />
                                                        </div>
                                                        <div className="grid min-w-0 gap-1 xl:col-span-3">
                                                            <AppSelect
                                                                aria-label={`Warna kartu ${idx + 1}`}
                                                                value={
                                                                    card.tone
                                                                }
                                                                onChange={(
                                                                    val,
                                                                ) =>
                                                                    updateStatCard(
                                                                        idx,
                                                                        'tone',
                                                                        val,
                                                                    )
                                                                }
                                                                options={[
                                                                    {
                                                                        value: 'neutral',
                                                                        label: 'Abu-abu Netral',
                                                                    },
                                                                    {
                                                                        value: 'rose',
                                                                        label: 'Merah',
                                                                    },
                                                                    {
                                                                        value: 'emerald',
                                                                        label: 'Hijau',
                                                                    },
                                                                ]}
                                                            />
                                                            <InputError
                                                                message={
                                                                    flatErrors[
                                                                        `mockup.stat_cards.${idx}.tone`
                                                                    ]
                                                                }
                                                            />
                                                        </div>
                                                        <div className="flex items-center justify-end xl:col-span-1">
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                aria-label={`Hapus kartu ${idx + 1}`}
                                                                disabled={
                                                                    data.mockup
                                                                        .stat_cards
                                                                        .length <=
                                                                    1
                                                                }
                                                                onClick={() =>
                                                                    setData(
                                                                        'mockup',
                                                                        {
                                                                            ...data.mockup,
                                                                            stat_cards:
                                                                                data.mockup.stat_cards.filter(
                                                                                    (
                                                                                        _,
                                                                                        i,
                                                                                    ) =>
                                                                                        i !==
                                                                                        idx,
                                                                                ),
                                                                        },
                                                                    )
                                                                }
                                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive h-10 w-10"
                                                                title="Hapus kartu"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                        <InputError
                                            message={
                                                flatErrors['mockup.stat_cards']
                                            }
                                        />
                                    </div>

                                    {/* Terminal */}
                                    <div className="border-border/70 space-y-4 border-t pt-5">
                                        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                                            <div className="grid gap-2">
                                                <Label htmlFor="hero_mockup_terminal_title">
                                                    Judul Kotak Terminal
                                                </Label>
                                                <Input
                                                    id="hero_mockup_terminal_title"
                                                    value={
                                                        data.mockup
                                                            .terminal_title
                                                    }
                                                    onChange={(e) =>
                                                        setData('mockup', {
                                                            ...data.mockup,
                                                            terminal_title:
                                                                e.target.value,
                                                        })
                                                    }
                                                    maxLength={40}
                                                />
                                                <InputError
                                                    message={
                                                        flatErrors[
                                                            'mockup.terminal_title'
                                                        ]
                                                    }
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label htmlFor="hero_mockup_terminal_badge">
                                                    Label Kanan Terminal
                                                </Label>
                                                <Input
                                                    id="hero_mockup_terminal_badge"
                                                    value={
                                                        data.mockup
                                                            .terminal_badge
                                                    }
                                                    onChange={(e) =>
                                                        setData('mockup', {
                                                            ...data.mockup,
                                                            terminal_badge:
                                                                e.target.value,
                                                        })
                                                    }
                                                    maxLength={20}
                                                />
                                                <InputError
                                                    message={
                                                        flatErrors[
                                                            'mockup.terminal_badge'
                                                        ]
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <Label>
                                                        Baris Simulasi Terminal
                                                    </Label>
                                                    <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                                                        {
                                                            data.mockup
                                                                .terminal_lines
                                                                .length
                                                        }
                                                        /6
                                                    </span>
                                                </div>
                                                {data.mockup.terminal_lines
                                                    .length < 6 && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            setData('mockup', {
                                                                ...data.mockup,
                                                                terminal_lines:
                                                                    [
                                                                        ...data
                                                                            .mockup
                                                                            .terminal_lines,
                                                                        '> Langkah baru...',
                                                                    ],
                                                            })
                                                        }
                                                    >
                                                        <Plus className="size-3.5" />
                                                        Tambah Baris
                                                    </Button>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                {data.mockup.terminal_lines.map(
                                                    (line, idx) => (
                                                        <div
                                                            key={idx}
                                                            className="flex items-start gap-2"
                                                        >
                                                            <div className="grid flex-1 gap-1">
                                                                <Input
                                                                    aria-label={`Baris terminal ${idx + 1}`}
                                                                    value={line}
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        updateTerminalLine(
                                                                            idx,
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    className="font-mono text-xs"
                                                                />
                                                                <InputError
                                                                    message={
                                                                        flatErrors[
                                                                            `mockup.terminal_lines.${idx}`
                                                                        ]
                                                                    }
                                                                />
                                                            </div>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                disabled={
                                                                    data.mockup
                                                                        .terminal_lines
                                                                        .length <=
                                                                    1
                                                                }
                                                                onClick={() =>
                                                                    setData(
                                                                        'mockup',
                                                                        {
                                                                            ...data.mockup,
                                                                            terminal_lines:
                                                                                data.mockup.terminal_lines.filter(
                                                                                    (
                                                                                        _,
                                                                                        i,
                                                                                    ) =>
                                                                                        i !==
                                                                                        idx,
                                                                                ),
                                                                        },
                                                                    )
                                                                }
                                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive h-10 w-10 shrink-0"
                                                                title="Hapus baris"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        'mockup.terminal_lines'
                                                    ]
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {/* Card 3: Label Sudut Gambar */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex items-start justify-between gap-4 border-b pb-4">
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                Label Sudut Gambar
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Dua label kecil di pojok kanan atas dan kiri
                                bawah kartu mockup (tampil di semua mode).
                            </p>
                        </div>
                        {!data.mockup.enabled && (
                            <span className="bg-muted text-muted-foreground shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium">
                                Mockup Nonaktif
                            </span>
                        )}
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="border-border bg-muted/25 space-y-3 rounded-xl border p-4">
                            <p className="text-foreground text-xs font-semibold tracking-wide uppercase">
                                Label Kanan Atas
                            </p>
                            <div className="grid gap-2">
                                <Label htmlFor="hero_badge_top_icon">
                                    Ikon
                                </Label>
                                <AppSelect
                                    id="hero_badge_top_icon"
                                    value={data.mockup.badge_top.icon}
                                    onChange={(val) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            badge_top: {
                                                ...data.mockup.badge_top,
                                                icon: val,
                                            },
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
                                    message={
                                        flatErrors['mockup.badge_top.icon']
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="hero_badge_top_text">
                                    Teks Label
                                </Label>
                                <Input
                                    id="hero_badge_top_text"
                                    value={data.mockup.badge_top.text}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            badge_top: {
                                                ...data.mockup.badge_top,
                                                text: e.target.value,
                                            },
                                        })
                                    }
                                    maxLength={40}
                                />
                                <InputError
                                    message={
                                        flatErrors['mockup.badge_top.text']
                                    }
                                />
                            </div>
                        </div>

                        <div className="border-border bg-muted/25 space-y-3 rounded-xl border p-4">
                            <p className="text-foreground text-xs font-semibold tracking-wide uppercase">
                                Label Kiri Bawah
                            </p>
                            <div className="grid gap-2">
                                <Label htmlFor="hero_badge_bottom_icon">
                                    Ikon
                                </Label>
                                <AppSelect
                                    id="hero_badge_bottom_icon"
                                    value={data.mockup.badge_bottom.icon}
                                    onChange={(val) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            badge_bottom: {
                                                ...data.mockup.badge_bottom,
                                                icon: val,
                                            },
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
                                    message={
                                        flatErrors['mockup.badge_bottom.icon']
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="hero_badge_bottom_text">
                                    Teks Label
                                </Label>
                                <Input
                                    id="hero_badge_bottom_text"
                                    value={data.mockup.badge_bottom.text}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            badge_bottom: {
                                                ...data.mockup.badge_bottom,
                                                text: e.target.value,
                                            },
                                        })
                                    }
                                    maxLength={40}
                                />
                                <InputError
                                    message={
                                        flatErrors['mockup.badge_bottom.text']
                                    }
                                />
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="hero"
                    processing={processing}
                    onResetSuccess={() => setData(toFormValues(defaultValue))}
                />

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Opsi Tampilan Banner Utama
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur elemen tambahan yang muncul pada banner utama.
                        </p>
                    </div>

                    <div className="space-y-5">
                        <div className="grid gap-2">
                            <Label htmlFor="hero_search_visibility">
                                Tampilan Kotak Pencarian Banner Utama
                            </Label>
                            <AppSelect
                                id="hero_search_visibility"
                                value={
                                    data.search_bar_visibility || 'mobile_only'
                                }
                                onChange={(val) =>
                                    setData('search_bar_visibility', val as any)
                                }
                                options={heroSearchVisibilityModes.map(
                                    (mode) => ({
                                        value: mode,
                                        label:
                                            SEARCH_VISIBILITY_LABELS[mode]
                                                ?.title || mode,
                                    }),
                                )}
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                {
                                    SEARCH_VISIBILITY_LABELS[
                                        data.search_bar_visibility ||
                                            'mobile_only'
                                    ]?.desc
                                }
                            </p>
                            <InputError
                                message={flatErrors.search_bar_visibility}
                            />
                        </div>

                        <div className="border-border/70 space-y-3 border-t pt-4">
                            <label className="flex cursor-pointer items-start gap-2.5">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.show_category_chips)}
                                    onChange={(e) =>
                                        setData(
                                            'show_category_chips',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="text-sm">
                                    <span className="text-foreground block font-medium">
                                        Tampilkan Tombol Pintasan
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                        Pintasan cepat kategori atau tag di
                                        bawah deskripsi banner utama.
                                    </span>
                                </span>
                            </label>

                            {data.show_category_chips && (
                                <div className="space-y-3 pl-6.5">
                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="hero_chip_source"
                                            className="text-xs"
                                        >
                                            Sumber Tombol Pintasan
                                        </Label>
                                        <AppSelect
                                            id="hero_chip_source"
                                            value={
                                                data.chip_source || 'categories'
                                            }
                                            onChange={(val) =>
                                                setData(
                                                    'chip_source',
                                                    val as any,
                                                )
                                            }
                                            options={heroChipSources.map(
                                                (source) => ({
                                                    value: source,
                                                    label:
                                                        CHIP_SOURCE_LABELS[
                                                            source
                                                        ]?.title || source,
                                                }),
                                            )}
                                        />
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            {
                                                CHIP_SOURCE_LABELS[
                                                    data.chip_source ||
                                                        'categories'
                                                ]?.desc
                                            }
                                        </p>
                                        {data.chip_source === 'tags' &&
                                            activeTagCount === 0 && (
                                                <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                                    Belum ada tag terpasang pada
                                                    produk aktif. Beranda akan
                                                    menampilkan kategori sebagai
                                                    cadangan.
                                                </p>
                                            )}
                                        <InputError
                                            message={flatErrors.chip_source}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="max_category_chips"
                                            className="text-xs"
                                        >
                                            Maksimal Tombol (1–8)
                                        </Label>
                                        <Input
                                            id="max_category_chips"
                                            type="number"
                                            min={1}
                                            max={8}
                                            value={data.max_category_chips}
                                            onChange={(e) =>
                                                setData(
                                                    'max_category_chips',
                                                    Number(e.target.value) || 4,
                                                )
                                            }
                                            className="w-28"
                                        />
                                        <InputError
                                            message={
                                                flatErrors.max_category_chips
                                            }
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="border-border/70 border-t pt-4">
                            <label className="flex cursor-pointer items-start gap-2.5">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.mockup.enabled)}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            enabled: e.target.checked,
                                        })
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="text-sm">
                                    <span className="text-foreground block font-medium">
                                        Tampilkan Kartu Mockup
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                        Menampilkan kartu mockup interaktif atau
                                        gambar di kolom kanan hero.
                                    </span>
                                </span>
                            </label>
                        </div>
                    </div>
                </section>
            </aside>
        </form>
    );
}
