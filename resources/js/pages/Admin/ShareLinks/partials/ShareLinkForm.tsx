import { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { Check, Copy, Link2, Save } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

export type ShareLinkOptionItem = {
    id: number;
    title: string;
    slug: string;
};

export type ShareLinkFormOptions = {
    platforms: Record<string, string>;
    platform_placements: Record<string, Record<string, string>>;
    target_types: Record<string, string>;
    products: ShareLinkOptionItem[];
    articles: ShareLinkOptionItem[];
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
    baseGoUrl,
}: Props) {
    const [copied, setCopied] = useState(false);

    const initialPlatform = shareLink?.platform ?? 'whatsapp';
    const initialPlatformPlacements =
        options.platform_placements[initialPlatform] ?? {};
    const initialPlacement =
        shareLink && shareLink.placement in initialPlatformPlacements
            ? shareLink.placement
            : firstPlacementFor(options.platform_placements, initialPlatform);

    const matchedPrefillProduct =
        mode === 'create' && prefill?.target_type === 'product'
            ? options.products.find((p) => p.id === prefill.target_id)
            : null;
    const matchedPrefillArticle =
        mode === 'create' && prefill?.target_type === 'article'
            ? options.articles.find((a) => a.id === prefill.target_id)
            : null;

    const initialName =
        shareLink?.name ??
        (matchedPrefillProduct
            ? `Promosi ${matchedPrefillProduct.title}`.slice(0, 160)
            : matchedPrefillArticle
              ? `Promosi ${matchedPrefillArticle.title}`.slice(0, 160)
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
                                    onChange={(e) =>
                                        setData((prev) => ({
                                            ...prev,
                                            target_type: e.target.value,
                                            target_id: '',
                                        }))
                                    }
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

                            {data.target_type === 'product' && (
                                <div className="grid gap-2">
                                    <Label htmlFor="sl_product">
                                        Pilih Produk{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <NativeSelect
                                        id="sl_product"
                                        value={String(data.target_id)}
                                        onChange={(e) =>
                                            setData('target_id', e.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Pilih produk</option>
                                        {options.products.map((product) => (
                                            <option
                                                key={product.id}
                                                value={product.id}
                                            >
                                                {product.title}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    <InputError message={errors.target_id} />
                                </div>
                            )}

                            {data.target_type === 'article' && (
                                <div className="grid gap-2">
                                    <Label htmlFor="sl_article">
                                        Pilih Artikel{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <NativeSelect
                                        id="sl_article"
                                        value={String(data.target_id)}
                                        onChange={(e) =>
                                            setData('target_id', e.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Pilih artikel</option>
                                        {options.articles.map((article) => (
                                            <option
                                                key={article.id}
                                                value={article.id}
                                            >
                                                {article.title}
                                            </option>
                                        ))}
                                    </NativeSelect>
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
