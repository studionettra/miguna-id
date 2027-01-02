import { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { ArrowRight, FileText, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AppSelect } from '@/components/ui/app-select';
import InputError from '@/components/input-error';
import type {
    HomeArticlesSectionContent,
    HomeReviewsSectionContent,
} from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

export function ReviewsSectionForm({
    value,
    defaultValue,
    approvedReviewCount,
}: {
    value: HomeReviewsSectionContent;
    defaultValue: HomeReviewsSectionContent;
    approvedReviewCount: number;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeReviewsSectionContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/reviews_section', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            <div className="min-w-0 space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Bagian Ulasan Pembeli
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Menampilkan ulasan pembeli yang telah disetujui
                            sebagai bukti kualitas produk digital di halaman
                            beranda.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="reviews_eyebrow">
                                Label Kecil di Atas Judul
                            </Label>
                            <Input
                                id="reviews_eyebrow"
                                value={data.eyebrow ?? ''}
                                onChange={(e) =>
                                    setData('eyebrow', e.target.value)
                                }
                                placeholder="Kosongkan agar tampilan lebih ringkas"
                                maxLength={50}
                            />
                            <InputError message={flatErrors.eyebrow} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="reviews_title">Judul Bagian</Label>
                            <Input
                                id="reviews_title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                maxLength={100}
                                required
                            />
                            <InputError message={flatErrors.title} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="reviews_subtitle">Subjudul</Label>
                            <Textarea
                                id="reviews_subtitle"
                                rows={2}
                                maxLength={240}
                                value={data.subtitle}
                                onChange={(e) =>
                                    setData('subtitle', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.subtitle} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="reviews_limit">
                                Jumlah Ulasan Ditampilkan (3–6)
                            </Label>
                            <Input
                                id="reviews_limit"
                                type="number"
                                min={3}
                                max={6}
                                value={data.limit}
                                onChange={(e) =>
                                    setData(
                                        'limit',
                                        Number(e.target.value) || 3,
                                    )
                                }
                                required
                            />
                            <InputError message={flatErrors.limit} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="reviews_min_rating">
                                Rating Minimum
                            </Label>
                            <AppSelect
                                id="reviews_min_rating"
                                value={String(data.min_rating)}
                                onChange={(val) =>
                                    setData('min_rating', Number(val) || 4)
                                }
                                options={[
                                    { value: '5', label: 'Hanya Bintang 5' },
                                    { value: '4', label: 'Minimal Bintang 4' },
                                    { value: '3', label: 'Minimal Bintang 3' },
                                    {
                                        value: '1',
                                        label: 'Semua Rating (1–5)',
                                    },
                                ]}
                            />
                            <InputError message={flatErrors.min_rating} />
                        </div>

                        <div className="md:col-span-2">
                            <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.verified_only)}
                                    onChange={(e) =>
                                        setData(
                                            'verified_only',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="text-xs">
                                    <span className="text-foreground block font-medium">
                                        Hanya Tampilkan Pembeli Terverifikasi
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block">
                                        Memastikan ulasan yang tampil di beranda
                                        berasal dari transaksi yang sudah lunas.
                                    </span>
                                </span>
                            </label>
                        </div>
                    </div>
                </section>
            </div>

            <aside className="min-w-0 space-y-6 lg:col-span-4">
                <SectionFormActions
                    section="reviews_section"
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
                                Aktifkan Bagian Ulasan
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Otomatis disembunyikan bila belum ada ulasan
                                disetujui yang memenuhi filter.
                            </span>
                        </span>
                    </label>
                </SectionFormActions>

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h3 className="text-foreground text-sm font-semibold">
                            Status Ulasan Tersedia
                        </h3>
                    </div>
                    <div className="space-y-4">
                        <div className="border-border bg-muted/25 flex items-center gap-3 rounded-xl border p-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                <Star className="size-5 fill-amber-400 text-amber-500" />
                            </div>
                            <div>
                                <p className="text-foreground text-lg leading-tight font-bold">
                                    {approvedReviewCount} Ulasan
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Memenuhi filter saat ini di beranda
                                </p>
                            </div>
                        </div>

                        {approvedReviewCount === 0 && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                Belum ada ulasan disetujui yang sesuai kriteria.
                                Bagian ini disembunyikan otomatis sampai ada
                                ulasan masuk.
                            </p>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href="/admin/reviews">
                                Kelola Ulasan Pembeli
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}

export function ArticlesSectionForm({
    value,
    defaultValue,
    publishedArticleCount,
}: {
    value: HomeArticlesSectionContent;
    defaultValue: HomeArticlesSectionContent;
    publishedArticleCount: number;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeArticlesSectionContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/articles_section', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            <div className="min-w-0 space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Bagian Panduan &amp; Artikel Terbaru
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Menampilkan artikel panduan terbaru untuk edukasi
                            pengguna dan penguatan link internal SEO.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="articles_eyebrow">
                                Label Kecil di Atas Judul
                            </Label>
                            <Input
                                id="articles_eyebrow"
                                value={data.eyebrow ?? ''}
                                onChange={(e) =>
                                    setData('eyebrow', e.target.value)
                                }
                                placeholder="Kosongkan agar tampilan lebih ringkas"
                                maxLength={50}
                            />
                            <InputError message={flatErrors.eyebrow} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="articles_title">Judul Bagian</Label>
                            <Input
                                id="articles_title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                maxLength={100}
                                required
                            />
                            <InputError message={flatErrors.title} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="articles_subtitle">Subjudul</Label>
                            <Textarea
                                id="articles_subtitle"
                                rows={2}
                                maxLength={240}
                                value={data.subtitle}
                                onChange={(e) =>
                                    setData('subtitle', e.target.value)
                                }
                                required
                            />
                            <InputError message={flatErrors.subtitle} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="articles_view_all">
                                Label Link Semua Artikel
                            </Label>
                            <Input
                                id="articles_view_all"
                                value={data.view_all_label}
                                onChange={(e) =>
                                    setData('view_all_label', e.target.value)
                                }
                                maxLength={50}
                                required
                            />
                            <InputError message={flatErrors.view_all_label} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="articles_limit">
                                Jumlah Artikel Ditampilkan (3–6)
                            </Label>
                            <Input
                                id="articles_limit"
                                type="number"
                                min={3}
                                max={6}
                                value={data.limit}
                                onChange={(e) =>
                                    setData(
                                        'limit',
                                        Number(e.target.value) || 3,
                                    )
                                }
                                required
                            />
                            <InputError message={flatErrors.limit} />
                        </div>
                    </div>
                </section>
            </div>

            <aside className="min-w-0 space-y-6 lg:col-span-4">
                <SectionFormActions
                    section="articles_section"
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
                                Aktifkan Bagian Artikel
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Otomatis disembunyikan bila belum ada artikel
                                yang diterbitkan.
                            </span>
                        </span>
                    </label>
                </SectionFormActions>

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h3 className="text-foreground text-sm font-semibold">
                            Status Artikel Terbit
                        </h3>
                    </div>
                    <div className="space-y-4">
                        <div className="border-border bg-muted/25 flex items-center gap-3 rounded-xl border p-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-zinc-500/15 text-zinc-700 dark:text-zinc-300">
                                <FileText className="size-5" />
                            </div>
                            <div>
                                <p className="text-foreground text-lg leading-tight font-bold">
                                    {publishedArticleCount} Artikel
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Berstatus terbit dan siap tampil
                                </p>
                            </div>
                        </div>

                        {publishedArticleCount === 0 && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                Belum ada artikel terbit. Bagian ini
                                disembunyikan otomatis sampai ada artikel yang
                                dipublikasikan.
                            </p>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href="/admin/articles">
                                Kelola Artikel
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}
