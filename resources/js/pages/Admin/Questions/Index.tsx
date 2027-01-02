import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    MessageSquareReply,
    Trash2,
    XCircle,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AdminPagination } from '@/components/admin-pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

type QuestionStats = {
    total: number;
    unanswered: number;
    answered: number;
    published: number;
    avg_answer_hours: number | null;
};

export default function AdminQuestionsIndex({
    questions,
    questionStats,
    filters,
}: {
    questions: any;
    questionStats?: QuestionStats;
    filters: { status?: string };
}) {
    const [answeringId, setAnsweringId] = useState<number | null>(null);
    const [answerDraft, setAnswerDraft] = useState('');
    const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const submitAnswer = (id: number) => {
        if (!answerDraft.trim()) return;
        router.patch(
            `/admin/questions/${id}/answer`,
            { answer: answerDraft },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setAnsweringId(null);
                    setAnswerDraft('');
                },
            },
        );
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Tanya Jawab Produk', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Tanya Jawab Produk | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Tanya Jawab Produk"
                    description="Jawab pertanyaan calon pembeli. Pertanyaan otomatis tayang setelah dijawab."
                />

                {questionStats && (
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Total Pertanyaan
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {questionStats.total}
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Belum Dijawab
                            </p>
                            <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
                                {questionStats.unanswered}
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Sudah Tayang
                            </p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {questionStats.published}
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Rata-rata Waktu Jawab
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {questionStats.avg_answer_hours !== null
                                    ? `${questionStats.avg_answer_hours} jam`
                                    : '-'}
                            </p>
                        </div>
                    </div>
                )}

                <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto">
                    {[
                        { value: '', label: 'Semua' },
                        { value: 'unanswered', label: 'Belum Dijawab' },
                        { value: 'answered', label: 'Sudah Dijawab' },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            onClick={() =>
                                router.get(
                                    '/admin/questions',
                                    { status: tab.value || undefined },
                                    { preserveState: true },
                                )
                            }
                            className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                (filters.status || '') === tab.value
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                    <div className="divide-border divide-y">
                        {questions.data.length === 0 ? (
                            <div className="text-muted-foreground p-12 text-center text-sm">
                                Belum ada pertanyaan produk.
                            </div>
                        ) : (
                            questions.data.map((q: any) => (
                                <div key={q.id} className="space-y-3 p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {q.asker_name}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    &middot;
                                                </span>
                                                {q.product && (
                                                    <Link
                                                        href={`/products/${q.product.slug}`}
                                                        className="text-primary break-words hover:underline"
                                                    >
                                                        {q.product.title}
                                                    </Link>
                                                )}
                                            </div>
                                            <p className="mt-1 text-sm break-words text-zinc-800 dark:text-zinc-200">
                                                {q.question}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.patch(
                                                        `/admin/questions/${q.id}/toggle`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                                                    q.is_published
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                {q.is_published ? (
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                ) : (
                                                    <XCircle className="h-3.5 w-3.5" />
                                                )}
                                                {q.is_published
                                                    ? 'Tayang'
                                                    : 'Tersembunyi'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAnsweringId(q.id);
                                                    setAnswerDraft(
                                                        q.answer || '',
                                                    );
                                                }}
                                                className="text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer rounded-lg p-1.5 transition-colors"
                                                title="Jawab Pertanyaan"
                                            >
                                                <MessageSquareReply className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPendingDeleteId(q.id)
                                                }
                                                className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                                title="Hapus Pertanyaan"
                                                aria-label="Hapus Pertanyaan"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {q.answer && answeringId !== q.id && (
                                        <div className="border-border bg-muted/40 text-foreground/90 rounded-xl border p-3 text-xs break-words">
                                            <span className="text-foreground font-semibold">
                                                Jawaban Admin:{' '}
                                            </span>
                                            {q.answer}
                                        </div>
                                    )}

                                    {answeringId === q.id && (
                                        <div className="space-y-2">
                                            <textarea
                                                rows={3}
                                                value={answerDraft}
                                                onChange={(e) =>
                                                    setAnswerDraft(
                                                        e.target.value,
                                                    )
                                                }
                                                aria-label="Jawaban admin"
                                                placeholder="Tulis jawaban resmi..."
                                                className="border-input bg-background text-foreground w-full rounded-xl border p-3 text-base sm:text-xs"
                                            />
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        submitAnswer(q.id)
                                                    }
                                                    className="bg-primary text-primary-foreground cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold"
                                                >
                                                    Simpan &amp; Tayangkan
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setAnsweringId(null)
                                                    }
                                                    className="border-border text-muted-foreground cursor-pointer rounded-lg border px-3 py-1.5 text-xs"
                                                >
                                                    Batal
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                    {questions.links && questions.links.length > 3 && (
                        <div className="border-border border-t px-5 py-3">
                            <AdminPagination links={questions.links} />
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={pendingDeleteId !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDeleteId(null);
                }}
                title="Hapus Pertanyaan?"
                description="Pertanyaan ini beserta jawabannya akan dihapus permanen."
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={() => {
                    if (pendingDeleteId === null) return;
                    router.delete(`/admin/questions/${pendingDeleteId}`, {
                        preserveScroll: true,
                        onStart: () => setDeleting(true),
                        onFinish: () => {
                            setDeleting(false);
                            setPendingDeleteId(null);
                        },
                    });
                }}
            />
        </AdminLayout>
    );
}
