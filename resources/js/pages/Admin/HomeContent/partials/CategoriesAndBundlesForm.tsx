import { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { ArrowRight, FolderOpen, Layers } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import InputError from '@/components/input-error';
import type {
    HomeBundlesSectionContent,
    HomeCategoriesSectionContent,
} from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

const CATEGORY_SORT_LABELS: Record<string, { title: string; desc: string }> = {
    products_count_desc: {
        title: 'Produk Terbanyak Terlebih Dahulu (Disarankan)',
        desc: 'Menampilkan kategori dengan jumlah produk aktif paling banyak terlebih dahulu.',
    },
    name_asc: {
        title: 'Urutan Abjad (A–Z)',
        desc: 'Mengurutkan kategori berdasarkan nama dari A ke Z.',
    },
    latest: {
        title: 'Kategori Terbaru',
        desc: 'Menampilkan kategori yang paling baru dibuat terlebih dahulu.',
    },
};

export function CategoriesSectionForm({
    value,
    defaultValue,
    categorySortModes,
    activeProductCategoryCount,
}: {
    value: HomeCategoriesSectionContent;
    defaultValue: HomeCategoriesSectionContent;
    categorySortModes: string[];
    activeProductCategoryCount: number;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeCategoriesSectionContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/categories_section', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            <div className="space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Bagian Jelajahi Kategori Produk
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Menampilkan kartu kategori aktif yang memiliki
                            produk agar pengunjung langsung menuju jenis produk
                            yang dibutuhkan.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="cat_eyebrow">
                                Eyebrow Bagian (Opsional)
                            </Label>
                            <Input
                                id="cat_eyebrow"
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
                            <Label htmlFor="cat_title">Judul Bagian</Label>
                            <Input
                                id="cat_title"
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
                            <Label htmlFor="cat_subtitle">Subjudul</Label>
                            <Textarea
                                id="cat_subtitle"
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
                            <Label htmlFor="cat_view_all">
                                Label Tautan Katalog
                            </Label>
                            <Input
                                id="cat_view_all"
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
                            <Label htmlFor="cat_limit">
                                Maksimal Kartu Kategori (2–12)
                            </Label>
                            <Input
                                id="cat_limit"
                                type="number"
                                min={2}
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
                            <InputError message={flatErrors.limit} />
                        </div>

                        <div className="grid gap-2 md:col-span-2">
                            <Label htmlFor="cat_sort_by">Urutan Kategori</Label>
                            <NativeSelect
                                id="cat_sort_by"
                                value={data.sort_by}
                                onChange={(e) =>
                                    setData('sort_by', e.target.value as any)
                                }
                            >
                                {categorySortModes.map((mode) => (
                                    <option key={mode} value={mode}>
                                        {CATEGORY_SORT_LABELS[mode]?.title ||
                                            mode}
                                    </option>
                                ))}
                            </NativeSelect>
                            <p className="text-muted-foreground text-xs">
                                {CATEGORY_SORT_LABELS[data.sort_by]?.desc}
                            </p>
                            <InputError message={flatErrors.sort_by} />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-2">
                            <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.show_product_count)}
                                    onChange={(e) =>
                                        setData(
                                            'show_product_count',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="text-xs">
                                    <span className="text-foreground block font-medium">
                                        Tampilkan Jumlah Produk
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block">
                                        Menampilkan label jumlah produk aktif di
                                        tiap kartu kategori.
                                    </span>
                                </span>
                            </label>

                            <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                                <input
                                    type="checkbox"
                                    checked={Boolean(data.show_description)}
                                    onChange={(e) =>
                                        setData(
                                            'show_description',
                                            e.target.checked,
                                        )
                                    }
                                    className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                />
                                <span className="text-xs">
                                    <span className="text-foreground block font-medium">
                                        Tampilkan Deskripsi Singkat
                                    </span>
                                    <span className="text-muted-foreground mt-0.5 block">
                                        Menampilkan ringkasan teks kategori pada
                                        layar tablet dan desktop.
                                    </span>
                                </span>
                            </label>
                        </div>
                    </div>
                </section>
            </div>

            <aside className="space-y-6 lg:col-span-4">
                <SectionFormActions
                    section="categories_section"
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
                                Aktifkan Bagian Kategori
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Otomatis disembunyikan bila belum ada kategori
                                dengan produk aktif.
                            </span>
                        </span>
                    </label>
                </SectionFormActions>

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h3 className="text-foreground text-sm font-semibold">
                            Status Kategori Berproduk
                        </h3>
                    </div>
                    <div className="space-y-4">
                        <div className="border-border bg-muted/25 flex items-center gap-3 rounded-xl border p-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-[#ED2144] dark:text-[#F85A89]">
                                <FolderOpen className="size-5" />
                            </div>
                            <div>
                                <p className="text-foreground text-lg leading-tight font-bold">
                                    {activeProductCategoryCount} Kategori
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Aktif &amp; memiliki produk aktif
                                </p>
                            </div>
                        </div>

                        {activeProductCategoryCount === 0 && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                Bagian ini disembunyikan otomatis sampai minimal
                                1 kategori memiliki produk aktif.
                            </p>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href="/admin/categories">
                                Kelola Kategori &amp; Ikon
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}

export function BundlesSectionForm({
    value,
    defaultValue,
    availableBundleCount,
}: {
    value: HomeBundlesSectionContent;
    defaultValue: HomeBundlesSectionContent;
    availableBundleCount: number;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HomeBundlesSectionContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/bundles_section', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            <div className="space-y-6 lg:col-span-8">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Bagian Paket Bundle Hemat
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Menyorot paket bundling produk digital aktif di
                            halaman beranda untuk meningkatkan nilai transaksi.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="bundle_eyebrow">
                                Eyebrow Bagian (Opsional)
                            </Label>
                            <Input
                                id="bundle_eyebrow"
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
                            <Label htmlFor="bundle_title">Judul Bagian</Label>
                            <Input
                                id="bundle_title"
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
                            <Label htmlFor="bundle_subtitle">Subjudul</Label>
                            <Textarea
                                id="bundle_subtitle"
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
                            <Label htmlFor="bundle_view_all">
                                Label Tautan Semua Bundle
                            </Label>
                            <Input
                                id="bundle_view_all"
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
                            <Label htmlFor="bundle_limit">
                                Maksimal Bundle Ditampilkan (1–6)
                            </Label>
                            <Input
                                id="bundle_limit"
                                type="number"
                                min={1}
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

            <aside className="space-y-6 lg:col-span-4">
                <SectionFormActions
                    section="bundles_section"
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
                                Aktifkan Bagian Paket Bundle
                            </span>
                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                Otomatis disembunyikan bila belum ada paket
                                bundle yang memenuhi syarat tampil.
                            </span>
                        </span>
                    </label>
                </SectionFormActions>

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h3 className="text-foreground text-sm font-semibold">
                            Status Paket Bundle Tersedia
                        </h3>
                    </div>
                    <div className="space-y-4">
                        <div className="border-border bg-muted/25 flex items-center gap-3 rounded-xl border p-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                <Layers className="size-5" />
                            </div>
                            <div>
                                <p className="text-foreground text-lg leading-tight font-bold">
                                    {availableBundleCount} Paket Bundle
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Aktif dengan minimal 2 produk aktif
                                </p>
                            </div>
                        </div>

                        {availableBundleCount === 0 && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                Belum ada bundle yang siap tampil. Bagian ini
                                otomatis disembunyikan di beranda hingga Anda
                                membuat paket bundle aktif.
                            </p>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href="/admin/bundles">
                                Kelola Paket Bundle
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}
