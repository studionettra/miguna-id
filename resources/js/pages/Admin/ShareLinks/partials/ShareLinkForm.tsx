import { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { AlertTriangle, Check, Copy, Link2, Save } from 'lucide-react';
import InputError from '@/components/input-error';
import {
    AsyncCombobox,
    type AsyncComboboxOption,
    type AsyncComboboxResult,
} from '@/components/ui/async-combobox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { targets as shareLinkTargets } from '@/routes/admin/share-links';

export type ShareLinkOptionItem = {
    id: number;
    title: string;
    slug: string;
    is_available?: boolean;
};

export type ShareLinkFormOptions = {
    platforms: Record<string, string>;
    platform_placements: Record<string, Record<string, string>>;
    target_types: Record<string, string>;
};

export type ShareLinkEditable = {
    id: number;
    code: string;
    short_url: string;
    name: string;
    target_type: string;
    target_id: number | null;
    target_url: string;
    platform: string;
    placement: string;
    promo_name: string | null;
    is_active: boolean;
};

type Prefill = {
    target_type: string;
    target_id: number | null;
};

type Props = {
    mode: 'create' | 'edit';
    shareLink?: ShareLinkEditable;
    options: ShareLinkFormOptions;
    prefill?: Prefill | null;
    selectedTarget?: ShareLinkOptionItem | null;
    baseGoUrl: string;
};

function slugifyCodePreview(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
}

function firstPlacementFor(
    platformPlacements: Record<string, Record<string, string>>,
    platform: string,
): string {
    const entries = Object.keys(platformPlacements[platform] ?? {});

    return entries[0] ?? 'other';
}

export function ShareLinkForm({
    mode,
    shareLink,
    options,
    prefill,
    selectedTarget,
    baseGoUrl,
}: Props) {
    const [copied, setCopied] = useState(false);
    const [selectedTargetItem, setSelectedTargetItem] =
        useState<ShareLinkOptionItem | null>(selectedTarget ?? null);

    const initialPlatform = shareLink?.platform ?? 'whatsapp';
    const initialPlatformPlacements =
        options.platform_placements[initialPlatform] ?? {};
    const initialPlacement =
        shareLink && shareLink.placement in initialPlatformPlacements
            ? shareLink.placement
            : firstPlacementFor(options.platform_placements, initialPlatform);

    const initialName =
        shareLink?.name ??
        (mode === 'create' &&
        selectedTarget &&
        (prefill?.target_type === 'product' ||
            prefill?.target_type === 'article')
            ? `Promosi ${selectedTarget.title}`.slice(0, 160)
            : '');

    const { data, setData, post, put, processing, errors } = useForm({
        name: initialName,
        code: shareLink?.code ?? '',
        target_type:
            shareLink?.target_type ?? prefill?.target_type ?? 'products',
        target_id: (shareLink?.target_id ?? prefill?.target_id ?? '') as
            | string
            | number,
        target_url:
            shareLink?.target_type === 'custom' ? shareLink.target_url : '',
        platform: initialPlatform,
        placement: initialPlacement,
        promo_name: shareLink?.promo_name ?? '',
        is_active: shareLink?.is_active ?? true,
    });

    const availablePlacements =
        options.platform_placements[data.platform] ?? {};

    const isProductTarget = data.target_type === 'product';
    const isArticleTarget = data.target_type === 'article';

    const selectedComboboxOption: AsyncComboboxOption | null =
        selectedTargetItem
            ? {
                  id: selectedTargetItem.id,
                  title: selectedTargetItem.title,
                  subtitle: isProductTarget
                      ? `/products/${selectedTargetItem.slug}`
                      : isArticleTarget
                        ? `/articles/${selectedTargetItem.slug}`
                        : undefined,
                  badge:
                      selectedTargetItem.is_available === false
                          ? isProductTarget
                              ? 'Nonaktif'
                              : 'Draft'
                          : null,
              }
            : null;

    const fetchTargetOptions = async (
        query: string,
        signal: AbortSignal,
    ): Promise<AsyncComboboxResult> => {
        const type = isArticleTarget ? 'article' : 'product';
        const url = shareLinkTargets.url({
            query: {
                type,
                q: query || undefined,
                limit: 10,
            },
        });

        const response = await fetch(url, {
            headers: { Accept: 'application/json' },
            signal,
        });

        if (!response.ok) {
            throw new Error('Gagal memuat daftar tujuan.');
        }

        const payload = (await response.json()) as {
            items?: ShareLinkOptionItem[];
            total?: number;
            has_more?: boolean;
        };

        const prefix = type === 'article' ? '/articles/' : '/products/';

        return {
            items: (payload.items ?? []).map((item) => ({
                id: item.id,
                title: item.title,
                subtitle: `${prefix}${item.slug}`,
            })),
            total: typeof payload.total === 'number' ? payload.total : 0,
            hasMore: Boolean(payload.has_more),
        };
    };

    const handleTargetSelect = (option: AsyncComboboxOption | null) => {
        if (!option) {
            setSelectedTargetItem(null);
            setData('target_id', '');

            return;
        }

        const prefix = isArticleTarget ? '/articles/' : '/products/';
        const slug = option.subtitle?.startsWith(prefix)
            ? option.subtitle.slice(prefix.length)
            : '';

        setSelectedTargetItem({
            id: Number(option.id),
            title: option.title,
            slug,
            is_available: true,
        });
        setData('target_id', Number(option.id));
    };

    const handlePlatformChange = (nextPlatform: string) => {
        const nextPlacement = firstPlacementFor(
            options.platform_placements,
            nextPlatform,
        );

        setData((prev) => ({
            ...prev,
            platform: nextPlatform,
            placement: nextPlacement,
        }));
    };

    const rawPreviewCode =
        data.code.trim() ||
        slugifyCodePreview(
            data.name.trim() ? `${data.platform}-${data.name}` : '',
        );

    const displayPreviewUrl = rawPreviewCode
        ? `${baseGoUrl}${rawPreviewCode}`
        : `${baseGoUrl}(dibuat otomatis)`;

    const handleCopyExisting = () => {
        if (
            !shareLink?.short_url ||
            typeof navigator === 'undefined' ||
            !navigator.clipboard?.writeText
        ) {
            return;
        }
        void navigator.clipboard.writeText(shareLink.short_url).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (mode === 'edit' && shareLink) {
            put(`/admin/share-links/${shareLink.id}`);

            return;
        }

        post('/admin/share-links');
    };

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
                            Detail Link Promosi
                        </h2>
                    </div>

                    <div className="space-y-5">
                        {/* Tujuan Halaman */}
                        <div className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="sl_target_type">
                                    Halaman Tujuan{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <NativeSelect
                                    id="sl_target_type"
                                    value={data.target_type}
                                    onChange={(e) => {
                                        setSelectedTargetItem(null);
                                        setData((prev) => ({
                                            ...prev,
                                            target_type: e.target.value,
                                            target_id: '',
                                        }));
                                    }}
                                >
                                    {Object.entries(options.target_types).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </NativeSelect>
                                <InputError message={errors.target_type} />
                            </div>

                            {(isProductTarget || isArticleTarget) && (
                                <div className="grid gap-2">
                                    <Label
                                        htmlFor={
                                            isProductTarget
                                                ? 'sl_product'
                                                : 'sl_article'
                                        }
                                    >
                                        {isProductTarget
                                            ? 'Pilih Produk'
                                            : 'Pilih Artikel'}{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <AsyncCombobox
                                        id={
                                            isProductTarget
                                                ? 'sl_product'
                                                : 'sl_article'
                                        }
                                        cacheKey={data.target_type}
                                        value={data.target_id}
                                        selectedOption={selectedComboboxOption}
                                        onChange={handleTargetSelect}
                                        fetchOptions={fetchTargetOptions}
                                        placeholder={
                                            isProductTarget
                                                ? 'Pilih produk'
                                                : 'Pilih artikel'
                                        }
                                        searchPlaceholder={
                                            isProductTarget
                                                ? 'Cari judul produk...'
                                                : 'Cari judul artikel...'
                                        }
                                        emptyInitialMessage={
                                            isProductTarget
                                                ? 'Belum ada produk aktif.'
                                                : 'Belum ada artikel terbit.'
                                        }
                                        emptySearchMessage={
                                            isProductTarget
                                                ? 'Produk tidak ditemukan.'
                                                : 'Artikel tidak ditemukan.'
                                        }
                                        itemUnit={
                                            isProductTarget
                                                ? 'produk'
                                                : 'artikel'
                                        }
                                        invalid={Boolean(errors.target_id)}
                                    />
                                    {selectedTargetItem?.is_available ===
                                        false && (
                                        <p className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                                            <AlertTriangle className="size-3.5 shrink-0" />
                                            <span>
                                                {isProductTarget
                                                    ? 'Produk ini sedang nonaktif. Pilih produk aktif lain jika ingin mengganti tujuan.'
                                                    : 'Artikel ini masih berstatus draft. Pilih artikel terbit lain jika ingin mengganti tujuan.'}
                                            </span>
                                        </p>
                                    )}
                                    <InputError message={errors.target_id} />
                                </div>
                            )}

                            {data.target_type === 'custom' && (
                                <div className="grid gap-2">
                                    <Label htmlFor="sl_target_url">
                                        Link Tujuan{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="sl_target_url"
                                        value={data.target_url}
                                        onChange={(e) =>
                                            setData(
                                                'target_url',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="/products atau https://miguna.id/..."
                                        required
                                    />
                                    <InputError message={errors.target_url} />
                                </div>
                            )}
                        </div>

                        {/* Platform & Dibagikan di (Dependent Dropdown) */}
                        <div className="border-border/70 grid grid-cols-1 items-start gap-5 border-t pt-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="sl_platform">
                                    Platform{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <NativeSelect
                                    id="sl_platform"
                                    value={data.platform}
                                    onChange={(e) =>
                                        handlePlatformChange(e.target.value)
                                    }
                                >
                                    {Object.entries(options.platforms).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </NativeSelect>
                                <InputError message={errors.platform} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="sl_placement">
                                    Dibagikan di{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <NativeSelect
                                    id="sl_placement"
                                    value={data.placement}
                                    onChange={(e) =>
                                        setData('placement', e.target.value)
                                    }
                                >
                                    {Object.entries(availablePlacements).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </NativeSelect>
                                <InputError message={errors.placement} />
                            </div>
                        </div>

                        {/* Nama Link, Akhiran Link, Label Kampanye */}
                        <div className="border-border/70 space-y-5 border-t pt-5">
                            <div className="grid gap-2">
                                <Label htmlFor="sl_name">
                                    Nama Link{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="sl_name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: MotoCare di Grup WA Bengkel"
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="sl_code">
                                        Akhiran Link
                                    </Label>
                                    <Input
                                        id="sl_code"
                                        value={data.code}
                                        onChange={(e) =>
                                            setData('code', e.target.value)
                                        }
                                        placeholder="wa-motor"
                                        className="font-mono"
                                    />
                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                        Jika kosong, dibuat otomatis dari nama
                                        link.
                                    </p>
                                    <InputError message={errors.code} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="sl_promo">
                                        Label Kampanye
                                    </Label>
                                    <Input
                                        id="sl_promo"
                                        value={data.promo_name}
                                        onChange={(e) =>
                                            setData(
                                                'promo_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="rilis-januari"
                                        className="font-mono"
                                    />
                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                        Untuk mengelompokkan link bertema sama
                                        di laporan.
                                    </p>
                                    <InputError message={errors.promo_name} />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* Kolom Samping */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 flex items-center justify-between border-b pb-3.5">
                        <div className="flex items-center gap-2">
                            <Link2 className="text-muted-foreground size-4" />
                            <h2 className="text-foreground text-base font-semibold">
                                Tampilan Link
                            </h2>
                        </div>
                        {mode === 'edit' && shareLink?.short_url && (
                            <button
                                type="button"
                                onClick={handleCopyExisting}
                                className="text-muted-foreground hover:text-foreground inline-flex cursor-pointer items-center gap-1 text-xs font-medium"
                            >
                                {copied ? (
                                    <>
                                        <Check className="size-3.5 text-emerald-600" />
                                        <span className="text-emerald-600">
                                            Tersalin
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="size-3.5" />
                                        <span>Salin</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    <div className="border-border bg-muted/40 rounded-xl border px-3.5 py-3">
                        <p className="text-foreground font-mono text-xs font-semibold break-all">
                            {displayPreviewUrl}
                        </p>
                    </div>
                </section>

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Status &amp; Simpan
                        </h2>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) =>
                                setData('is_active', e.target.checked)
                            }
                            className="size-4 rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144]"
                        />
                        <span className="text-foreground font-medium">
                            {mode === 'edit'
                                ? 'Aktifkan link ini'
                                : 'Langsung aktifkan'}
                        </span>
                    </label>
                    <InputError message={errors.is_active} className="mt-2" />

                    <div className="border-border/70 mt-6 flex items-center gap-2.5 border-t pt-5">
                        <Button
                            type="button"
                            variant="outline"
                            asChild
                            className="flex-1"
                        >
                            <Link href="/admin/share-links">Batal</Link>
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                            className="flex-1 whitespace-nowrap"
                        >
                            <Save className="size-4" />
                            {processing
                                ? 'Menyimpan...'
                                : mode === 'edit'
                                  ? 'Simpan Perubahan'
                                  : 'Buat Link'}
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}
