import { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { ArrowRight, Globe, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import InputError from '@/components/input-error';
import type {
    HomeFeaturedSectionContent,
    HomeSeoContent,
} from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

const MODE_LABELS: Record<string, { title: string; desc: string }> = {
    featured_first: {
        title: 'Produk Unggulan Terlebih Dahulu (Disarankan)',
        desc: 'Menampilkan produk bertanda Unggulan sesuai urutan, lalu melengkapi sisa slot dengan produk aktif terbaru.',
    },
    featured_only: {
        title: 'Hanya Produk Unggulan',
        desc: 'Hanya menampilkan produk aktif yang ditandai sebagai Produk Unggulan.',
    },
    latest: {
        title: 'Produk Aktif Terbaru',
        desc: 'Mengabaikan tanda unggulan dan selalu menampilkan produk yang paling baru ditambahkan.',
    },
};

export function FeaturedSectionForm({
    value,
    defaultValue,
    selectionModes,
    featuredProductCount,
}: {
    value: HomeFeaturedSectionContent;
    defaultValue: HomeFeaturedSectionContent;
    selectionModes: string[];
    featuredProductCount: number;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeFeaturedSectionContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/featured_section', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                {/* Card 1: Teks Bagian Produk Unggulan */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Teks Bagian Produk Unggulan
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur judul, subjudul, dan teks tautan katalog untuk
                            bagian produk pilihan di beranda.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="featured_eyebrow">
                                Eyebrow Bagian
                            </Label>
                            <Input
                                id="featured_eyebrow"
                                value={data.eyebrow}
                                onChange={(e) =>
                                    setData('eyebrow', e.target.value)
                                }
                                maxLength={50}
                                required
                            />
                            <InputError message={flatErrors.eyebrow} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="featured_title">Judul Bagian</Label>
                            <Input
                                id="featured_title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                maxLength={80}
                                required
                            />
                            <InputError message={flatErrors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="featured_subtitle">Subjudul</Label>
                            <Input
                                id="featured_subtitle"
                                value={data.subtitle}
                                onChange={(e) =>
                                    setData('subtitle', e.target.value)
                                }
                                maxLength={200}
                                required
                            />
                            <InputError message={flatErrors.subtitle} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="featured_view_all_label">
                                Label Tautan Katalog
                            </Label>
                            <Input
                                id="featured_view_all_label"
                                value={data.view_all_label}
                                onChange={(e) =>
                                    setData('view_all_label', e.target.value)
                                }
                                maxLength={50}
                                required
                            />
                            <InputError message={flatErrors.view_all_label} />
                        </div>
                    </div>
                </section>

                {/* Card 2: Aturan Pemilihan Produk */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Aturan Pemilihan Produk
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Tentukan cara produk dipilih dari katalog serta
                            jumlah kartu yang ditampilkan.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="selection_mode">
                                Mode Pemilihan Produk
                            </Label>
                            <NativeSelect
                                id="selection_mode"
                                value={data.selection_mode}
                                onChange={(e) =>
                                    setData(
                                        'selection_mode',
                                        e.target.value as any,
                                    )
                                }
                            >
                                {selectionModes.map((mode) => (
                                    <option key={mode} value={mode}>
                                        {MODE_LABELS[mode]?.title || mode}
                                    </option>
                                ))}
                            </NativeSelect>
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                {MODE_LABELS[data.selection_mode]?.desc}
                            </p>
                            <InputError message={flatErrors.selection_mode} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="featured_limit">
                                Jumlah Produk Ditampilkan (3–12)
                            </Label>
                            <Input
                                id="featured_limit"
                                type="number"
                                min={3}
                                max={12}
                                value={data.limit}
                                onChange={(e) =>
                                    setData(
                                        'limit',
                                        Number(e.target.value) || 6,
                                    )
                                }
                                required
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Disarankan kelipatan 3 (misalnya 6 atau 9) agar
                                baris grid terlihat seimbang.
                            </p>
                            <InputError message={flatErrors.limit} />
                        </div>
                    </div>
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="featured_section"
                    processing={processing}
                    onResetSuccess={() => setData(defaultValue)}
                />

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Ringkasan Katalog Unggulan
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Status produk aktif yang saat ini ditandai sebagai
                            unggulan.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="border-border bg-muted/25 flex items-center gap-3 rounded-xl border p-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                <Star className="size-5 fill-amber-400 text-amber-500" />
                            </div>
                            <div>
                                <p className="text-foreground text-lg leading-tight font-bold">
                                    {featuredProductCount} Produk
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Aktif &amp; bertanda Produk Unggulan
                                </p>
                            </div>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href="/admin/products?status=featured">
                                Kelola Produk Unggulan
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}

export function SeoSectionForm({
    value,
    defaultValue,
}: {
    value: HomeSeoContent;
    defaultValue: HomeSeoContent;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeSeoContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/seo', { preserveScroll: true });
    };

    const previewTitle =
        data.meta_title.trim() || data.page_title.trim() || 'Miguna.id';
    const previewDesc =
        data.meta_description.trim() ||
        'Tambahkan meta description agar ringkasan halaman beranda tampil informatif di hasil pencarian.';

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Metadata &amp; SEO Halaman Beranda
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Mengatur judul tab browser serta meta description
                            dan Open Graph untuk mesin pencari.
                        </p>
                    </div>

                    <div className="space-y-5">
                        <div className="grid gap-2">
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="seo_page_title">
                                    Judul Tab Halaman (Inertia Head)
                                </Label>
                                <span className="text-muted-foreground text-xs tabular-nums">
                                    {data.page_title.length}/120
                                </span>
                            </div>
                            <Input
                                id="seo_page_title"
                                value={data.page_title}
                                onChange={(e) =>
                                    setData('page_title', e.target.value)
                                }
                                maxLength={120}
                                required
                            />
                            <InputError message={flatErrors.page_title} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="seo_meta_title">
                                    Meta Title / Open Graph Title
                                </Label>
                                <span
                                    className={`text-xs tabular-nums ${
                                        data.meta_title.length > 65
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    {data.meta_title.length}/160 (ideal 50–60)
                                </span>
                            </div>
                            <Input
                                id="seo_meta_title"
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
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="seo_meta_description">
                                    Meta Description
                                </Label>
                                <span
                                    className={`text-xs tabular-nums ${
                                        data.meta_description.length > 165
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    {data.meta_description.length}/320 (ideal
                                    140–160)
                                </span>
                            </div>
                            <Textarea
                                id="seo_meta_description"
                                rows={4}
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
                <SectionFormActions
                    section="seo"
                    processing={processing}
                    onResetSuccess={() => setData(defaultValue)}
                />

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Pratinjau Hasil Pencarian (SERP)
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Simulasi tampilan beranda pada mesin pencari Google.
                        </p>
                    </div>

                    <div className="border-border bg-muted/25 space-y-1.5 rounded-xl border p-4">
                        <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                            <Globe className="size-3.5 shrink-0" />
                            <span className="truncate">https://miguna.id</span>
                        </div>
                        <p className="line-clamp-2 text-sm leading-snug font-semibold text-blue-700 dark:text-blue-400">
                            {previewTitle}
                        </p>
                        <p className="text-muted-foreground line-clamp-3 text-xs leading-relaxed">
                            {previewDesc}
                        </p>
                    </div>
                </section>
            </aside>
        </form>
    );
}
