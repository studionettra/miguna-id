import { router, useForm } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    Check,
    Copy,
    Plus,
    RotateCcw,
    Save,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { TrixEditor } from '@/components/ui/trix-editor';
import type {
    LegalHighlightTone,
    LegalPageContent,
    LegalPageSlug,
    LegalSectionItem,
} from '@/types/legal-content';

const TONE_LABELS: Record<LegalHighlightTone, string> = {
    neutral: 'Netral (Abu-abu)',
    info: 'Informasi (Aksen Merah/Mawar)',
    warning: 'Peringatan (Amber)',
};

export function LegalPageForm({
    pageSlug,
    value,
    defaultValue,
    placeholders,
    highlightTones,
}: {
    pageSlug: LegalPageSlug;
    value: LegalPageContent;
    defaultValue: LegalPageContent;
    placeholders: Record<string, string>;
    highlightTones: LegalHighlightTone[];
}) {
    const { data, setData, put, processing, errors } =
        useForm<LegalPageContent>(value);

    const [confirmReset, setConfirmReset] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [copiedToken, setCopiedToken] = useState<string | null>(null);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/admin/legal-pages/${pageSlug}`, {
            preserveScroll: true,
        });
    };

    const handleReset = () => {
        setResetting(true);
        router.post(
            `/admin/legal-pages/${pageSlug}/reset`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirmReset(false);
                    setData(defaultValue);
                },
                onFinish: () => setResetting(false),
            },
        );
    };

    const updateSection = (idx: number, patch: Partial<LegalSectionItem>) => {
        const next = [...data.sections];
        next[idx] = { ...next[idx], ...patch };
        setData('sections', next);
    };

    const addSection = () => {
        if (data.sections.length >= 25) return;
        setData('sections', [
            ...data.sections,
            {
                title: 'Pasal Baru',
                body: '<p>Tulis isi ketentuan di sini.</p>',
                highlight_title: '',
                highlight_body: '',
                highlight_tone: 'neutral',
            },
        ]);
    };

    const removeSection = (idx: number) => {
        if (data.sections.length <= 1) return;
        setData(
            'sections',
            data.sections.filter((_, i) => i !== idx),
        );
    };

    const moveSection = (idx: number, direction: -1 | 1) => {
        const target = idx + direction;
        if (target < 0 || target >= data.sections.length) return;
        const next = [...data.sections];
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        setData('sections', next);
    };

    const copyPlaceholder = (token: string) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(token).catch(() => {});
        }
        setCopiedToken(token);
        setTimeout(() => setCopiedToken(null), 1500);
    };

    return (
        <form onSubmit={submit} className="space-y-8">
            {/* Header & SEO Metadata */}
            <div className="space-y-5">
                <div>
                    <h3 className="text-foreground text-base font-semibold">
                        Identitas Halaman, Tanggal Pembaruan &amp; SEO
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        Tanggal pembaruan dikelola terpisah per dokumen. Anda
                        dapat menyisipkan variabel dinamis agar identitas toko
                        selalu sinkron.
                    </p>
                </div>

                {/* Dynamic Placeholders Helper */}
                <div className="border-border/80 bg-muted/40 rounded-xl border p-3.5">
                    <p className="text-muted-foreground mb-2 text-[11px] font-bold tracking-wider uppercase">
                        Variabel Dinamis Tersedia (Klik untuk Salin)
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(placeholders).map(([token, desc]) => (
                            <button
                                key={token}
                                type="button"
                                onClick={() => copyPlaceholder(token)}
                                title={desc}
                                className="border-border bg-card text-card-foreground text-foreground/90 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors hover:border-[#ED2144]/50 hover:text-[#ED2144] dark:hover:text-[#F85A89]"
                            >
                                {copiedToken === token ? (
                                    <Check className="h-3 w-3 text-emerald-500" />
                                ) : (
                                    <Copy className="h-3 w-3 text-zinc-400" />
                                )}
                                <span>{token}</span>
                                <span className="font-sans text-[10px] text-zinc-400">
                                    ({desc})
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-1.5">
                        <Label htmlFor={`title-${pageSlug}`}>
                            Judul Halaman *
                        </Label>
                        <Input
                            id={`title-${pageSlug}`}
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            maxLength={120}
                            required
                        />
                        {flatErrors.title && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.title}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor={`badge-${pageSlug}`}>
                            Teks Badge Atas *
                        </Label>
                        <Input
                            id={`badge-${pageSlug}`}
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
                        <Label htmlFor={`updated_at-${pageSlug}`}>
                            Tanggal Terakhir Diperbarui *
                        </Label>
                        <Input
                            id={`updated_at-${pageSlug}`}
                            value={data.updated_at}
                            onChange={(e) =>
                                setData('updated_at', e.target.value)
                            }
                            placeholder="17 Desember 2026"
                            maxLength={60}
                            required
                        />
                        {flatErrors.updated_at && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.updated_at}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor={`meta_title-${pageSlug}`}>
                            Meta Title (SEO) *
                        </Label>
                        <Input
                            id={`meta_title-${pageSlug}`}
                            value={data.meta_title}
                            onChange={(e) =>
                                setData('meta_title', e.target.value)
                            }
                            maxLength={160}
                            required
                        />
                        {flatErrors.meta_title && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.meta_title}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5 md:col-span-2">
                        <Label htmlFor={`intro-${pageSlug}`}>
                            Ringkasan Pengantar *
                        </Label>
                        <textarea
                            id={`intro-${pageSlug}`}
                            rows={2}
                            maxLength={600}
                            value={data.intro}
                            onChange={(e) => setData('intro', e.target.value)}
                            className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-3 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                            required
                        />
                        {flatErrors.intro && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.intro}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5 md:col-span-2">
                        <Label htmlFor={`meta_desc-${pageSlug}`}>
                            Meta Description (SEO) *
                        </Label>
                        <textarea
                            id={`meta_desc-${pageSlug}`}
                            rows={2}
                            maxLength={320}
                            value={data.meta_description}
                            onChange={(e) =>
                                setData('meta_description', e.target.value)
                            }
                            className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-3 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                            required
                        />
                        {flatErrors.meta_description && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                                {flatErrors.meta_description}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Sections Repeater */}
            <div className="border-border space-y-4 border-t pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-foreground text-base font-semibold">
                            Daftar Pasal / Bagian ({data.sections.length})
                        </h3>
                        <p className="text-muted-foreground text-xs">
                            Nomor urut pasal dihasilkan otomatis di halaman
                            publik. Setiap pasal mendukung pemformatan teks kaya
                            dan kotak sorotan opsional.
                        </p>
                    </div>
                    {data.sections.length < 25 && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={addSection}
                        >
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            Tambah Pasal
                        </Button>
                    )}
                </div>

                <div className="space-y-5">
                    {data.sections.map((section, idx) => (
                        <div
                            key={idx}
                            className="border-border bg-muted/40 space-y-4 rounded-2xl border p-4 sm:p-5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-muted-foreground inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#ED2144]/10 text-[#ED2144] dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                        {idx + 1}
                                    </span>
                                    Pasal #{idx + 1}
                                </span>

                                <div className="flex items-center gap-1">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={idx === 0}
                                        onClick={() => moveSection(idx, -1)}
                                        title="Geser ke atas"
                                        className="h-7 px-2"
                                    >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={
                                            idx === data.sections.length - 1
                                        }
                                        onClick={() => moveSection(idx, 1)}
                                        title="Geser ke bawah"
                                        className="h-7 px-2"
                                    >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={data.sections.length <= 1}
                                        onClick={() => removeSection(idx)}
                                        title="Hapus pasal"
                                        className="h-7 px-2 text-rose-600 hover:text-rose-700"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor={`section-title-${pageSlug}-${idx}`}
                                >
                                    Judul Pasal *
                                </Label>
                                <Input
                                    id={`section-title-${pageSlug}-${idx}`}
                                    value={section.title}
                                    onChange={(e) =>
                                        updateSection(idx, {
                                            title: e.target.value,
                                        })
                                    }
                                    maxLength={160}
                                    required
                                />
                                {flatErrors[`sections.${idx}.title`] && (
                                    <p className="text-xs text-red-600 dark:text-red-400">
                                        {flatErrors[`sections.${idx}.title`]}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-1.5">
                                <Label>Isi Pasal *</Label>
                                <TrixEditor
                                    id={`legal-body-${pageSlug}-${idx}`}
                                    size="md"
                                    value={section.body}
                                    onChange={(html) =>
                                        updateSection(idx, { body: html })
                                    }
                                    placeholder="Tulis ketentuan pasal ini..."
                                />
                                {flatErrors[`sections.${idx}.body`] && (
                                    <p className="text-xs text-red-600 dark:text-red-400">
                                        {flatErrors[`sections.${idx}.body`]}
                                    </p>
                                )}
                            </div>

                            {/* Optional Highlight Box */}
                            <div className="border-border bg-muted/40 space-y-3 rounded-xl border border-dashed p-3.5">
                                <p className="text-foreground text-xs font-semibold">
                                    Kotak Sorotan (Opsional)
                                </p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor={`hl-title-${pageSlug}-${idx}`}
                                            className="text-xs"
                                        >
                                            Judul Sorotan
                                        </Label>
                                        <Input
                                            id={`hl-title-${pageSlug}-${idx}`}
                                            value={
                                                section.highlight_title || ''
                                            }
                                            onChange={(e) =>
                                                updateSection(idx, {
                                                    highlight_title:
                                                        e.target.value,
                                                })
                                            }
                                            placeholder="Kosongkan jika tidak perlu kotak sorotan"
                                            maxLength={160}
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor={`hl-tone-${pageSlug}-${idx}`}
                                            className="text-xs"
                                        >
                                            Gaya Warna Kotak
                                        </Label>
                                        <NativeSelect
                                            id={`hl-tone-${pageSlug}-${idx}`}
                                            value={section.highlight_tone}
                                            onChange={(e) =>
                                                updateSection(idx, {
                                                    highlight_tone: e.target
                                                        .value as LegalHighlightTone,
                                                })
                                            }
                                        >
                                            {highlightTones.map((tone) => (
                                                <option key={tone} value={tone}>
                                                    {TONE_LABELS[tone] ?? tone}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </div>
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Isi Kotak Sorotan
                                    </Label>
                                    <TrixEditor
                                        id={`legal-hl-${pageSlug}-${idx}`}
                                        size="sm"
                                        value={section.highlight_body || ''}
                                        onChange={(html) =>
                                            updateSection(idx, {
                                                highlight_body: html,
                                            })
                                        }
                                        placeholder="Isi catatan sorotan (opsional)..."
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer Actions */}
            <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                <div>
                    {confirmReset ? (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                                Kembalikan dokumen ini ke naskah bawaan?
                            </span>
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={resetting}
                                onClick={handleReset}
                            >
                                {resetting ? 'Mereset...' : 'Ya, Reset'}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={resetting}
                                onClick={() => setConfirmReset(false)}
                            >
                                Batal
                            </Button>
                        </div>
                    ) : (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmReset(true)}
                        >
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                            Reset ke Bawaan
                        </Button>
                    )}
                </div>

                <Button type="submit" variant="primary" disabled={processing}>
                    <Save className="mr-1.5 h-4 w-4" />
                    {processing ? 'Menyimpan...' : 'Simpan Dokumen Ini'}
                </Button>
            </div>
        </form>
    );
}
