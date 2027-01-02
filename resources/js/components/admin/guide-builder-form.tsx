import { Link, useForm } from '@inertiajs/react';
import axios from 'axios';
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    BookOpen,
    Copy,
    Eye,
    ImagePlus,
    Info,
    Plus,
    Save,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppSelect } from '@/components/ui/app-select';
import { Textarea } from '@/components/ui/textarea';
import { TrixEditor } from '@/components/ui/trix-editor';
import admin from '@/routes/admin';

export interface GuideCodeBlock {
    label: string;
    content: string;
    hint: string;
    copyable: boolean;
}

export interface GuideKeyValue {
    key: string;
    value: string;
}

export interface GuideCallout {
    variant: 'info' | 'tip' | 'warning' | 'dialog';
    title: string;
    body_html: string;
    dialog_steps: string[];
}

export interface GuideStep {
    id: string;
    title: string;
    body_html: string;
    image_path: string;
    image_alt: string;
    code_blocks: GuideCodeBlock[];
    key_values: GuideKeyValue[];
    callouts: GuideCallout[];
}

export interface GuideComparisonBlock {
    label: string;
    url: string;
    note: string;
    is_recommended: boolean;
}

export interface GuideFaq {
    question: string;
    answer_html: string;
}

export interface GuideFormData {
    title: string;
    slug: string;
    subtitle: string;
    scope: 'global' | 'product';
    estimated_minutes: string | number;
    version_label: string;
    footer_note: string;
    is_published: boolean;
    intro_html: string;
    requirements: string[];
    comparison_blocks: GuideComparisonBlock[];
    steps: GuideStep[];
    faqs: GuideFaq[];
}

const emptyStep = (idx: number): GuideStep => ({
    id: `step-${idx}`,
    title: '',
    body_html: '',
    image_path: '',
    image_alt: '',
    code_blocks: [],
    key_values: [],
    callouts: [],
});

const slugify = (text: string): string =>
    text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 160);

