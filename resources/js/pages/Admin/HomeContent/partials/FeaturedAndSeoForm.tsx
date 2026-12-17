import { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
        <form onSubmit={submit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                <div className="flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    <span>
                        Saat ini terdapat{' '}
                        <strong>{featuredProductCount}</strong> produk aktif
                        yang ditandai sebagai Produk Unggulan.
                    </span>
                </div>
                <Link
                    href="/admin/products?status=featured"
                    className="text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                >
                    Kelola Produk Unggulan &rarr;
                </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-1.5">
                    <Label>Eyebrow Section</Label>
                    <Input
                        value={data.eyebrow}
                        onChange={(e) => setData('eyebrow', e.target.value)}
                        maxLength={50}
                        required
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label>Judul Section</Label>
                    <Input
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        maxLength={80}
                        required
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label>Subjudul</Label>
                    <Input
                        value={data.subtitle}
                        onChange={(e) => setData('subtitle', e.target.value)}
                        maxLength={200}
                        required
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label>Label Link Katalog</Label>
                    <Input
                        value={data.view_all_label}
                        onChange={(e) =>
                            setData('view_all_label', e.target.value)
                        }
                        maxLength={50}
                        required
                    />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="selection_mode">
                        Mode Pemilihan Produk
                    </Label>
                    <select
                        id="selection_mode"
                        value={data.selection_mode}
                        onChange={(e) =>
                            setData('selection_mode', e.target.value as any)
                        }
                        className="border-border bg-card text-card-foreground rounded-md border px-3 py-2 text-sm"
                    >
                        {selectionModes.map((mode) => (
                            <option key={mode} value={mode}>
                                {MODE_LABELS[mode]?.title || mode}
                            </option>
                        ))}
                    </select>
                    <p className="text-muted-foreground text-xs">
                        {MODE_LABELS[data.selection_mode]?.desc}
                    </p>
                </div>

                <div className="grid gap-1.5">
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
                            setData('limit', Number(e.target.value) || 6)
                        }
                        required
                    />
                    {flatErrors.limit && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                            {flatErrors.limit}
                        </p>
                    )}
                </div>
            </div>

            <SectionFormActions
                section="featured_section"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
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

    return (
        <form onSubmit={submit} className="space-y-6">
            <div>
                <h3 className="text-foreground text-base font-semibold">
                    Metadata &amp; SEO Halaman Beranda
                </h3>
                <p className="text-muted-foreground text-xs">
                    Mengatur judul tab browser serta meta description dan Open
                    Graph untuk mesin pencari.
                </p>
            </div>

            <div className="grid gap-4">
                <div className="grid gap-1.5">
                    <Label htmlFor="seo_page_title">
                        Judul Tab Halaman (Inertia Head)
                    </Label>
                    <Input
                        id="seo_page_title"
                        value={data.page_title}
                        onChange={(e) => setData('page_title', e.target.value)}
                        maxLength={120}
                        required
                    />
                    {flatErrors.page_title && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                            {flatErrors.page_title}
                        </p>
                    )}
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="seo_meta_title">
                        Meta Title / Open Graph Title
                    </Label>
                    <Input
                        id="seo_meta_title"
                        value={data.meta_title}
                        onChange={(e) => setData('meta_title', e.target.value)}
                        maxLength={160}
                        required
                    />
                    {flatErrors.meta_title && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                            {flatErrors.meta_title}
                        </p>
                    )}
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="seo_meta_description">
                        Meta Description
                    </Label>
                    <textarea
                        id="seo_meta_description"
                        rows={3}
                        maxLength={320}
                        value={data.meta_description}
                        onChange={(e) =>
                            setData('meta_description', e.target.value)
                        }
                        className="bg-card text-card-foreground dark:text-foreground w-full rounded-md border border-zinc-300 p-3 text-sm shadow-xs focus:border-[#ED2144] focus:outline-none dark:border-zinc-700"
                        required
                    />
                    {flatErrors.meta_description && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                            {flatErrors.meta_description}
                        </p>
                    )}
                </div>
            </div>

            <SectionFormActions
                section="seo"
                processing={processing}
                onResetSuccess={() => setData(defaultValue)}
            />
        </form>
    );
}
