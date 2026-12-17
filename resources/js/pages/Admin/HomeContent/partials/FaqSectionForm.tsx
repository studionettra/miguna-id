import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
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

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-foreground text-base font-semibold">
                        Pertanyaan Umum (FAQ Beranda)
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        Kelola hingga 20 pertanyaan dan jawaban yang tampil di
                        halaman beranda.
                    </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2">
                    <input
                        type="checkbox"
                        checked={Boolean(data.enabled)}
                        onChange={(e) => setData('enabled', e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] dark:text-[#F85A89]"
                    />
                    <span className="text-sm font-medium">
                        Aktifkan Section FAQ
                    </span>
                </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-1.5">
                    <Label>Badge Section</Label>
                    <Input
                        value={data.badge_text}
                        onChange={(e) => setData('badge_text', e.target.value)}
                        maxLength={50}
                        required
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label>Judul Section</Label>
                    <Input
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        maxLength={120}
                        required
                    />
                </div>
                <div className="grid gap-1.5 md:col-span-2">
                    <Label>Subjudul</Label>
                    <Input
                        value={data.subtitle}
                        onChange={(e) => setData('subtitle', e.target.value)}
                        maxLength={220}
                        required
                    />
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label>
                        Daftar Tanya &amp; Jawab ({data.items.length}/20)
                    </Label>
                    {data.items.length < 20 && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                setData('items', [
                                    ...data.items,
                                    {
                                        question: 'Pertanyaan baru...',
                                        answer: 'Jawaban penjelasan...',
                                    },
                                ])
                            }
                        >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Tambah FAQ
                        </Button>
                    )}
                </div>

                {data.items.map((item, idx) => (
                    <div
                        key={idx}
                        className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold">
                                FAQ #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={idx === 0}
                                    onClick={() => moveItem(idx, -1)}
                                    title="Naikkan urutan"
                                >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={idx === data.items.length - 1}
                                    onClick={() => moveItem(idx, 1)}
                                    title="Turunkan urutan"
                                >
                                    <ArrowDown className="h-3.5 w-3.5" />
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
                                    className="text-rose-600"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Input
                                value={item.question}
                                onChange={(e) => {
                                    const next = [...data.items];
                                    next[idx] = {
                                        ...next[idx],
                                        question: e.target.value,
                                    };
                                    setData('items', next);
                                }}
                                placeholder="Pertanyaan..."
                                maxLength={200}
                                required
                            />
                            <textarea
                                rows={3}
                                value={item.answer}
                                onChange={(e) => {
                                    const next = [...data.items];
                                    next[idx] = {
                                        ...next[idx],
                                        answer: e.target.value,
                                    };
                                    setData('items', next);
                                }}
                                placeholder="Jawaban lengkap..."
                                maxLength={1000}
                                className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-2.5 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                                required
                            />
                        </div>
                    </div>
                ))}

                {flatErrors.items && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                        {flatErrors.items}
                    </p>
                )}
            </div>

            <SectionFormActions
                section="faq"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
        </form>
    );
}
