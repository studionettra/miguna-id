import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    BookOpen,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    Copy,
    HelpCircle,
    Info,
    LifeBuoy,
    Lightbulb,
    MessageCircle,
    Printer,
    ShieldAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/theme-toggle';

interface GuidePayload {
    id: number;
    title: string;
    slug: string;
    subtitle: string | null;
    scope: string;
    estimated_minutes: number | null;
    version_label: string | null;
    footer_note: string | null;
    requirements: string[];
    intro_html: string;
    comparison_blocks: Array<{
        label: string;
        url: string;
        note: string;
        is_recommended: boolean;
    }>;
    steps: Array<{
        id: string;
        title: string;
        body_html: string;
        image_url: string | null;
        image_alt: string;
        code_blocks: Array<{
            label: string;
            content: string;
            hint: string;
            copyable: boolean;
        }>;
        key_values: Array<{
            key: string;
            value: string;
        }>;
        callouts: Array<{
            variant: 'info' | 'tip' | 'warning' | 'dialog';
            title: string;
            body_html: string;
            dialog_steps: string[];
        }>;
    }>;
    faqs: Array<{
        question: string;
        answer_html: string;
    }>;
}

export default function GuideShow({
    guide,
    productTitle,
    variationName,
    backUrl,
    backLabel,
    supportUrl,
    whatsappUrl,
    nextGuide,
    progressKey,
    isPreview = false,
}: {
    guide: GuidePayload;
    productTitle: string;
    variationName: string;
    backUrl: string;
    backLabel: string;
    supportUrl: string | null;
    whatsappUrl: string | null;
    nextGuide: { title: string; url: string } | null;
    progressKey: string;
    isPreview?: boolean;
}) {
    const storageKey = `miguna_guide_progress_${progressKey}`;
    const [completedIds, setCompletedIds] = useState<string[]>([]);
    const [copiedBlockKey, setCopiedBlockKey] = useState<string | null>(null);
    const [mobileTocOpen, setMobileTocOpen] = useState(false);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setCompletedIds(
                        parsed.filter(
                            (v): v is string => typeof v === 'string',
                        ),
                    );
                }
            }
        } catch {
            // Ignore localStorage access errors.
        }
    }, [storageKey]);

    const toggleStepComplete = (stepId: string) => {
        setCompletedIds((prev) => {
            const next = prev.includes(stepId)
                ? prev.filter((id) => id !== stepId)
                : [...prev, stepId];
            try {
                window.localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                // Ignore localStorage write errors.
            }
            return next;
        });
    };

    const copyText = (text: string, key: string) => {
        if (!navigator.clipboard?.writeText) return;
        void navigator.clipboard.writeText(text).then(() => {
            setCopiedBlockKey(key);
            toast.success('Berhasil disalin.');
            setTimeout(() => setCopiedBlockKey(null), 1800);
        });
    };

    const totalSteps = guide.steps.length;
    const completedCount = guide.steps.filter((s) =>
        completedIds.includes(s.id),
    ).length;
    const progressPercent =
        totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

    return (
        <div className="min-h-dvh overflow-x-clip bg-zinc-50 text-zinc-900 dark:bg-[#081007] dark:text-[#f4f7f3] print:bg-white print:text-black">
            <Head>
                <title>{`${guide.title} | Miguna`}</title>
                <meta name="robots" content="noindex, nofollow, noarchive" />
            </Head>

            {isPreview && (
                <div className="border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/60 dark:text-amber-200 print:hidden">
                    Mode Preview Admin — link dan kode lisensi di bawah ini
                    hanya data contoh.
                </div>
            )}

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-[#0d150c]/90 print:hidden">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link
                            href={backUrl}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-white/10 dark:bg-[#141c13] dark:text-zinc-200 dark:hover:bg-[#1e281d]"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span className="hidden sm:inline">
                                {backLabel}
                            </span>
                            <span className="sm:hidden">Kembali</span>
                        </Link>
                        <div className="hidden min-w-0 items-center gap-2 text-xs text-zinc-500 md:flex dark:text-[#a1ae9e]">
                            <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                                {productTitle}
                            </span>
                            <span>/</span>
                            <span className="truncate">{variationName}</span>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <ThemeToggle />
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ED2144] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#d61a3b]"
                        >
                            <Printer className="size-3.5" />
                            <span>Cetak / PDF</span>
                        </button>
                    </div>
                </div>

                {/* Progress Strip */}
                {totalSteps > 0 && (
                    <div className="h-0.5 w-full bg-zinc-200/70 dark:bg-white/10">
                        <div
                            className="h-full bg-[#ED2144] transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                )}
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10 print:max-w-none print:px-0 print:py-0">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start print:block">
                    {/* Left Sticky TOC Sidebar */}
                    <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-span-4 xl:col-span-3 print:hidden">
                        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-[#141c13]">
                            <button
                                type="button"
                                onClick={() =>
                                    setMobileTocOpen((prev) => !prev)
                                }
                                aria-expanded={mobileTocOpen}
                                className="flex w-full cursor-pointer items-center justify-between gap-2 lg:pointer-events-none lg:cursor-default"
                            >
                                <span className="text-xs font-bold tracking-wider text-zinc-500 uppercase dark:text-[#a1ae9e]">
                                    Daftar Langkah
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-[#ED2144] tabular-nums dark:text-[#F85A89]">
                                        {completedCount}/{totalSteps}
                                    </span>
                                    <ChevronDown
                                        className={`size-4 text-zinc-400 transition-transform lg:hidden ${mobileTocOpen ? 'rotate-180' : ''}`}
                                    />
                                </span>
                            </button>
                            <nav
                                className={`${mobileTocOpen ? 'mt-3 block' : 'hidden'} space-y-1 lg:mt-3 lg:block`}
                            >
                                {guide.steps.map((step, idx) => {
                                    const isDone = completedIds.includes(
                                        step.id,
                                    );
                                    return (
                                        <a
                                            key={step.id}
                                            href={`#${step.id}`}
                                            onClick={() =>
                                                setMobileTocOpen(false)
                                            }
                                            className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-colors hover:bg-zinc-100 dark:hover:bg-[#1e281d]"
                                        >
                                            <span
                                                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                                    isDone
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-zinc-100 text-zinc-600 dark:bg-[#1e281d] dark:text-zinc-300'
                                                }`}
                                            >
                                                {isDone ? (
                                                    <Check className="size-3" />
                                                ) : (
                                                    idx + 1
                                                )}
                                            </span>
                                            <span
                                                className={`leading-snug ${
                                                    isDone
                                                        ? 'text-zinc-500 line-through dark:text-zinc-500'
                                                        : 'font-medium text-zinc-800 dark:text-zinc-200'
                                                }`}
                                            >
                                                {step.title}
                                            </span>
                                        </a>
                                    );
                                })}
                            </nav>
                        </div>

                        {guide.requirements.length > 0 && (
                            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141c13]">
                                <h2 className="mb-3 text-xs font-bold tracking-wider text-zinc-500 uppercase dark:text-[#a1ae9e]">
                                    Yang Perlu Disiapkan
                                </h2>
                                <ul className="space-y-2 text-xs text-zinc-700 dark:text-zinc-300">
                                    {guide.requirements.map((req, idx) => (
                                        <li
                                            key={idx}
                                            className="flex items-start gap-2"
                                        >
                                            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                            <span>{req}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {(supportUrl || whatsappUrl) && (
                            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141c13]">
                                <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                                    Butuh Bantuan?
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                    Jika ada langkah yang membingungkan, tim
                                    kami siap membantu Anda.
                                </p>
                                <div className="mt-3 space-y-2">
                                    {supportUrl && (
                                        <Link
                                            href={supportUrl}
                                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#313A2E] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007]"
                                        >
                                            <LifeBuoy className="size-3.5" />
                                            Buka Tiket Bantuan
                                        </Link>
                                    )}
                                    {whatsappUrl && (
                                        <a
                                            href={whatsappUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        >
                                            <MessageCircle className="size-3.5" />
                                            Tanya via WhatsApp
                                        </a>
                                    )}
                                </div>
                            </div>
                        )}
                    </aside>

                    {/* Main Document Column */}
                    <article className="min-w-0 space-y-6 lg:col-span-8 xl:col-span-9 print:space-y-5">
                        {/* Document Header */}
                        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs sm:p-8 dark:border-white/10 dark:bg-[#141c13] print:rounded-none print:border-0 print:border-b print:border-zinc-300 print:px-0 print:pt-0 print:pb-5 print:shadow-none">
                            <div className="mb-4 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                    <BookOpen className="size-3.5" />
                                    Panduan Resmi Miguna
                                </span>
                                {guide.version_label && (
                                    <span className="rounded-full bg-zinc-100 px-2.5 py-1 font-mono text-xs font-medium text-zinc-700 dark:bg-[#1e281d] dark:text-zinc-300">
                                        {guide.version_label}
                                    </span>
                                )}
                                {guide.estimated_minutes && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:bg-[#1e281d] dark:text-zinc-300">
                                        <Clock className="size-3.5" />±
                                        {guide.estimated_minutes} menit
                                    </span>
                                )}
                            </div>

                            <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-white print:text-black">
                                {guide.title}
                            </h1>
                            {guide.subtitle && (
                                <p className="mt-2 text-sm text-zinc-600 sm:text-base dark:text-[#a1ae9e] print:text-zinc-700">
                                    {guide.subtitle}
                                </p>
                            )}

                            {guide.intro_html && (
                                <div
                                    className="prose prose-sm prose-zinc dark:prose-invert mt-5 max-w-none border-t border-zinc-200/80 pt-5 dark:border-white/10"
                                    dangerouslySetInnerHTML={{
                                        __html: guide.intro_html,
                                    }}
                                />
                            )}

                            {guide.comparison_blocks.length > 0 && (
                                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {guide.comparison_blocks.map(
                                        (comp, idx) => (
                                            <div
                                                key={idx}
                                                className={`rounded-2xl border p-4 ${
                                                    comp.is_recommended
                                                        ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                                                        : 'border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-[#1e281d]'
                                                }`}
                                            >
                                                <span
                                                    className={`text-[11px] font-bold tracking-wider uppercase ${
                                                        comp.is_recommended
                                                            ? 'text-emerald-700 dark:text-emerald-400'
                                                            : 'text-zinc-500 dark:text-[#a1ae9e]'
                                                    }`}
                                                >
                                                    {comp.label}
                                                </span>
                                                <code className="mt-1.5 block font-mono text-xs font-semibold break-all text-zinc-900 dark:text-white">
                                                    {comp.url}
                                                </code>
                                                {comp.note && (
                                                    <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                                                        {comp.note}
                                                    </p>
                                                )}
                                            </div>
                                        ),
                                    )}
                                </div>
                            )}
                        </section>

                        {/* Steps */}
                        <div className="space-y-5 print:space-y-4">
                            {guide.steps.map((step, idx) => {
                                const isDone = completedIds.includes(step.id);
                                return (
                                    <section
                                        key={step.id}
                                        id={step.id}
                                        className={`scroll-mt-24 rounded-3xl border bg-white p-6 shadow-2xs transition-colors sm:p-7 dark:bg-[#141c13] print:break-inside-avoid print:rounded-xl print:border-zinc-300 print:p-5 print:shadow-none ${
                                            isDone
                                                ? 'border-emerald-300/80 dark:border-emerald-800/60'
                                                : 'border-zinc-200 dark:border-white/10'
                                        }`}
                                    >
                                        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                                            <div className="flex items-start gap-3.5">
                                                <div
                                                    className={`flex size-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${
                                                        isDone
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'bg-rose-50 text-[#ED2144] dark:bg-rose-950/50 dark:text-[#F85A89]'
                                                    }`}
                                                >
                                                    {String(idx + 1).padStart(
                                                        2,
                                                        '0',
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase dark:text-[#a1ae9e]">
                                                        Langkah {idx + 1} dari{' '}
                                                        {totalSteps}
                                                    </p>
                                                    <h2 className="mt-0.5 text-lg font-bold text-zinc-900 sm:text-xl dark:text-white print:text-black">
                                                        {step.title}
                                                    </h2>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleStepComplete(step.id)
                                                }
                                                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors print:hidden ${
                                                    isDone
                                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                        : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-white/10 dark:bg-[#1e281d] dark:text-zinc-300'
                                                }`}
                                            >
                                                <Check className="size-3.5" />
                                                {isDone
                                                    ? 'Selesai'
                                                    : 'Tandai Selesai'}
                                            </button>
                                        </div>

                                        <div className="space-y-4 sm:pl-[54px] print:pl-0">
                                            {step.body_html && (
                                                <div
                                                    className="prose prose-sm prose-zinc dark:prose-invert max-w-none leading-relaxed"
                                                    dangerouslySetInnerHTML={{
                                                        __html: step.body_html,
                                                    }}
                                                />
                                            )}

                                            {step.image_url && (
                                                <figure className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-[#0d150c]">
                                                    <img
                                                        src={step.image_url}
                                                        alt={
                                                            step.image_alt ||
                                                            step.title
                                                        }
                                                        className="max-h-[460px] w-full object-contain"
                                                    />
                                                    {step.image_alt && (
                                                        <figcaption className="border-t border-zinc-200 px-3 py-2 text-center text-xs text-zinc-500 dark:border-white/10 dark:text-[#a1ae9e]">
                                                            {step.image_alt}
                                                        </figcaption>
                                                    )}
                                                </figure>
                                            )}

                                            {step.code_blocks.map(
                                                (block, bIdx) => {
                                                    const copyKey = `${step.id}-code-${bIdx}`;
                                                    return (
                                                        <div
                                                            key={bIdx}
                                                            className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-[#0b130a]"
                                                        >
                                                            {(block.label ||
                                                                block.hint) && (
                                                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2 text-[11px] dark:border-white/10">
                                                                    <span className="font-semibold tracking-wider text-zinc-500 uppercase dark:text-[#a1ae9e]">
                                                                        {
                                                                            block.label
                                                                        }
                                                                    </span>
                                                                    {block.hint && (
                                                                        <span className="font-medium text-[#ED2144] dark:text-[#F85A89]">
                                                                            {
                                                                                block.hint
                                                                            }
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                                                <code className="min-w-0 font-mono text-xs break-all text-zinc-900 dark:text-zinc-100">
                                                                    {
                                                                        block.content
                                                                    }
                                                                </code>
                                                                {block.copyable && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            copyText(
                                                                                block.content,
                                                                                copyKey,
                                                                            )
                                                                        }
                                                                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-white/10 dark:bg-[#1e281d] dark:text-zinc-200 print:hidden"
                                                                    >
                                                                        {copiedBlockKey ===
                                                                        copyKey ? (
                                                                            <>
                                                                                <Check className="size-3.5 text-emerald-600" />
                                                                                Tersalin
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <Copy className="size-3.5" />
                                                                                Salin
                                                                            </>
                                                                        )}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                },
                                            )}

                                            {step.key_values.length > 0 && (
                                                <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-white/10">
                                                    <table className="w-full text-left text-xs">
                                                        <tbody className="divide-y divide-zinc-200 dark:divide-white/10">
                                                            {step.key_values.map(
                                                                (row, rIdx) => (
                                                                    <tr
                                                                        key={
                                                                            rIdx
                                                                        }
                                                                        className="bg-zinc-50/70 dark:bg-[#1e281d]/60"
                                                                    >
                                                                        <th className="w-2/5 px-4 py-2.5 font-semibold break-words text-zinc-700 dark:text-zinc-300">
                                                                            {
                                                                                row.key
                                                                            }
                                                                        </th>
                                                                        <td className="px-4 py-2.5 font-mono font-semibold break-all text-zinc-900 dark:text-white">
                                                                            {
                                                                                row.value
                                                                            }
                                                                        </td>
                                                                    </tr>
                                                                ),
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}

                                            {step.callouts.map(
                                                (callout, cIdx) => {
                                                    const styleMap = {
                                                        info: {
                                                            box: 'border-blue-200 bg-blue-50/70 text-blue-950 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100',
                                                            icon: (
                                                                <Info className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
                                                            ),
                                                        },
                                                        tip: {
                                                            box: 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100',
                                                            icon: (
                                                                <Lightbulb className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                                            ),
                                                        },
                                                        warning: {
                                                            box: 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100',
                                                            icon: (
                                                                <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                                            ),
                                                        },
                                                        dialog: {
                                                            box: 'border-zinc-300 bg-zinc-50 text-zinc-900 dark:border-white/15 dark:bg-[#1e281d] dark:text-zinc-100',
                                                            icon: (
                                                                <ShieldAlert className="size-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                                            ),
                                                        },
                                                    }[callout.variant];

                                                    return (
                                                        <div
                                                            key={cIdx}
                                                            className={`rounded-2xl border p-4 text-xs leading-relaxed ${styleMap.box}`}
                                                        >
                                                            {callout.title && (
                                                                <div className="mb-1.5 flex items-center gap-2 font-bold">
                                                                    {
                                                                        styleMap.icon
                                                                    }
                                                                    <span>
                                                                        {
                                                                            callout.title
                                                                        }
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {callout.dialog_steps &&
                                                                callout
                                                                    .dialog_steps
                                                                    .length >
                                                                    0 && (
                                                                    <ol className="my-2.5 space-y-2">
                                                                        {callout.dialog_steps.map(
                                                                            (
                                                                                ds,
                                                                                di,
                                                                            ) => (
                                                                                <li
                                                                                    key={
                                                                                        di
                                                                                    }
                                                                                    className="flex items-start gap-2.5"
                                                                                >
                                                                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#313A2E] text-[10px] font-bold text-white dark:bg-[#f4f7f3] dark:text-[#081007]">
                                                                                        {di +
                                                                                            1}
                                                                                    </span>
                                                                                    <span
                                                                                        className="prose prose-xs dark:prose-invert max-w-none"
                                                                                        dangerouslySetInnerHTML={{
                                                                                            __html: ds,
                                                                                        }}
                                                                                    />
                                                                                </li>
                                                                            ),
                                                                        )}
                                                                    </ol>
                                                                )}
                                                            {callout.body_html && (
                                                                <div
                                                                    className="prose prose-xs dark:prose-invert max-w-none"
                                                                    dangerouslySetInnerHTML={{
                                                                        __html: callout.body_html,
                                                                    }}
                                                                />
                                                            )}
                                                        </div>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </section>
                                );
                            })}
                        </div>

                        {/* FAQ */}
                        {guide.faqs.length > 0 && (
                            <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs sm:p-7 dark:border-white/10 dark:bg-[#141c13] print:break-inside-avoid print:rounded-xl print:border-zinc-300 print:shadow-none">
                                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-white print:text-black">
                                    <HelpCircle className="size-4 text-[#ED2144] dark:text-[#F85A89]" />
                                    Pertanyaan Umum
                                </h2>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {guide.faqs.map((faq, idx) => (
                                        <div
                                            key={idx}
                                            className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/10 dark:bg-[#1e281d]/60"
                                        >
                                            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                {faq.question}
                                            </h3>
                                            <div
                                                className="prose prose-xs prose-zinc dark:prose-invert mt-1.5 max-w-none text-zinc-600 dark:text-zinc-300"
                                                dangerouslySetInnerHTML={{
                                                    __html: faq.answer_html,
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Next Guide CTA */}
                        {nextGuide && (
                            <Link
                                href={nextGuide.url}
                                className="group flex items-center justify-between gap-4 rounded-3xl border border-[#ED2144]/30 bg-rose-50/60 p-5 transition-colors hover:bg-rose-50 dark:border-[#F85A89]/30 dark:bg-rose-950/20 dark:hover:bg-rose-950/30 print:hidden"
                            >
                                <div>
                                    <p className="text-[11px] font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                        Langkah Berikutnya
                                    </p>
                                    <p className="mt-0.5 text-base font-bold text-zinc-900 dark:text-white">
                                        {nextGuide.title}
                                    </p>
                                </div>
                                <ArrowRight className="size-5 shrink-0 text-[#ED2144] transition-transform group-hover:translate-x-1 dark:text-[#F85A89]" />
                            </Link>
                        )}

                        {/* Document Footer */}
                        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-white/10 dark:text-[#a1ae9e]">
                            <span>
                                {guide.title}
                                {guide.version_label
                                    ? ` · ${guide.version_label}`
                                    : ''}
                            </span>
                            <span>{guide.footer_note || 'Miguna'}</span>
                        </footer>
                    </article>
                </div>
            </main>
        </div>
    );
}
