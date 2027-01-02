import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { ArrowDown, ArrowUp, HelpCircle, Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import InputError from '@/components/input-error';
import type { HomeFaqContent } from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

export function FaqSectionForm({
    value,
    defaultValue,
}: {
    value: HomeFaqContent;
    defaultValue: HomeFaqContent;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeFaqContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/faq', { preserveScroll: true });
    };

    const moveItem = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= data.items.length) return;
        const next = [...data.items];
        [next[index], next[target]] = [next[target], next[index]];
        setData('items', next);
    };

    const addItem = () => {
        if (data.items.length >= 20) return;
        setData('items', [
            ...data.items,
            {
                question: 'Pertanyaan baru...',
                answer: 'Jawaban penjelasan...',
            },
        ]);
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="min-w-0 space-y-6 lg:col-span-8">
                {/* Card 1: Header Bagian FAQ */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Header Bagian FAQ
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur label kecil, judul, dan subjudul pembuka daftar
                            pertanyaan umum di halaman beranda.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="faq_badge_text">
                                Label Kecil di Atas Judul
                            </Label>
                            <Input
                                id="faq_badge_text"
                                value={data.badge_text ?? ''}
                                onChange={(e) =>
                                    setData('badge_text', e.target.value)
                                }
                                placeholder="Kosongkan agar tampilan lebih ringkas"
                                maxLength={50}
                            />
                            <InputError message={flatErrors.badge_text} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="faq_title">Judul Bagian</Label>
                            <Input
                                id="faq_title"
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
                            <Label htmlFor="faq_subtitle">Subjudul</Label>
                            <Input
                                id="faq_subtitle"
                                value={data.subtitle}
                                onChange={(e) =>
                                    setData('subtitle', e.target.value)
                                }
                                maxLength={220}
                                required
                            />
                            <InputError message={flatErrors.subtitle} />
                        </div>
                    </div>
                </section>

                {/* Card 2: Daftar Pertanyaan & Jawaban */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-foreground text-base font-semibold">
                                    Daftar Pertanyaan &amp; Jawaban
                                </h2>
                                <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs font-medium">
                                    {data.items.length}/20
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Kelola hingga 20 pertanyaan dan jawaban yang
                                tampil di halaman beranda.
                            </p>
                        </div>

                        {data.items.length < 20 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="shrink-0 whitespace-nowrap"
                                onClick={addItem}
                            >
                                <Plus className="size-4" />
                                Tambah FAQ
                            </Button>
                        )}
                    </div>

                    {data.items.length === 0 ? (
                        <div className="border-border/80 bg-muted/20 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
                            <HelpCircle className="text-muted-foreground size-7 opacity-60" />
                            <div className="space-y-1">
                                <p className="text-foreground text-sm font-medium">
                                    Belum ada pertanyaan FAQ
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Tambahkan pertanyaan umum agar calon pembeli
                                    mendapatkan jawaban langsung di beranda.
                                </p>
                            </div>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addItem}
                            >
                                <Plus className="size-4" />
                                Tambah FAQ Pertama
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {data.items.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="border-border bg-muted/25 space-y-4 rounded-xl border p-5"
                                >
                                    <div className="border-border/70 flex items-center justify-between gap-3 border-b pb-3">
                                        <span className="text-foreground text-xs font-semibold tracking-wide uppercase">
                                            FAQ #{idx + 1}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={idx === 0}
                                                onClick={() =>
                                                    moveItem(idx, -1)
                                                }
                                                title="Naikkan urutan"
                                                className="h-7 px-2"
                                            >
                                                <ArrowUp className="size-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={
                                                    idx ===
                                                    data.items.length - 1
                                                }
                                                onClick={() => moveItem(idx, 1)}
                                                title="Turunkan urutan"
                                                className="h-7 px-2"
                                            >
                                                <ArrowDown className="size-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    setData(
                                                        'items',
                                                        data.items.filter(
                                                            (_, i) => i !== idx,
                                                        ),
                                                    )
                                                }
                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2 text-xs"
                                                title="Hapus FAQ"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor={`faq_question_${idx}`}
                                            >
                                                Pertanyaan
                                            </Label>
                                            <Input
                                                id={`faq_question_${idx}`}
                                                value={item.question}
                                                onChange={(e) => {
                                                    const next = [
                                                        ...data.items,
                                                    ];
                                                    next[idx] = {
                                                        ...next[idx],
                                                        question:
                                                            e.target.value,
                                                    };
                                                    setData('items', next);
                                                }}
                                                placeholder="Tuliskan pertanyaan yang sering diajukan..."
                                                maxLength={200}
                                                required
                                            />
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        `items.${idx}.question`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor={`faq_answer_${idx}`}
                                            >
                                                Jawaban
                                            </Label>
                                            <Textarea
                                                id={`faq_answer_${idx}`}
                                                rows={3}
                                                value={item.answer}
                                                onChange={(e) => {
                                                    const next = [
                                                        ...data.items,
                                                    ];
                                                    next[idx] = {
                                                        ...next[idx],
                                                        answer: e.target.value,
                                                    };
                                                    setData('items', next);
                                                }}
                                                placeholder="Tuliskan jawaban yang jelas dan ringkas..."
                                                maxLength={1000}
                                                required
                                            />
                                            <InputError
                                                message={
                                                    flatErrors[
                                                        `items.${idx}.answer`
                                                    ]
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <InputError message={flatErrors.items} className="mt-3" />
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="faq"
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
                                Aktifkan Bagian FAQ
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Tampilkan bagian pertanyaan umum di halaman
                                beranda.
                            </span>
                        </span>
                    </label>

                    <div className="border-border/70 bg-muted/20 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs">
                        <span className="text-muted-foreground">
                            Jumlah Pertanyaan
                        </span>
                        <span className="text-foreground font-semibold">
                            {data.items.length} / 20 FAQ
                        </span>
                    </div>
                </SectionFormActions>
            </aside>
        </form>
    );
}
