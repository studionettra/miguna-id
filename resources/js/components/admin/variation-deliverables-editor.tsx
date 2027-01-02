import {
    ArrowDown,
    ArrowUp,
    BookOpen,
    Calendar,
    ExternalLink,
    FileUp,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { AppSelect } from '@/components/ui/app-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export interface GuideOption {
    id: number;
    title: string;
    slug: string;
    scope: 'global' | 'product';
    version_label?: string | null;
    is_published: boolean;
}

export interface VariationDeliverableDraft {
    id?: number;
    type: 'url' | 'guide' | 'private_file' | 'booking';
    label: string;
    description: string;
    target_url: string;
    product_guide_id: string | number;
    file?: File | null;
    file_original_name?: string | null;
    file_size_bytes?: number | null;
    booking_channel:
        | 'ticket'
        | 'whatsapp'
        | 'external_url'
        | 'internal_calendar';
    booking_instructions: string;
    sort_order: number;
    is_active: boolean;
}

export const createEmptyDeliverable = (
    sortOrder: number,
): VariationDeliverableDraft => ({
    type: 'guide',
    label: '',
    description: '',
    target_url: '',
    product_guide_id: '',
    file: null,
    file_original_name: null,
    file_size_bytes: null,
    booking_channel: 'whatsapp',
    booking_instructions: '',
    sort_order: sortOrder,
    is_active: true,
});

