import { router, useForm } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    Check,
    Copy,
    ExternalLink,
    Plus,
    RotateCcw,
    Save,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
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
    publicUrl,
    value,
    defaultValue,
    placeholders,
    highlightTones,
}: {
    pageSlug: LegalPageSlug;
    publicUrl?: string;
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
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                {/* Card 1: Identitas Halaman & Tanggal Pembaruan */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Identitas Halaman &amp; Tanggal Pembaruan
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Tanggal pembaruan dikelola terpisah per dokumen.
                            Anda dapat menyisipkan variabel dinamis dari panel
                            samping agar identitas toko selalu sinkron.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                        <div className="grid gap-2 sm:col-span-2">
                            <Label htmlFor={`title-${pageSlug}`}>
                                Judul Halaman *
                            </Label>
                            <Input
                                id={`title-${pageSlug}`}
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                maxLength={120}
                                required
                            />
                            <InputError message={flatErrors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor={`badge-${pageSlug}`}>
                                Teks Lencana Atas *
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
                            <InputError message={flatErrors.badge_text} />
                        </div>

                        <div className="grid gap-2">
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
                            <InputError message={flatErrors.updated_at} />
                        </div>

                        <div className="grid gap-2 sm:col-span-2">
                            <Label htmlFor={`intro-${pageSlug}`}>
                                Ringkasan Pengantar *
                            </Label>
                            <Textarea
                                id={`intro-${pageSlug}`}
                                rows={3}
                                maxLength={600}
                                value={data.intro}
                                onChange={(e) =>
                                    setData('intro', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.intro} />
                        </div>
                    </div>
                </section>

                {/* Card 2: Daftar Pasal / Bagian */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-foreground text-base font-semibold">
                                    Daftar Pasal / Bagian
                                </h2>
                                <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                    {data.sections.length}/25
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Nomor urut pasal dihasilkan otomatis di halaman
                                publik. Setiap pasal mendukung pemformatan teks
                                kaya dan kotak sorotan opsional.
                            </p>
                        </div>

                        {data.sections.length < 25 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="shrink-0 whitespace-nowrap"
                                onClick={addSection}
                            >
                                <Plus className="size-4" />
                                Tambah Pasal
                            </Button>
                        )}
                    </div>

                    <div className="space-y-4">
                        {data.sections.map((section, idx) => (
                            <div
                                key={idx}
                                className="border-border bg-muted/25 space-y-4 rounded-xl border p-5"
                            >
                                <div className="border-border/70 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                                    <span className="text-foreground inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                                        <span className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-md text-xs font-bold">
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
                                            <ArrowUp className="size-3.5" />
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
                                            <ArrowDown className="size-3.5" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            disabled={data.sections.length <= 1}
                                            onClick={() => removeSection(idx)}
                                            title="Hapus pasal"
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>

                                <div className="grid gap-2">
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
                                    <InputError
                                        message={
                                            flatErrors[`sections.${idx}.title`]
                                        }
                                    />
                                </div>

                                <div className="grid gap-2">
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
                                    <InputError
                                        message={
                                            flatErrors[`sections.${idx}.body`]
                                        }
                                    />
                                </div>

                                {/* Kotak Sorotan Opsional */}
                                <div className="border-border bg-card/60 space-y-3 rounded-xl border border-dashed p-4">
                                    <p className="text-foreground text-xs font-semibold">
                                        Kotak Sorotan (Opsional)
                                    </p>
                                    <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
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
                                                    section.highlight_title ||
                                                    ''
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
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        `sections.${idx}.highlight_title`
                                                    ]
                                                }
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
                                                    <option
                                                        key={tone}
                                                        value={tone}
                                                    >
                                                        {TONE_LABELS[tone] ??
                                                            tone}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        `sections.${idx}.highlight_tone`
                                                    ]
                                                }
                                            />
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
                                        <InputError
                                            message={
                                                flatErrors[
                                                    `sections.${idx}.highlight_body`
                                                ]
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <InputError
                        message={flatErrors.sections}
                        className="mt-3"
                    />
                </section>

                {/* Card 3: Metadata SEO */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Metadata SEO
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur judul dan deskripsi ringkas yang tampil pada
                            hasil mesin pencari untuk dokumen ini.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="grid gap-2">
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
                            <InputError message={flatErrors.meta_title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor={`meta_desc-${pageSlug}`}>
                                Meta Description (SEO) *
                            </Label>
                            <Textarea
                                id={`meta_desc-${pageSlug}`}
                                rows={3}
                                maxLength={320}
                                value={data.meta_description}
                                onChange={(e) =>
                                    setData('meta_description', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.meta_description} />
                        </div>
                    </div>
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                {/* Card A: Publikasi & Aksi */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Publikasi &amp; Aksi
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Simpan perubahan dokumen ini atau kembalikan ke
                            naskah bawaan.
                        </p>
                    </div>

                    <div className="mb-5 space-y-2.5">
                        <div className="border-border/70 bg-muted/20 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs">
                            <span className="text-muted-foreground">
                                Jumlah Pasal
                            </span>
                            <span className="text-foreground font-semibold">
                                {data.sections.length} / 25 Pasal
                            </span>
                        </div>
                        <div className="border-border/70 bg-muted/20 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs">
                            <span className="text-muted-foreground shrink-0">
                                Diperbarui
                            </span>
                            <span className="text-foreground truncate font-semibold">
                                {data.updated_at || 'Belum diisi'}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                            className="w-full"
                        >
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Dokumen Ini'}
                        </Button>

                        {publicUrl && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                asChild
                            >
                                <a
                                    href={publicUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <ExternalLink className="size-3.5" />
                                    Lihat Halaman Publik
                                </a>
                            </Button>
                        )}
                    </div>

                    <div className="border-border/70 mt-4 border-t pt-4">
                        {confirmReset ? (
                            <div className="space-y-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25">
                                <p className="text-xs leading-relaxed font-medium text-amber-900 dark:text-amber-200">
                                    Kembalikan dokumen ini ke naskah bawaan?
                                    Perubahan yang belum disimpan akan hilang.
                                </p>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="destructive"
                                        disabled={resetting}
                                        onClick={handleReset}
                                        className="flex-1"
                                    >
                                        {resetting
                                            ? 'Mereset...'
                                            : 'Ya, Reset'}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={resetting}
                                        onClick={() => setConfirmReset(false)}
                                        className="flex-1"
                                    >
                                        Batal
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmReset(true)}
                                className="w-full"
                            >
                                <RotateCcw className="size-3.5" />
                                Reset ke Bawaan
                            </Button>
                        )}
                    </div>
                </section>

                {/* Card B: Variabel Dinamis */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-3.5">
                        <h2 className="text-foreground text-base font-semibold">
                            Variabel Dinamis
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Klik variabel untuk menyalin, lalu tempel di isi
                            pasal agar identitas toko selalu sinkron.
                        </p>
                    </div>

                    <div className="space-y-2">
                        {Object.entries(placeholders).map(([token, desc]) => {
                            const isCopied = copiedToken === token;
                            return (
                                <button
                                    key={token}
                                    type="button"
                                    onClick={() => copyPlaceholder(token)}
                                    title={`Salin ${token} (${desc})`}
                                    className="border-border bg-muted/25 hover:border-primary/50 hover:bg-muted/50 flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors"
                                >
                                    <span className="min-w-0">
                                        <span className="text-foreground block truncate font-mono text-xs font-medium">
                                            {token}
                                        </span>
                                        <span className="text-muted-foreground block truncate text-[11px]">
                                            {desc}
                                        </span>
                                    </span>
                                    {isCopied ? (
                                        <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                        <Copy className="text-muted-foreground size-3.5 shrink-0" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>
            </aside>
        </form>
    );
}