export function GuideBuilderForm({
    mode,
    guideId,
    initialData,
    placeholders,
    usageCount = 0,
}: {
    mode: 'create' | 'edit';
    guideId?: number;
    initialData: GuideFormData;
    placeholders: Record<string, string>;
    usageCount?: number;
}) {
    const [slugEdited, setSlugEdited] = useState(mode === 'edit');
    const [uploadingStep, setUploadingStep] = useState<number | null>(null);

    const { data, setData, post, put, processing, errors } =
        useForm<GuideFormData>(initialData);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'edit' && guideId) {
            put(admin.guides.update.url(guideId));
        } else {
            post(admin.guides.store.url());
        }
    };

    const handleTitleChange = (value: string) => {
        setData((prev) => ({
            ...prev,
            title: value,
            slug: slugEdited ? prev.slug : slugify(value),
        }));
    };

    const handleUploadStepImage = async (stepIndex: number, file: File) => {
        setUploadingStep(stepIndex);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const response = await axios.post<{ path: string; url: string }>(
                admin.guides.uploadImage.url(),
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } },
            );

            setData((prev) => {
                const nextSteps = [...prev.steps];
                nextSteps[stepIndex] = {
                    ...nextSteps[stepIndex],
                    image_path: response.data.path,
                };
                return { ...prev, steps: nextSteps };
            });
            toast.success('Gambar langkah berhasil diunggah.');
        } catch {
            toast.error(
                'Gagal mengunggah gambar. Pastikan format JPG/PNG/WebP dan maks. 2 MB.',
            );
        } finally {
            setUploadingStep(null);
        }
    };

    const copyPlaceholder = (token: string) => {
        if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(token).then(() => {
                toast.success(`Teks otomatis ${token} disalin.`);
            });
        }
    };

    const updateStep = (index: number, patch: Partial<GuideStep>) => {
        setData((prev) => {
            const nextSteps = [...prev.steps];
            nextSteps[index] = { ...nextSteps[index], ...patch };
            return { ...prev, steps: nextSteps };
        });
    };

    const moveStep = (from: number, to: number) => {
        if (to < 0 || to >= data.steps.length) return;
        setData((prev) => {
            const next = [...prev.steps];
            const [item] = next.splice(from, 1);
            next.splice(to, 0, item);
            return { ...prev, steps: next };
        });
    };

    const pageErrorKeys = Object.keys(errors);

    return (
        <>
            <PageHeader
                title={
                    mode === 'edit'
                        ? `Edit Panduan: ${initialData.title}`
                        : 'Buat Panduan Produk Baru'
                }
                description="Buat panduan di Miguna dengan langkah bernomor, kotak teks/link siap salin, kotak catatan, gambar langkah, dan FAQ."
            >
                <div className="flex flex-wrap items-center gap-2">
                    {mode === 'edit' && guideId && (
                        <a
                            href={admin.guides.preview.url(guideId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="border-border bg-card text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                        >
                            <Eye className="size-4" />
                            Pratinjau
                        </a>
                    )}
                    <Link
                        href={admin.guides.index()}
                        className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="size-4" />
                        Kembali
                    </Link>
                </div>
            </PageHeader>

            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
            >
                <div className="min-w-0 space-y-6 lg:col-span-8">
                    {/* Card 1: Informasi Dasar */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                <BookOpen className="text-primary size-4" />
                                Informasi Dasar Panduan
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Pilih Global agar panduan bisa dipakai ulang di
                                banyak produk.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="guide-title">
                                    Judul Panduan{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="guide-title"
                                    value={data.title}
                                    onChange={(e) =>
                                        handleTitleChange(e.target.value)
                                    }
                                    placeholder="Contoh: Panduan Alamat Web Pendek (Google Sites)"
                                    required
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="guide-slug">
                                    Link Panduan{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="guide-slug"
                                    value={data.slug}
                                    onChange={(e) => {
                                        setSlugEdited(true);
                                        setData('slug', e.target.value);
                                    }}
                                    className="font-mono text-xs"
                                    placeholder="panduan-alamat-pendek-google-sites"
                                    required
                                />
                                <InputError message={errors.slug} />
                            </div>

                            <div className="grid min-w-0 grid-cols-1 gap-2">
                                <Label htmlFor="guide-scope">
                                    Berlaku Untuk
                                </Label>
                                <AppSelect
                                    id="guide-scope"
                                    value={data.scope}
                                    onChange={(val) =>
                                        setData(
                                            'scope',
                                            val as 'global' | 'product',
                                        )
                                    }
                                    options={[
                                        {
                                            value: 'global',
                                            label: 'Global (Banyak Produk)',
                                        },
                                        {
                                            value: 'product',
                                            label: 'Khusus Produk Tertentu',
                                        },
                                    ]}
                                />
                                <InputError message={errors.scope} />
                            </div>

                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="guide-subtitle">
                                    Subjudul Ringkas
                                </Label>
                                <Input
                                    id="guide-subtitle"
                                    value={data.subtitle}
                                    onChange={(e) =>
                                        setData('subtitle', e.target.value)
                                    }
                                    placeholder="Contoh: Panduan Aktivasi & Penggunaan Pertama"
                                />
                                <InputError message={errors.subtitle} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="guide-minutes">
                                    Estimasi Waktu (Menit)
                                </Label>
                                <Input
                                    id="guide-minutes"
                                    type="number"
                                    min={1}
                                    max={600}
                                    value={data.estimated_minutes}
                                    onChange={(e) =>
                                        setData(
                                            'estimated_minutes',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="5"
                                />
                                <InputError
                                    message={errors.estimated_minutes}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="guide-version">Versi</Label>
                                <Input
                                    id="guide-version"
                                    value={data.version_label}
                                    onChange={(e) =>
                                        setData('version_label', e.target.value)
                                    }
                                    className="font-mono"
                                    placeholder="v1.0"
                                />
                                <InputError message={errors.version_label} />
                            </div>

                            <div className="grid gap-2 sm:col-span-2">
                                <Label>Pengantar Panduan</Label>
                                <TrixEditor
                                    id="guide-intro-html"
                                    value={data.intro_html}
                                    onChange={(html) =>
                                        setData('intro_html', html)
                                    }
                                    placeholder="Tuliskan penjelasan singkat tujuan panduan ini..."
                                />
                                <InputError message={errors.intro_html} />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Persiapan & Perbandingan */}
                    <section className="border-border bg-card text-card-foreground space-y-5 rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Persiapan &amp; Perbandingan
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Ditampilkan di bagian atas panduan agar pembeli
                                siap sebelum mulai.
                            </p>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <Label>Daftar Persiapan</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setData('requirements', [
                                            ...data.requirements,
                                            '',
                                        ])
                                    }
                                >
                                    <Plus className="size-3.5" />
                                    Tambah Persiapan
                                </Button>
                            </div>
                            {data.requirements.map((req, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center gap-2"
                                >
                                    <Input
                                        value={req}
                                        onChange={(e) => {
                                            const next = [...data.requirements];
                                            next[idx] = e.target.value;
                                            setData('requirements', next);
                                        }}
                                        placeholder="Contoh: Akun Google aktif & koneksi internet"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setData(
                                                'requirements',
                                                data.requirements.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                    >
                                        <X className="size-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>

                        <div className="border-border/70 space-y-3 border-t pt-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <Label>
                                        Kotak Perbandingan Sebelum / Sesudah
                                    </Label>
                                    <p className="text-muted-foreground text-xs">
                                        Maksimal 2 kotak (mis. membandingkan
                                        link sebelum dan sesudah dirapikan).
                                    </p>
                                </div>
                                {data.comparison_blocks.length < 2 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setData('comparison_blocks', [
                                                ...data.comparison_blocks,
                                                {
                                                    label: '',
                                                    url: '',
                                                    note: '',
                                                    is_recommended:
                                                        data.comparison_blocks
                                                            .length === 1,
                                                },
                                            ])
                                        }
                                    >
                                        <Plus className="size-3.5" />
                                        Tambah Kotak
                                    </Button>
                                )}
                            </div>
                            {data.comparison_blocks.map((comp, idx) => (
                                <div
                                    key={idx}
                                    className="border-border bg-muted/30 grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2"
                                >
                                    <div className="grid gap-1.5">
                                        <Label className="text-xs">Label</Label>
                                        <Input
                                            value={comp.label}
                                            onChange={(e) => {
                                                const next = [
                                                    ...data.comparison_blocks,
                                                ];
                                                next[idx] = {
                                                    ...next[idx],
                                                    label: e.target.value,
                                                };
                                                setData(
                                                    'comparison_blocks',
                                                    next,
                                                );
                                            }}
                                            placeholder="Setelah Memakai Google Sites"
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label className="text-xs">
                                            Contoh Link
                                        </Label>
                                        <Input
                                            value={comp.url}
                                            onChange={(e) => {
                                                const next = [
                                                    ...data.comparison_blocks,
                                                ];
                                                next[idx] = {
                                                    ...next[idx],
                                                    url: e.target.value,
                                                };
                                                setData(
                                                    'comparison_blocks',
                                                    next,
                                                );
                                            }}
                                            className="font-mono text-xs"
                                            placeholder="https://sites.google.com/view/garasi-anda"
                                        />
                                    </div>
                                    <div className="grid gap-1.5 sm:col-span-2">
                                        <Label className="text-xs">
                                            Catatan
                                        </Label>
                                        <Input
                                            value={comp.note}
                                            onChange={(e) => {
                                                const next = [
                                                    ...data.comparison_blocks,
                                                ];
                                                next[idx] = {
                                                    ...next[idx],
                                                    note: e.target.value,
                                                };
                                                setData(
                                                    'comparison_blocks',
                                                    next,
                                                );
                                            }}
                                            placeholder="Ringkas, mudah diingat..."
                                        />
                                    </div>
                                    <div className="flex items-center justify-between sm:col-span-2">
                                        <label className="flex cursor-pointer items-center gap-2 text-xs">
                                            <input
                                                type="checkbox"
                                                checked={comp.is_recommended}
                                                onChange={(e) => {
                                                    const next = [
                                                        ...data.comparison_blocks,
                                                    ];
                                                    next[idx] = {
                                                        ...next[idx],
                                                        is_recommended:
                                                            e.target.checked,
                                                    };
                                                    setData(
                                                        'comparison_blocks',
                                                        next,
                                                    );
                                                }}
                                            />
                                            Tandai sebagai pilihan disarankan
                                        </label>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setData(
                                                    'comparison_blocks',
                                                    data.comparison_blocks.filter(
                                                        (_, i) => i !== idx,
                                                    ),
                                                )
                                            }
                                            className="text-rose-600"
                                        >
                                            <Trash2 className="size-3.5" />
                                            Hapus
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Card 3: Langkah-Langkah (Step Builder) */}
                    <section className="border-border bg-card text-card-foreground space-y-5 rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Langkah-Langkah Panduan ({data.steps.length}
                                    )
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Tambahkan kotak teks/link siap salin, tabel
                                    pengaturan, gambar langkah, atau kotak
                                    catatan.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setData('steps', [
                                        ...data.steps,
                                        emptyStep(data.steps.length + 1),
                                    ])
                                }
                            >
                                <Plus className="size-3.5" />
                                Tambah Langkah
                            </Button>
                        </div>

                        <div className="space-y-5">
                            {data.steps.map((step, sIdx) => (
                                <div
                                    key={`${step.id}-${sIdx}`}
                                    className="border-border bg-muted/20 space-y-4 rounded-2xl border p-5"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-bold">
                                            Langkah{' '}
                                            {String(sIdx + 1).padStart(2, '0')}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8"
                                                disabled={sIdx === 0}
                                                onClick={() =>
                                                    moveStep(sIdx, sIdx - 1)
                                                }
                                                title="Geser ke atas"
                                            >
                                                <ArrowUp className="size-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8"
                                                disabled={
                                                    sIdx ===
                                                    data.steps.length - 1
                                                }
                                                onClick={() =>
                                                    moveStep(sIdx, sIdx + 1)
                                                }
                                                title="Geser ke bawah"
                                            >
                                                <ArrowDown className="size-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 text-rose-600"
                                                disabled={
                                                    data.steps.length <= 1
                                                }
                                                onClick={() =>
                                                    setData(
                                                        'steps',
                                                        data.steps.filter(
                                                            (_, i) =>
                                                                i !== sIdx,
                                                        ),
                                                    )
                                                }
                                                title="Hapus langkah"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>
                                            Judul Langkah{' '}
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </Label>
                                        <Input
                                            value={step.title}
                                            onChange={(e) =>
                                                updateStep(sIdx, {
                                                    title: e.target.value,
                                                })
                                            }
                                            placeholder="Contoh: Salin Template ke Google Drive Anda"
                                            required
                                        />
                                        <InputError
                                            message={
                                                (errors as any)[
                                                    `steps.${sIdx}.title`
                                                ]
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>Instruksi</Label>
                                        <TrixEditor
                                            id={`guide-step-body-${sIdx}`}
                                            value={step.body_html}
                                            onChange={(html) =>
                                                updateStep(sIdx, {
                                                    body_html: html,
                                                })
                                            }
                                            placeholder="Tulis langkah yang mudah diikuti..."
                                        />
                                    </div>

                                    {/* Gambar / Screenshot Langkah */}
                                    <div className="border-border bg-card space-y-2 rounded-xl border p-3.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Label className="text-xs font-semibold">
                                                Gambar / Screenshot Langkah
                                            </Label>
                                            <label className="border-border hover:bg-accent inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium">
                                                <ImagePlus className="size-3.5" />
                                                {uploadingStep === sIdx
                                                    ? 'Mengunggah...'
                                                    : step.image_path
                                                      ? 'Ganti Gambar'
                                                      : 'Unggah Gambar'}
                                                <input
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                                    className="sr-only"
                                                    disabled={
                                                        uploadingStep === sIdx
                                                    }
                                                    onChange={(e) => {
                                                        const file =
                                                            e.target.files?.[0];
                                                        if (file) {
                                                            void handleUploadStepImage(
                                                                sIdx,
                                                                file,
                                                            );
                                                        }
                                                    }}
                                                />
                                            </label>
                                        </div>
                                        {step.image_path && (
                                            <div className="space-y-2 pt-1">
                                                <img
                                                    src={admin.guides.media.url(
                                                        {
                                                            query: {
                                                                path: step.image_path,
                                                            },
                                                        },
                                                    )}
                                                    alt={
                                                        step.image_alt ||
                                                        step.title
                                                    }
                                                    className="border-border max-h-48 rounded-lg border object-contain"
                                                />
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        value={step.image_alt}
                                                        onChange={(e) =>
                                                            updateStep(sIdx, {
                                                                image_alt:
                                                                    e.target
                                                                        .value,
                                                            })
                                                        }
                                                        placeholder="Keterangan gambar"
                                                        className="h-8 text-xs"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-rose-600"
                                                        onClick={() =>
                                                            updateStep(sIdx, {
                                                                image_path: '',
                                                                image_alt: '',
                                                            })
                                                        }
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Code Blocks */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-semibold">
                                                Kotak Teks / Link Siap Salin
                                            </Label>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    updateStep(sIdx, {
                                                        code_blocks: [
                                                            ...step.code_blocks,
                                                            {
                                                                label: '',
                                                                content: '',
                                                                hint: '',
                                                                copyable: true,
                                                            },
                                                        ],
                                                    })
                                                }
                                            >
                                                <Plus className="size-3" />
                                                Tambah Kotak
                                            </Button>
                                        </div>
                                        {step.code_blocks.map((block, bIdx) => (
                                            <div
                                                key={bIdx}
                                                className="border-border bg-card grid grid-cols-1 gap-2 rounded-xl border p-3 sm:grid-cols-2"
                                            >
                                                <Input
                                                    value={block.label}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...step.code_blocks,
                                                        ];
                                                        next[bIdx] = {
                                                            ...next[bIdx],
                                                            label: e.target
                                                                .value,
                                                        };
                                                        updateStep(sIdx, {
                                                            code_blocks: next,
                                                        });
                                                    }}
                                                    placeholder="Judul kotak"
                                                    className="h-8 text-xs"
                                                />
                                                <Input
                                                    value={block.hint}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...step.code_blocks,
                                                        ];
                                                        next[bIdx] = {
                                                            ...next[bIdx],
                                                            hint: e.target
                                                                .value,
                                                        };
                                                        updateStep(sIdx, {
                                                            code_blocks: next,
                                                        });
                                                    }}
                                                    placeholder="Petunjuk kecil (mis. Klik Buat salinan)"
                                                    className="h-8 text-xs"
                                                />
                                                <Input
                                                    value={block.content}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...step.code_blocks,
                                                        ];
                                                        next[bIdx] = {
                                                            ...next[bIdx],
                                                            content:
                                                                e.target.value,
                                                        };
                                                        updateStep(sIdx, {
                                                            code_blocks: next,
                                                        });
                                                    }}
                                                    placeholder="https://docs.google.com/spreadsheets/d/.../copy atau {primary_url}"
                                                    className="h-9 font-mono text-xs sm:col-span-2"
                                                />
                                                <div className="flex items-center justify-between sm:col-span-2">
                                                    <label className="flex cursor-pointer items-center gap-2 text-xs">
                                                        <input
                                                            type="checkbox"
                                                            checked={
                                                                block.copyable
                                                            }
                                                            onChange={(e) => {
                                                                const next = [
                                                                    ...step.code_blocks,
                                                                ];
                                                                next[bIdx] = {
                                                                    ...next[
                                                                        bIdx
                                                                    ],
                                                                    copyable:
                                                                        e.target
                                                                            .checked,
                                                                };
                                                                updateStep(
                                                                    sIdx,
                                                                    {
                                                                        code_blocks:
                                                                            next,
                                                                    },
                                                                );
                                                            }}
                                                        />
                                                        Tampilkan tombol Salin
                                                    </label>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 text-xs text-rose-600"
                                                        onClick={() =>
                                                            updateStep(sIdx, {
                                                                code_blocks:
                                                                    step.code_blocks.filter(
                                                                        (
                                                                            _,
                                                                            i,
                                                                        ) =>
                                                                            i !==
                                                                            bIdx,
                                                                    ),
                                                            })
                                                        }
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Key-Values Table */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-semibold">
                                                Tabel Pengaturan (Nama → Isi)
                                            </Label>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    updateStep(sIdx, {
                                                        key_values: [
                                                            ...step.key_values,
                                                            {
                                                                key: '',
                                                                value: '',
                                                            },
                                                        ],
                                                    })
                                                }
                                            >
                                                <Plus className="size-3" />
                                                Baris
                                            </Button>
                                        </div>
                                        {step.key_values.map((row, rIdx) => (
                                            <div
                                                key={rIdx}
                                                className="flex flex-col gap-2 sm:flex-row sm:items-center"
                                            >
                                                <Input
                                                    value={row.key}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...step.key_values,
                                                        ];
                                                        next[rIdx] = {
                                                            ...next[rIdx],
                                                            key: e.target.value,
                                                        };
                                                        updateStep(sIdx, {
                                                            key_values: next,
                                                        });
                                                    }}
                                                    placeholder="Execute as"
                                                    className="h-8 text-xs"
                                                />
                                                <Input
                                                    value={row.value}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...step.key_values,
                                                        ];
                                                        next[rIdx] = {
                                                            ...next[rIdx],
                                                            value: e.target
                                                                .value,
                                                        };
                                                        updateStep(sIdx, {
                                                            key_values: next,
                                                        });
                                                    }}
                                                    placeholder="Me (email akun Google Anda)"
                                                    className="h-8 text-xs"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 shrink-0"
                                                    onClick={() =>
                                                        updateStep(sIdx, {
                                                            key_values:
                                                                step.key_values.filter(
                                                                    (_, i) =>
                                                                        i !==
                                                                        rIdx,
                                                                ),
                                                        })
                                                    }
                                                >
                                                    <X className="size-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Callouts */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-semibold">
                                                Kotak Catatan / Tips /
                                                Peringatan
                                            </Label>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    updateStep(sIdx, {
                                                        callouts: [
                                                            ...step.callouts,
                                                            {
                                                                variant: 'info',
                                                                title: '',
                                                                body_html: '',
                                                                dialog_steps:
                                                                    [],
                                                            },
                                                        ],
                                                    })
                                                }
                                            >
                                                <Plus className="size-3" />
                                                Tambah Catatan
                                            </Button>
                                        </div>
                                        {step.callouts.map((callout, cIdx) => (
                                            <div
                                                key={cIdx}
                                                className="border-border bg-card space-y-2.5 rounded-xl border p-3.5"
                                            >
                                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                                    <AppSelect
                                                        value={callout.variant}
                                                        onChange={(val) => {
                                                            const next = [
                                                                ...step.callouts,
                                                            ];
                                                            next[cIdx] = {
                                                                ...next[cIdx],
                                                                variant:
                                                                    val as GuideCallout['variant'],
                                                            };
                                                            updateStep(sIdx, {
                                                                callouts: next,
                                                            });
                                                        }}
                                                        options={[
                                                            {
                                                                value: 'info',
                                                                label: 'Info',
                                                            },
                                                            {
                                                                value: 'tip',
                                                                label: 'Tips',
                                                            },
                                                            {
                                                                value: 'warning',
                                                                label: 'Peringatan',
                                                            },
                                                            {
                                                                value: 'dialog',
                                                                label: 'Panduan Pop-up',
                                                            },
                                                        ]}
                                                    />
                                                    <Input
                                                        value={callout.title}
                                                        onChange={(e) => {
                                                            const next = [
                                                                ...step.callouts,
                                                            ];
                                                            next[cIdx] = {
                                                                ...next[cIdx],
                                                                title: e.target
                                                                    .value,
                                                            };
                                                            updateStep(sIdx, {
                                                                callouts: next,
                                                            });
                                                        }}
                                                        placeholder="Judul kotak"
                                                        className="sm:col-span-2"
                                                    />
                                                </div>
                                                <Textarea
                                                    value={callout.body_html}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...step.callouts,
                                                        ];
                                                        next[cIdx] = {
                                                            ...next[cIdx],
                                                            body_html:
                                                                e.target.value,
                                                        };
                                                        updateStep(sIdx, {
                                                            callouts: next,
                                                        });
                                                    }}
                                                    rows={2}
                                                    placeholder="Tulis isi keterangan..."
                                                    className="text-xs"
                                                />
                                                {callout.variant ===
                                                    'dialog' && (
                                                    <Textarea
                                                        value={(
                                                            callout.dialog_steps ||
                                                            []
                                                        ).join('\n')}
                                                        onChange={(e) => {
                                                            const next = [
                                                                ...step.callouts,
                                                            ];
                                                            next[cIdx] = {
                                                                ...next[cIdx],
                                                                dialog_steps:
                                                                    e.target.value.split(
                                                                        '\n',
                                                                    ),
                                                            };
                                                            updateStep(sIdx, {
                                                                callouts: next,
                                                            });
                                                        }}
                                                        rows={3}
                                                        placeholder="Satu baris per langkah dialog (mis. Klik Advanced di kiri bawah)"
                                                        className="text-xs"
                                                    />
                                                )}
                                                <div className="flex justify-end">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 text-xs text-rose-600"
                                                        onClick={() =>
                                                            updateStep(sIdx, {
                                                                callouts:
                                                                    step.callouts.filter(
                                                                        (
                                                                            _,
                                                                            i,
                                                                        ) =>
                                                                            i !==
                                                                            cIdx,
                                                                    ),
                                                            })
                                                        }
                                                    >
                                                        Hapus Catatan
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Card 4: FAQ */}
                    <section className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 flex items-center justify-between border-b pb-4">
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    FAQ
                                </h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    Tampil di bagian bawah halaman panduan.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setData('faqs', [
                                        ...data.faqs,
                                        { question: '', answer_html: '' },
                                    ])
                                }
                            >
                                <Plus className="size-3.5" />
                                Tambah FAQ
                            </Button>
                        </div>
                        {data.faqs.map((faq, fIdx) => (
                            <div
                                key={fIdx}
                                className="border-border bg-muted/20 space-y-2 rounded-xl border p-4"
                            >
                                <div className="flex items-center gap-2">
                                    <Input
                                        value={faq.question}
                                        onChange={(e) => {
                                            const next = [...data.faqs];
                                            next[fIdx] = {
                                                ...next[fIdx],
                                                question: e.target.value,
                                            };
                                            setData('faqs', next);
                                        }}
                                        placeholder="Pertanyaan..."
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setData(
                                                'faqs',
                                                data.faqs.filter(
                                                    (_, i) => i !== fIdx,
                                                ),
                                            )
                                        }
                                    >
                                        <Trash2 className="size-4 text-rose-600" />
                                    </Button>
                                </div>
                                <Textarea
                                    value={faq.answer_html}
                                    onChange={(e) => {
                                        const next = [...data.faqs];
                                        next[fIdx] = {
                                            ...next[fIdx],
                                            answer_html: e.target.value,
                                        };
                                        setData('faqs', next);
                                    }}
                                    rows={2}
                                    placeholder="Jawaban ringkas..."
                                    className="text-xs"
                                />
                            </div>
                        ))}
                    </section>
                </div>

                {/* Sticky Sidebar */}
                <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    <section className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 border-b pb-3">
                            <h2 className="text-foreground text-base font-semibold">
                                Publikasi
                            </h2>
                        </div>

                        <label className="flex cursor-pointer items-center gap-3 text-sm">
                            <input
                                type="checkbox"
                                checked={data.is_published}
                                onChange={(e) =>
                                    setData('is_published', e.target.checked)
                                }
                                className="border-border text-primary size-4 rounded"
                            />
                            <span className="text-foreground font-medium">
                                Terbitkan Panduan
                            </span>
                        </label>

                        {mode === 'edit' && usageCount > 0 && (
                            <p className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                                Saat ini dipakai oleh{' '}
                                <strong>{usageCount}</strong> varian produk.
                                Perubahan langsung terlihat oleh pembeli.
                            </p>
                        )}

                        <div className="grid gap-1.5">
                            <Label htmlFor="guide-footer-note">
                                Catatan Bagian Bawah
                            </Label>
                            <Input
                                id="guide-footer-note"
                                value={data.footer_note}
                                onChange={(e) =>
                                    setData('footer_note', e.target.value)
                                }
                                placeholder="Data tersimpan 100% di Google Drive Anda"
                            />
                        </div>

                        {pageErrorKeys.length > 0 && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                                Periksa kembali isian yang ditandai merah (
                                {pageErrorKeys.length} kolom).
                            </div>
                        )}

                        <div className="flex gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                                className="flex-1"
                            >
                                <Link href={admin.guides.index()}>Batal</Link>
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="flex-1"
                            >
                                <Save className="size-4" />
                                {processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </div>
                    </section>

                    <section className="border-border bg-card text-card-foreground space-y-3 rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 border-b pb-3">
                            <h2 className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                <Info className="text-primary size-4" />
                                Teks Otomatis
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Klik untuk menyalin (otomatis diganti sesuai
                                data pembeli).
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            {Object.entries(placeholders).map(
                                ([token, desc]) => (
                                    <button
                                        key={token}
                                        type="button"
                                        onClick={() => copyPlaceholder(token)}
                                        className="border-border hover:bg-accent flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors"
                                    >
                                        <div>
                                            <code className="text-primary font-mono font-semibold">
                                                {token}
                                            </code>
                                            <p className="text-muted-foreground text-[11px]">
                                                {desc}
                                            </p>
                                        </div>
                                        <Copy className="text-muted-foreground size-3.5 shrink-0" />
                                    </button>
                                ),
                            )}
                        </div>
                    </section>
                </aside>
            </form>
        </>
    );
}