const formatFileSize = (bytes?: number | null): string => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export function VariationDeliverablesEditor({
    variationIndex,
    summary,
    features,
    postPurchaseNote,
    deliverables,
    availableGuides,
    errors,
    onChange,
}: {
    variationIndex: number;
    summary: string;
    features: string[];
    postPurchaseNote: string;
    deliverables: VariationDeliverableDraft[];
    availableGuides: GuideOption[];
    errors: Record<string, string>;
    onChange: (field: string, value: any) => void;
}) {
    const updateDeliverable = (
        dIndex: number,
        patch: Partial<VariationDeliverableDraft>,
    ) => {
        const next = [...deliverables];
        next[dIndex] = { ...next[dIndex], ...patch };
        onChange('deliverables', next);
    };

    const moveDeliverable = (from: number, to: number) => {
        if (to < 0 || to >= deliverables.length) return;
        const next = [...deliverables];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        onChange(
            'deliverables',
            next.map((entry, idx) => ({ ...entry, sort_order: idx })),
        );
    };

    const removeDeliverable = (dIndex: number) => {
        const next = deliverables
            .filter((_, i) => i !== dIndex)
            .map((entry, idx) => ({ ...entry, sort_order: idx }));
        onChange('deliverables', next);
    };

    return (
        <div className="border-border bg-card space-y-5 rounded-xl border p-4 sm:col-span-2">
            {/* Ringkasan & Fitur untuk Kartu Varian */}
            <div className="space-y-3">
                <div>
                    <h4 className="text-foreground text-sm font-semibold">
                        Ringkasan Isi Paket (Tampil di Halaman Produk)
                    </h4>
                    <p className="text-muted-foreground text-xs">
                        Bantu pembeli membedakan varian (mis. Mandiri, Dengan
                        Panduan, Link Khusus, atau Dibantu Pasang).
                    </p>
                </div>

                <div className="grid gap-1.5">
                    <Label
                        htmlFor={`variation-summary-${variationIndex}`}
                        className="text-xs"
                    >
                        Ringkasan Singkat
                    </Label>
                    <Input
                        id={`variation-summary-${variationIndex}`}
                        value={summary}
                        onChange={(e) => onChange('summary', e.target.value)}
                        placeholder="Contoh: Template + Panduan Aktivasi & Link Khusus"
                        className="h-9 text-xs"
                    />
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs">
                            Poin Isi Paket (maks. 8)
                        </Label>
                        {features.length < 8 && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() =>
                                    onChange('features', [...features, ''])
                                }
                            >
                                <Plus className="size-3" />
                                Tambah Poin
                            </Button>
                        )}
                    </div>
                    {features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-center gap-2">
                            <Input
                                value={feat}
                                onChange={(e) => {
                                    const next = [...features];
                                    next[fIdx] = e.target.value;
                                    onChange('features', next);
                                }}
                                placeholder="Contoh: Panduan aktivasi interaktif di Miguna"
                                className="h-8 text-xs"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 shrink-0"
                                onClick={() =>
                                    onChange(
                                        'features',
                                        features.filter((_, i) => i !== fIdx),
                                    )
                                }
                            >
                                <X className="size-3.5" />
                            </Button>
                        </div>
                    ))}
                </div>

                <div className="grid gap-1.5">
                    <Label
                        htmlFor={`variation-note-${variationIndex}`}
                        className="text-xs"
                    >
                        Catatan Setelah Pembelian (Tampil di Halaman Produk
                        &amp; Email)
                    </Label>
                    <Textarea
                        id={`variation-note-${variationIndex}`}
                        value={postPurchaseNote}
                        onChange={(e) =>
                            onChange('post_purchase_note', e.target.value)
                        }
                        rows={2}
                        placeholder="Contoh: Untuk sesi Dibantu Pasang, Anda tetap login sendiri — jangan kirimkan password Google Anda."
                        className="text-xs"
                    />
                </div>
            </div>

            {/* Multi-Deliverables */}
            <div className="border-border/70 space-y-3 border-t pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h4 className="text-foreground text-sm font-semibold">
                            Panduan &amp; Aset Tambahan Varian
                        </h4>
                        <p className="text-muted-foreground text-xs">
                            Link utama di atas tetap otomatis tampil sebagai
                            akses #1. Tambahkan panduan di Miguna, file khusus
                            pembeli, atau tombol jadwal layanan di sini.
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() =>
                            onChange('deliverables', [
                                ...deliverables,
                                createEmptyDeliverable(deliverables.length),
                            ])
                        }
                    >
                        <Plus className="size-3.5" />
                        Tambah Aset
                    </Button>
                </div>

                {deliverables.length === 0 ? (
                    <p className="text-muted-foreground bg-muted/30 rounded-lg border border-dashed px-3 py-2.5 text-xs">
                        Belum ada panduan atau aset tambahan. Pembeli varian ini
                        hanya menerima link utama di atas.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {deliverables.map((item, dIdx) => {
                            const errorPrefix = `variations.${variationIndex}.deliverables.${dIdx}`;
                            return (
                                <div
                                    key={item.id ?? `new-${dIdx}`}
                                    className="border-border bg-muted/25 space-y-3 rounded-xl border p-3.5"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-foreground inline-flex items-center gap-1.5 text-xs font-semibold">
                                            {item.type === 'guide' && (
                                                <BookOpen className="text-primary size-3.5" />
                                            )}
                                            {item.type === 'url' && (
                                                <ExternalLink className="text-primary size-3.5" />
                                            )}
                                            {item.type === 'private_file' && (
                                                <FileUp className="text-primary size-3.5" />
                                            )}
                                            {item.type === 'booking' && (
                                                <Calendar className="text-primary size-3.5" />
                                            )}
                                            Aset Tambahan #{dIdx + 1}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <label className="text-muted-foreground mr-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px]">
                                                <input
                                                    type="checkbox"
                                                    checked={item.is_active}
                                                    onChange={(e) =>
                                                        updateDeliverable(
                                                            dIdx,
                                                            {
                                                                is_active:
                                                                    e.target
                                                                        .checked,
                                                            },
                                                        )
                                                    }
                                                    className="size-3.5 rounded"
                                                />
                                                Aktif
                                            </label>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-7"
                                                disabled={dIdx === 0}
                                                onClick={() =>
                                                    moveDeliverable(
                                                        dIdx,
                                                        dIdx - 1,
                                                    )
                                                }
                                            >
                                                <ArrowUp className="size-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-7"
                                                disabled={
                                                    dIdx ===
                                                    deliverables.length - 1
                                                }
                                                onClick={() =>
                                                    moveDeliverable(
                                                        dIdx,
                                                        dIdx + 1,
                                                    )
                                                }
                                            >
                                                <ArrowDown className="size-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-7 text-rose-600"
                                                onClick={() =>
                                                    removeDeliverable(dIdx)
                                                }
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="grid min-w-0 grid-cols-1 gap-1">
                                            <Label className="text-xs">
                                                Jenis Aset
                                            </Label>
                                            <AppSelect
                                                value={item.type}
                                                onChange={(val) =>
                                                    updateDeliverable(dIdx, {
                                                        type: val as VariationDeliverableDraft['type'],
                                                    })
                                                }
                                                size="sm"
                                                options={[
                                                    {
                                                        value: 'guide',
                                                        label: 'Panduan di Miguna',
                                                    },
                                                    {
                                                        value: 'url',
                                                        label: 'Link Tambahan',
                                                    },
                                                    {
                                                        value: 'private_file',
                                                        label: 'File Unduhan Khusus Pembeli',
                                                    },
                                                    {
                                                        value: 'booking',
                                                        label: 'Jadwal Layanan',
                                                    },
                                                ]}
                                            />
                                        </div>
                                        <div className="grid gap-1">
                                            <Label className="text-xs">
                                                Judul Aset
                                            </Label>
                                            <Input
                                                value={item.label}
                                                onChange={(e) =>
                                                    updateDeliverable(dIdx, {
                                                        label: e.target.value,
                                                    })
                                                }
                                                placeholder="Contoh: Panduan Aktivasi MotoCare Pro"
                                                className="h-9 text-xs"
                                                required
                                            />
                                            {errors[`${errorPrefix}.label`] && (
                                                <p className="text-xs text-rose-600">
                                                    {
                                                        errors[
                                                            `${errorPrefix}.label`
                                                        ]
                                                    }
                                                </p>
                                            )}
                                        </div>

                                        <div className="grid gap-1 sm:col-span-2">
                                            <Label className="text-xs">
                                                Keterangan Singkat
                                            </Label>
                                            <Input
                                                value={item.description}
                                                onChange={(e) =>
                                                    updateDeliverable(dIdx, {
                                                        description:
                                                            e.target.value,
                                                    })
                                                }
                                                placeholder="Penjelasan singkat isi aset..."
                                                className="h-8 text-xs"
                                            />
                                        </div>

                                        {item.type === 'guide' && (
                                            <div className="grid min-w-0 grid-cols-1 gap-1 sm:col-span-2">
                                                <Label className="text-xs">
                                                    Pilih Panduan
                                                </Label>
                                                <AppSelect
                                                    value={String(
                                                        item.product_guide_id ||
                                                            '',
                                                    )}
                                                    onChange={(val) => {
                                                        const selected =
                                                            availableGuides.find(
                                                                (g) =>
                                                                    String(
                                                                        g.id,
                                                                    ) === val,
                                                            );
                                                        updateDeliverable(
                                                            dIdx,
                                                            {
                                                                product_guide_id:
                                                                    val,
                                                                label:
                                                                    item.label ||
                                                                    selected?.title ||
                                                                    '',
                                                            },
                                                        );
                                                    }}
                                                    size="sm"
                                                    searchable
                                                    placeholder="Pilih panduan produk"
                                                    searchPlaceholder="Cari judul panduan..."
                                                    emptyMessage="Panduan tidak ditemukan."
                                                    options={[
                                                        {
                                                            value: '',
                                                            label: 'Pilih panduan produk',
                                                        },
                                                        ...availableGuides.map(
                                                            (g) => ({
                                                                value: String(
                                                                    g.id,
                                                                ),
                                                                label: g.title,
                                                                subtitle: [
                                                                    g.scope ===
                                                                    'global'
                                                                        ? 'Global'
                                                                        : 'Khusus Produk',
                                                                    g.version_label ||
                                                                        null,
                                                                ]
                                                                    .filter(
                                                                        Boolean,
                                                                    )
                                                                    .join(
                                                                        ' · ',
                                                                    ),
                                                                badge: !g.is_published
                                                                    ? 'Draft'
                                                                    : null,
                                                            }),
                                                        ),
                                                    ]}
                                                />
                                            </div>
                                        )}

                                        {item.type === 'url' && (
                                            <div className="grid gap-1 sm:col-span-2">
                                                <Label className="text-xs">
                                                    Link Tujuan
                                                </Label>
                                                <Input
                                                    type="url"
                                                    value={item.target_url}
                                                    onChange={(e) =>
                                                        updateDeliverable(
                                                            dIdx,
                                                            {
                                                                target_url:
                                                                    e.target
                                                                        .value,
                                                            },
                                                        )
                                                    }
                                                    placeholder="https://..."
                                                    className="h-9 text-xs"
                                                    required
                                                />
                                            </div>
                                        )}

                                        {item.type === 'private_file' && (
                                            <div className="grid gap-1 sm:col-span-2">
                                                <Label className="text-xs">
                                                    Unggah File Khusus Pembeli
                                                    (PDF, ZIP, HTML, TXT — maks.
                                                    5 MB)
                                                </Label>
                                                <input
                                                    type="file"
                                                    accept=".html,.htm,.pdf,.zip,.txt,.md"
                                                    onChange={(e) => {
                                                        const file =
                                                            e.target
                                                                .files?.[0] ??
                                                            null;
                                                        updateDeliverable(
                                                            dIdx,
                                                            {
                                                                file,
                                                                file_original_name:
                                                                    file?.name ||
                                                                    item.file_original_name,
                                                                file_size_bytes:
                                                                    file?.size ||
                                                                    item.file_size_bytes,
                                                            },
                                                        );
                                                    }}
                                                    className="border-input bg-background block w-full rounded-lg border px-2.5 py-1.5 text-xs"
                                                />
                                                {item.file_original_name && (
                                                    <p className="text-muted-foreground text-[11px]">
                                                        File saat ini:{' '}
                                                        <strong>
                                                            {
                                                                item.file_original_name
                                                            }
                                                        </strong>{' '}
                                                        {item.file_size_bytes
                                                            ? `(${formatFileSize(item.file_size_bytes)})`
                                                            : ''}
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {item.type === 'booking' && (
                                            <>
                                                <div className="grid min-w-0 grid-cols-1 gap-1">
                                                    <Label className="text-xs">
                                                        Cara Booking
                                                    </Label>
                                                    <AppSelect
                                                        value={
                                                            item.booking_channel
                                                        }
                                                        onChange={(val) =>
                                                            updateDeliverable(
                                                                dIdx,
                                                                {
                                                                    booking_channel:
                                                                        val as VariationDeliverableDraft['booking_channel'],
                                                                },
                                                            )
                                                        }
                                                        size="sm"
                                                        options={[
                                                            {
                                                                value: 'internal_calendar',
                                                                label: 'Kalender Booking Miguna',
                                                            },
                                                            {
                                                                value: 'whatsapp',
                                                                label: 'WhatsApp',
                                                            },
                                                            {
                                                                value: 'ticket',
                                                                label: 'Tiket Bantuan',
                                                            },
                                                            {
                                                                value: 'external_url',
                                                                label: 'Link Jadwal Eksternal',
                                                            },
                                                        ]}
                                                    />
                                                </div>
                                                {item.booking_channel ===
                                                    'external_url' && (
                                                    <div className="grid gap-1">
                                                        <Label className="text-xs">
                                                            Link Jadwal
                                                        </Label>
                                                        <Input
                                                            type="url"
                                                            value={
                                                                item.target_url
                                                            }
                                                            onChange={(e) =>
                                                                updateDeliverable(
                                                                    dIdx,
                                                                    {
                                                                        target_url:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                    },
                                                                )
                                                            }
                                                            placeholder="https://cal.com/..."
                                                            className="h-9 text-xs"
                                                            required
                                                        />
                                                    </div>
                                                )}
                                                <div className="grid gap-1 sm:col-span-2">
                                                    <Label className="text-xs">
                                                        Instruksi Persiapan Sesi
                                                    </Label>
                                                    <Textarea
                                                        value={
                                                            item.booking_instructions
                                                        }
                                                        onChange={(e) =>
                                                            updateDeliverable(
                                                                dIdx,
                                                                {
                                                                    booking_instructions:
                                                                        e.target
                                                                            .value,
                                                                },
                                                            )
                                                        }
                                                        rows={2}
                                                        placeholder="Siapkan akun Google Anda saat sesi Meet. Jangan kirimkan password."
                                                        className="text-xs"
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
