import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ICON_LABELS } from '@/lib/icon-registry';
import type { HomeHeroContent } from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

type Props = {
    value: HomeHeroContent;
    defaultValue: HomeHeroContent;
    iconOptions: string[];
};

export function HeroSectionForm({ value, defaultValue, iconOptions }: Props) {
    const { data, setData, put, processing, errors } =
        useForm<HomeHeroContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/hero', { preserveScroll: true });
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
        <form onSubmit={submit} className="space-y-8">
            <div className="space-y-4">
                <div>
                    <h3 className="text-foreground text-base font-semibold">
                        Konten Utama Hero (Kolom Kiri)
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        Gunakan bahasa yang jelas dan faktual sesuai katalog
                        produk Anda.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-1.5">
                        <Label htmlFor="hero_badge_text">Teks Badge Atas</Label>
                        <Input
                            id="hero_badge_text"
                            value={data.badge_text}
                            onChange={(e) =>
                                setData('badge_text', e.target.value)
                            }
                            maxLength={80}
                            required
                        />
                        {flatErrors.badge_text && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.badge_text}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="hero_search_placeholder">
                            Placeholder Kotak Pencarian
                        </Label>
                        <Input
                            id="hero_search_placeholder"
                            value={data.search_placeholder}
                            onChange={(e) =>
                                setData('search_placeholder', e.target.value)
                            }
                            maxLength={80}
                            required
                        />
                        {flatErrors.search_placeholder && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.search_placeholder}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="hero_title_prefix">
                            Headline Baris Normal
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
                        {flatErrors.title_prefix && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.title_prefix}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="hero_title_highlight">
                            Headline Teks Sorotan (Gradien)
                        </Label>
                        <Input
                            id="hero_title_highlight"
                            value={data.title_highlight}
                            onChange={(e) =>
                                setData('title_highlight', e.target.value)
                            }
                            maxLength={120}
                            required
                        />
                        {flatErrors.title_highlight && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.title_highlight}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5 md:col-span-2">
                        <Label htmlFor="hero_subtitle">
                            Subheadline / Deskripsi
                        </Label>
                        <textarea
                            id="hero_subtitle"
                            rows={3}
                            maxLength={400}
                            value={data.subtitle}
                            onChange={(e) =>
                                setData('subtitle', e.target.value)
                            }
                            className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-3 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                            required
                        />
                        {flatErrors.subtitle && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.subtitle}
                            </p>
                        )}
                    </div>

                    <div className="border-border flex flex-wrap items-center gap-6 rounded-xl border p-3.5 md:col-span-2">
                        <label className="flex cursor-pointer items-center gap-2.5">
                            <input
                                type="checkbox"
                                checked={Boolean(data.show_category_chips)}
                                onChange={(e) =>
                                    setData(
                                        'show_category_chips',
                                        e.target.checked,
                                    )
                                }
                                className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                            />
                            <span className="text-sm font-medium">
                                Tampilkan Chip Kategori Populer
                            </span>
                        </label>
                        {data.show_category_chips && (
                            <div className="flex items-center gap-2">
                                <Label
                                    htmlFor="max_category_chips"
                                    className="text-xs"
                                >
                                    Maksimal Chip:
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
                                    className="w-20"
                                />
                            </div>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Tombol CTA Utama — Label</Label>
                        <Input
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
                        {flatErrors['primary_cta.label'] && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors['primary_cta.label']}
                            </p>
                        )}
                    </div>
                    <div className="grid gap-1.5">
                        <Label>Tombol CTA Utama — Tautan</Label>
                        <Input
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
                        {flatErrors['primary_cta.href'] && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors['primary_cta.href']}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Tombol CTA Kedua — Label</Label>
                        <Input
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
                        {flatErrors['secondary_cta.label'] && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors['secondary_cta.label']}
                            </p>
                        )}
                    </div>
                    <div className="grid gap-1.5">
                        <Label>Tombol CTA Kedua — Tautan</Label>
                        <Input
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
                        {flatErrors['secondary_cta.href'] && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors['secondary_cta.href']}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Mockup Frame */}
            <div className="border-border space-y-4 border-t pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-foreground text-base font-semibold">
                            Kartu Mockup Interaktif (Kolom Kanan)
                        </h3>
                        <p className="text-muted-foreground text-xs">
                            Tampilan simulasi jendela browser produk digital di
                            sebelah kanan hero.
                        </p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={Boolean(data.mockup.enabled)}
                            onChange={(e) =>
                                setData('mockup', {
                                    ...data.mockup,
                                    enabled: e.target.checked,
                                })
                            }
                            className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                        />
                        <span className="text-sm font-medium">
                            Tampilkan Mockup
                        </span>
                    </label>
                </div>

                {data.mockup.enabled && (
                    <div className="border-border bg-muted/40 space-y-5 rounded-xl border p-4">
                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="grid gap-1.5">
                                <Label>URL Address Bar</Label>
                                <Input
                                    value={data.mockup.browser_url}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            browser_url: e.target.value,
                                        })
                                    }
                                    maxLength={80}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Label Status Bar</Label>
                                <Input
                                    value={data.mockup.live_label}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            live_label: e.target.value,
                                        })
                                    }
                                    maxLength={20}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Badge Status Dalam Kartu</Label>
                                <Input
                                    value={data.mockup.status_badge}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            status_badge: e.target.value,
                                        })
                                    }
                                    maxLength={30}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Eyebrow Mockup</Label>
                                <Input
                                    value={data.mockup.eyebrow}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            eyebrow: e.target.value,
                                        })
                                    }
                                    maxLength={40}
                                />
                            </div>
                            <div className="grid gap-1.5 md:col-span-2">
                                <Label>Judul Mockup</Label>
                                <Input
                                    value={data.mockup.title}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            title: e.target.value,
                                        })
                                    }
                                    maxLength={80}
                                />
                            </div>
                        </div>

                        {/* Stat cards */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Kartu Kategori Ringkas (Maks. 4)</Label>
                                {data.mockup.stat_cards.length < 4 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            setData('mockup', {
                                                ...data.mockup,
                                                stat_cards: [
                                                    ...data.mockup.stat_cards,
                                                    {
                                                        label: 'Kategori',
                                                        value: 'Produk Baru',
                                                        tone: 'neutral',
                                                    },
                                                ],
                                            })
                                        }
                                    >
                                        <Plus className="mr-1 h-3.5 w-3.5" />
                                        Tambah Kartu
                                    </Button>
                                )}
                            </div>
                            <div className="space-y-2">
                                {data.mockup.stat_cards.map((card, idx) => (
                                    <div
                                        key={idx}
                                        className="border-border bg-background grid gap-2 rounded-lg border p-3 md:grid-cols-10 dark:bg-[#0b130a]/80"
                                    >
                                        <Input
                                            className="md:col-span-3"
                                            value={card.label}
                                            onChange={(e) =>
                                                updateStatCard(
                                                    idx,
                                                    'label',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Label kecil"
                                        />
                                        <Input
                                            className="md:col-span-4"
                                            value={card.value}
                                            onChange={(e) =>
                                                updateStatCard(
                                                    idx,
                                                    'value',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Nilai utama"
                                        />
                                        <select
                                            value={card.tone}
                                            onChange={(e) =>
                                                updateStatCard(
                                                    idx,
                                                    'tone',
                                                    e.target.value,
                                                )
                                            }
                                            className="border-border bg-card text-card-foreground rounded-md border px-2 text-sm md:col-span-2"
                                        >
                                            <option value="neutral">
                                                Netral
                                            </option>
                                            <option value="rose">
                                                Merah/Rose
                                            </option>
                                            <option value="emerald">
                                                Hijau
                                            </option>
                                        </select>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            disabled={
                                                data.mockup.stat_cards.length <=
                                                1
                                            }
                                            onClick={() =>
                                                setData('mockup', {
                                                    ...data.mockup,
                                                    stat_cards:
                                                        data.mockup.stat_cards.filter(
                                                            (_, i) => i !== idx,
                                                        ),
                                                })
                                            }
                                            className="text-rose-600"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Terminal & Floating Badges */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="grid gap-1.5">
                                <Label>Judul Kotak Terminal</Label>
                                <Input
                                    value={data.mockup.terminal_title}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            terminal_title: e.target.value,
                                        })
                                    }
                                    maxLength={40}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Badge Kanan Terminal</Label>
                                <Input
                                    value={data.mockup.terminal_badge}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            terminal_badge: e.target.value,
                                        })
                                    }
                                    maxLength={20}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Baris Simulasi Terminal (Maks. 6)</Label>
                                {data.mockup.terminal_lines.length < 6 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            setData('mockup', {
                                                ...data.mockup,
                                                terminal_lines: [
                                                    ...data.mockup
                                                        .terminal_lines,
                                                    '> Langkah baru...',
                                                ],
                                            })
                                        }
                                    >
                                        <Plus className="mr-1 h-3.5 w-3.5" />
                                        Tambah Baris
                                    </Button>
                                )}
                            </div>
                            {data.mockup.terminal_lines.map((line, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <Input
                                        value={line}
                                        onChange={(e) =>
                                            updateTerminalLine(
                                                idx,
                                                e.target.value,
                                            )
                                        }
                                        className="font-mono text-xs"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={
                                            data.mockup.terminal_lines.length <=
                                            1
                                        }
                                        onClick={() =>
                                            setData('mockup', {
                                                ...data.mockup,
                                                terminal_lines:
                                                    data.mockup.terminal_lines.filter(
                                                        (_, i) => i !== idx,
                                                    ),
                                            })
                                        }
                                        className="text-rose-600"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="border-border bg-background space-y-2 rounded-lg border p-3 dark:bg-[#0b130a]/80">
                                <Label className="text-xs font-semibold">
                                    Floating Badge Kanan Atas
                                </Label>
                                <select
                                    value={data.mockup.badge_top.icon}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            badge_top: {
                                                ...data.mockup.badge_top,
                                                icon: e.target.value,
                                            },
                                        })
                                    }
                                    className="border-border bg-card text-card-foreground w-full rounded-md border px-2 py-1.5 text-sm"
                                >
                                    {iconOptions.map((icon) => (
                                        <option key={icon} value={icon}>
                                            {ICON_LABELS[icon] || icon}
                                        </option>
                                    ))}
                                </select>
                                <Input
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
                            </div>

                            <div className="border-border bg-background space-y-2 rounded-lg border p-3 dark:bg-[#0b130a]/80">
                                <Label className="text-xs font-semibold">
                                    Floating Badge Kiri Bawah
                                </Label>
                                <select
                                    value={data.mockup.badge_bottom.icon}
                                    onChange={(e) =>
                                        setData('mockup', {
                                            ...data.mockup,
                                            badge_bottom: {
                                                ...data.mockup.badge_bottom,
                                                icon: e.target.value,
                                            },
                                        })
                                    }
                                    className="border-border bg-card text-card-foreground w-full rounded-md border px-2 py-1.5 text-sm"
                                >
                                    {iconOptions.map((icon) => (
                                        <option key={icon} value={icon}>
                                            {ICON_LABELS[icon] || icon}
                                        </option>
                                    ))}
                                </select>
                                <Input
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
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <SectionFormActions
                section="hero"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
        </form>
    );
}
