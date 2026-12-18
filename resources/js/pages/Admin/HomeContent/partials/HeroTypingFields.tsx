import { useEffect, useState } from 'react';
import { Plus, Trash2, Type } from 'lucide-react';
import { HeroTypingText } from '@/components/HeroTypingText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import type {
    HeroMockupMode,
    HeroTypingPhrasesByMode,
} from '@/types/home-content';

type Props = {
    activeMockupMode: HeroMockupMode;
    titlePrefix: string;
    typingEnabled: boolean;
    phrasesByMode: HeroTypingPhrasesByMode;
    errors: Record<string, string | undefined>;
    onChangeTypingEnabled: (enabled: boolean) => void;
    onChangePhrases: (mode: HeroMockupMode, phrases: string[]) => void;
};

const MODE_META: { key: HeroMockupMode; label: string; shortHint: string }[] = [
    {
        key: 'interactive',
        label: 'Mockup Interaktif',
        shortHint: 'Tampil saat mode jendela browser & terminal aktif.',
    },
    {
        key: 'image',
        label: 'Mockup Gambar',
        shortHint: 'Tampil saat mode cover produk atau gambar unggahan aktif.',
    },
    {
        key: 'featured_products',
        label: '3 Produk Pilihan',
        shortHint: 'Tampil saat mode kartu 3 produk pilihan aktif.',
    },
];

export function HeroTypingFields({
    activeMockupMode,
    titlePrefix,
    typingEnabled,
    phrasesByMode,
    errors,
    onChangeTypingEnabled,
    onChangePhrases,
}: Props) {
    const [editingMode, setEditingMode] =
        useState<HeroMockupMode>(activeMockupMode);

    useEffect(() => {
        setEditingMode(activeMockupMode);
    }, [activeMockupMode]);

    const currentPhrases = phrasesByMode[editingMode] ?? [];
    const currentMeta =
        MODE_META.find((m) => m.key === editingMode) ?? MODE_META[0];
    const previewHighlight = currentPhrases[0]?.trim() || 'frasa sorotan...';

    const updatePhrase = (index: number, nextValue: string) => {
        const next = [...currentPhrases];
        next[index] = nextValue;
        onChangePhrases(editingMode, next);
    };

    const addPhrase = () => {
        if (currentPhrases.length >= 5) {
            return;
        }
        onChangePhrases(editingMode, [...currentPhrases, '']);
    };

    const removePhrase = (index: number) => {
        if (currentPhrases.length <= 1) {
            return;
        }
        onChangePhrases(
            editingMode,
            currentPhrases.filter((_, idx) => idx !== index),
        );
    };

    return (
        <div className="border-border/70 mt-6 space-y-4 border-t pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <div className="bg-primary/10 text-primary mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                        <Type className="size-4" />
                    </div>
                    <div>
                        <h3 className="text-foreground text-sm font-semibold">
                            Teks Sorotan & Animasi Typing per Mode Mockup
                        </h3>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur daftar frasa sorotan untuk masing-masing jenis
                            mockup. Frasa pertama menjadi teks utama saat
                            animasi nonaktif.
                        </p>
                    </div>
                </div>

                <label className="border-border bg-muted/30 hover:bg-muted/50 inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors sm:w-auto sm:justify-start sm:py-1.5">
                    <span className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={Boolean(typingEnabled)}
                            onChange={(e) =>
                                onChangeTypingEnabled(e.target.checked)
                            }
                            className="border-border text-primary focus:ring-primary h-3.5 w-3.5 rounded"
                        />
                        <span className="text-foreground">
                            Aktifkan Animasi Typing
                        </span>
                    </span>
                </label>
            </div>

            {/* Segmented Mode Tabs */}
            <div
                role="tablist"
                aria-label="Pilih mode mockup untuk mengatur frasa typing"
                className="bg-muted/50 border-border/80 grid grid-cols-1 gap-1.5 rounded-xl border p-1 sm:grid-cols-3"
            >
                {MODE_META.map((mode) => {
                    const isSelected = editingMode === mode.key;
                    const isLiveMode = activeMockupMode === mode.key;
                    const modeHasError = Boolean(
                        errors[`typing_phrases_by_mode.${mode.key}`] ||
                            Object.keys(errors).some((key) =>
                                key.startsWith(
                                    `typing_phrases_by_mode.${mode.key}.`,
                                ),
                            ),
                    );

                    return (
                        <button
                            key={mode.key}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => setEditingMode(mode.key)}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all ${
                                isSelected
                                    ? 'bg-background text-foreground shadow-2xs ring-1 ring-black/5 dark:ring-white/10'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <span className="flex items-center gap-2 truncate">
                                <span
                                    className={`size-1.5 shrink-0 rounded-full ${
                                        modeHasError
                                            ? 'bg-destructive'
                                            : isLiveMode
                                              ? 'bg-emerald-500'
                                              : 'bg-muted-foreground/40'
                                    }`}
                                />
                                <span className="truncate">{mode.label}</span>
                            </span>
                            {isLiveMode && (
                                <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                    Aktif
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Active Editing Panel */}
            <div className="border-border bg-muted/20 space-y-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <Label className="text-foreground text-xs font-semibold">
                            Daftar Frasa — {currentMeta.label}
                        </Label>
                        <p className="text-muted-foreground mt-0.5 text-[11px]">
                            {currentMeta.shortHint} Maksimal 60 karakter per
                            frasa agar tinggi judul tetap stabil.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                            {currentPhrases.length}/5
                        </span>
                        {currentPhrases.length < 5 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addPhrase}
                            >
                                <Plus className="size-3.5" />
                                Tambah Frasa
                            </Button>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    {currentPhrases.map((phrase, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                            <span className="bg-background border-border text-muted-foreground mt-2 flex size-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-semibold">
                                {idx + 1}
                            </span>
                            <div className="grid flex-1 gap-1">
                                <div className="relative">
                                    <Input
                                        aria-label={`Frasa ${idx + 1} untuk ${currentMeta.label}`}
                                        value={phrase}
                                        maxLength={60}
                                        placeholder="Contoh: kebutuhan harian yang lebih teratur."
                                        onChange={(e) =>
                                            updatePhrase(idx, e.target.value)
                                        }
                                        className="pr-14"
                                    />
                                    <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-[10px]">
                                        {phrase.length}/60
                                    </span>
                                </div>
                                <InputError
                                    message={
                                        errors[
                                            `typing_phrases_by_mode.${editingMode}.${idx}`
                                        ]
                                    }
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={currentPhrases.length <= 1}
                                onClick={() => removePhrase(idx)}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive h-10 w-10 shrink-0"
                                title="Hapus frasa"
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        </div>
                    ))}
                </div>

                <InputError
                    message={errors[`typing_phrases_by_mode.${editingMode}`]}
                />

                {/* Compact Live Headline Preview */}
                <div className="border-border/70 bg-background rounded-lg border px-3.5 py-2.5">
                    <span className="text-muted-foreground block text-[10px] font-semibold tracking-wider uppercase">
                        Pratinjau Langsung ({currentMeta.label})
                    </span>
                    <div className="text-foreground mt-1 text-sm leading-snug font-bold tracking-tight">
                        <span className="block">
                            {titlePrefix || 'Judul baris normal'}
                        </span>
                        <HeroTypingText
                            phrases={currentPhrases}
                            enabled={Boolean(typingEnabled)}
                            fallback={previewHighlight}
                            className="mt-0.5"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
