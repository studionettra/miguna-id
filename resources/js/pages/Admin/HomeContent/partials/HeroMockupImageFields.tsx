import { useMemo, useState } from 'react';
import {
    AlertTriangle,
    Check,
    Image as ImageIcon,
    Link2,
    Package,
    Search,
    Trash2,
    Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { FilePreviewImage } from '@/components/file-preview-image';
import type {
    HeroMockupImageConfig,
    HeroProductOption,
} from '@/types/home-content';

type Props = {
    image: HeroMockupImageConfig;
    browserUrl: string;
    liveLabel: string;
    productOptions: HeroProductOption[];
    selectedProductWarning?: string | null;
    uploadedFile: File | null;
    removeUploadedFile: boolean;
    errors: Record<string, string | undefined>;
    onChangeImage: (patch: Partial<HeroMockupImageConfig>) => void;
    onChangeBrowserMeta: (
        field: 'browser_url' | 'live_label',
        value: string,
    ) => void;
    onChangeFile: (file: File | null) => void;
    onToggleRemoveFile: (remove: boolean) => void;
};

export function HeroMockupImageFields({
    image,
    browserUrl,
    liveLabel,
    productOptions,
    selectedProductWarning,
    uploadedFile,
    removeUploadedFile,
    errors,
    onChangeImage,
    onChangeBrowserMeta,
    onChangeFile,
    onToggleRemoveFile,
}: Props) {
    const [productSearch, setProductSearch] = useState('');

    const filteredProducts = useMemo(() => {
        const keyword = productSearch.trim().toLowerCase();
        if (!keyword) {
            return productOptions;
        }

        return productOptions.filter((item) => {
            const titleMatch = item.title.toLowerCase().includes(keyword);
            const categoryMatch = (item.category_name || '')
                .toLowerCase()
                .includes(keyword);

            return titleMatch || categoryMatch;
        });
    }, [productOptions, productSearch]);

    const selectedProduct = useMemo(
        () =>
            productOptions.find((item) => item.id === image.product_id) ?? null,
        [productOptions, image.product_id],
    );

    return (
        <div className="space-y-6">
            {/* Source Type Switcher */}
            <div className="space-y-2.5">
                <Label className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Sumber Gambar Mockup
                </Label>
                <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
                    <button
                        type="button"
                        onClick={() =>
                            onChangeImage({ source_type: 'product' })
                        }
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                            image.source_type === 'product'
                                ? 'border-primary bg-primary/5'
                                : 'border-border bg-muted/25 hover:bg-muted/50'
                        }`}
                    >
                        <div className="bg-primary/10 text-primary mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                            <Package className="size-4" />
                        </div>
                        <div>
                            <div className="text-foreground text-sm font-semibold">
                                Cover Produk Katalog
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Gunakan gambar cover dari salah satu produk
                                aktif.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => onChangeImage({ source_type: 'upload' })}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                            image.source_type === 'upload'
                                ? 'border-primary bg-primary/5'
                                : 'border-border bg-muted/25 hover:bg-muted/50'
                        }`}
                    >
                        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            <Upload className="size-4" />
                        </div>
                        <div>
                            <div className="text-foreground text-sm font-semibold">
                                Unggah Gambar Manual
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Unggah gambar khusus berasio 16:10 (maks. 2 MB).
                            </p>
                        </div>
                    </button>
                </div>
            </div>

            {/* Product Cover Picker */}
            {image.source_type === 'product' && (
                <div className="border-border/70 space-y-4 border-t pt-5">
                    {selectedProductWarning && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>{selectedProductWarning}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-7">
                            <div className="grid gap-2">
                                <Label htmlFor="hero_mockup_product_search">
                                    Pilih Produk Aktif
                                </Label>
                                <div className="relative">
                                    <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                    <Input
                                        id="hero_mockup_product_search"
                                        type="text"
                                        value={productSearch}
                                        onChange={(e) =>
                                            setProductSearch(e.target.value)
                                        }
                                        placeholder="Cari judul atau kategori produk..."
                                        className="pl-9"
                                    />
                                </div>
                            </div>

                            {productOptions.length === 0 ? (
                                <div className="border-border text-muted-foreground rounded-xl border border-dashed p-4 text-center text-xs">
                                    Belum ada produk aktif yang memiliki gambar
                                    cover.
                                </div>
                            ) : filteredProducts.length === 0 ? (
                                <div className="border-border text-muted-foreground rounded-xl border border-dashed p-4 text-center text-xs">
                                    Tidak ada produk yang cocok dengan pencarian
                                    Anda.
                                </div>
                            ) : (
                                <div className="border-border bg-muted/20 max-h-60 space-y-1.5 overflow-y-auto rounded-xl border p-2">
                                    {filteredProducts.map((product) => {
                                        const isSelected =
                                            image.product_id === product.id;

                                        return (
                                            <button
                                                key={product.id}
                                                type="button"
                                                onClick={() =>
                                                    onChangeImage({
                                                        product_id: product.id,
                                                    })
                                                }
                                                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                                                    isSelected
                                                        ? 'border-primary bg-primary/5'
                                                        : 'hover:bg-accent/60 border-transparent'
                                                }`}
                                            >
                                                <img
                                                    src={`/storage/${product.cover_image}`}
                                                    alt={product.title}
                                                    className="border-border aspect-[16/10] w-16 shrink-0 rounded-md border object-cover"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-foreground truncate text-xs font-semibold sm:text-sm">
                                                        {product.title}
                                                    </div>
                                                    <div className="text-muted-foreground truncate text-[11px]">
                                                        {product.category_name ||
                                                            'Tanpa kategori'}
                                                    </div>
                                                </div>
                                                {isSelected && (
                                                    <span className="bg-primary text-primary-foreground flex size-5 shrink-0 items-center justify-center rounded-full">
                                                        <Check className="size-3" />
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            <InputError
                                message={errors['mockup.image.product_id']}
                            />
                        </div>

                        <div className="space-y-2 lg:col-span-5">
                            <Label>Pratinjau Cover Terpilih (16:10)</Label>
                            <div className="border-border bg-muted/25 aspect-[16/10] overflow-hidden rounded-xl border">
                                {selectedProduct ? (
                                    <img
                                        src={`/storage/${selectedProduct.cover_image}`}
                                        alt={selectedProduct.title}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="text-muted-foreground flex h-full w-full flex-col items-center justify-center gap-1.5 p-4 text-center text-xs">
                                        <ImageIcon className="size-6 opacity-60" />
                                        <span>
                                            Pilih salah satu produk untuk
                                            melihat pratinjau cover.
                                        </span>
                                    </div>
                                )}
                            </div>
                            {selectedProduct && (
                                <p className="text-muted-foreground text-xs">
                                    Terpilih:{' '}
                                    <span className="text-foreground font-medium">
                                        {selectedProduct.title}
                                    </span>
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Manual Image Upload */}
            {image.source_type === 'upload' && (
                <div className="border-border/70 border-t pt-5">
                    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-6">
                            <div className="grid gap-2">
                                <Label htmlFor="hero_mockup_image_file">
                                    Unggah Gambar Mockup
                                </Label>
                                <Input
                                    id="hero_mockup_image_file"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => {
                                        const file =
                                            e.target.files?.[0] ?? null;
                                        onChangeFile(file);
                                        if (file) {
                                            onToggleRemoveFile(false);
                                        }
                                    }}
                                />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Format JPG, PNG, atau WebP, ukuran maksimal
                                    2 MB. Disarankan rasio 16:10 (misalnya 1200
                                    x 750 piksel) agar seragam dengan kartu
                                    produk.
                                </p>
                                <InputError
                                    message={errors.mockup_image_file}
                                />
                            </div>

                            {uploadedFile && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onChangeFile(null)}
                                >
                                    Batalkan File Pilihan
                                </Button>
                            )}

                            {!uploadedFile &&
                                image.uploaded_path &&
                                !removeUploadedFile && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-destructive hover:text-destructive"
                                        onClick={() => onToggleRemoveFile(true)}
                                    >
                                        <Trash2 className="size-3.5" />
                                        Hapus Gambar Tersimpan
                                    </Button>
                                )}

                            {!uploadedFile &&
                                image.uploaded_path &&
                                removeUploadedFile && (
                                    <div className="space-y-2 rounded-xl border border-amber-300/80 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                                        <p>
                                            Gambar tersimpan akan dihapus saat
                                            perubahan disimpan. Unggah gambar
                                            baru sebelum menyimpan.
                                        </p>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                onToggleRemoveFile(false)
                                            }
                                        >
                                            Batalkan Hapus
                                        </Button>
                                    </div>
                                )}
                        </div>

                        <div className="space-y-2 lg:col-span-6">
                            <Label>Pratinjau Gambar (16:10)</Label>
                            <div className="border-border bg-muted/25 aspect-[16/10] overflow-hidden rounded-xl border">
                                {uploadedFile ? (
                                    <FilePreviewImage
                                        file={uploadedFile}
                                        alt="Pratinjau gambar mockup baru"
                                        className="h-full w-full object-cover"
                                    />
                                ) : image.uploaded_path &&
                                  !removeUploadedFile ? (
                                    <img
                                        src={`/storage/${image.uploaded_path}`}
                                        alt={
                                            image.alt_text ||
                                            'Gambar mockup hero saat ini'
                                        }
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="text-muted-foreground flex h-full w-full flex-col items-center justify-center gap-1.5 p-4 text-center text-xs">
                                        <ImageIcon className="size-6 opacity-60" />
                                        <span>Belum ada gambar diunggah.</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Frame Style & Link Options */}
            <div className="border-border/70 space-y-5 border-t pt-5">
                <div className="space-y-4">
                    <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                            type="checkbox"
                            checked={Boolean(image.show_browser_frame)}
                            onChange={(e) =>
                                onChangeImage({
                                    show_browser_frame: e.target.checked,
                                })
                            }
                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                        />
                        <span className="text-foreground text-sm font-medium">
                            Tampilkan bingkai jendela browser simulasi di atas
                            gambar
                        </span>
                    </label>

                    {image.show_browser_frame && (
                        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="hero_mockup_img_browser_url">
                                    URL Address Bar Bingkai
                                </Label>
                                <Input
                                    id="hero_mockup_img_browser_url"
                                    value={browserUrl}
                                    onChange={(e) =>
                                        onChangeBrowserMeta(
                                            'browser_url',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={80}
                                />
                                <InputError
                                    message={errors['mockup.browser_url']}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="hero_mockup_img_live_label">
                                    Label Status Bingkai
                                </Label>
                                <Input
                                    id="hero_mockup_img_live_label"
                                    value={liveLabel}
                                    onChange={(e) =>
                                        onChangeBrowserMeta(
                                            'live_label',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={20}
                                />
                                <InputError
                                    message={errors['mockup.live_label']}
                                />
                            </div>
                        </div>
                    )}
                </div>

                <div className="border-border/70 space-y-4 border-t pt-5">
                    {image.source_type === 'product' && (
                        <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                                type="checkbox"
                                checked={Boolean(image.use_product_link)}
                                onChange={(e) =>
                                    onChangeImage({
                                        use_product_link: e.target.checked,
                                    })
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span className="text-foreground text-sm font-medium">
                                Tautkan klik gambar otomatis ke halaman produk
                                terpilih
                            </span>
                        </label>
                    )}

                    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="hero_mockup_link_href"
                                className="flex items-center gap-1.5"
                            >
                                <Link2 className="size-3.5" />
                                {image.source_type === 'product'
                                    ? 'Tautan Kustom Pengganti (Opsional)'
                                    : 'Tautan Tujuan Gambar (Opsional)'}
                            </Label>
                            <Input
                                id="hero_mockup_link_href"
                                value={image.link_href}
                                onChange={(e) =>
                                    onChangeImage({ link_href: e.target.value })
                                }
                                placeholder={
                                    image.source_type === 'product'
                                        ? 'Kosongkan untuk mengikuti tautan produk'
                                        : '/products atau https://...'
                                }
                                maxLength={255}
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                {image.source_type === 'product'
                                    ? 'Jika diisi, tautan ini menggantikan tautan otomatis ke halaman produk.'
                                    : 'Kosongkan bila gambar tidak perlu dapat diklik.'}
                            </p>
                            <InputError
                                message={errors['mockup.image.link_href']}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="hero_mockup_alt_text">
                                Teks Alternatif Gambar / Alt (Opsional)
                            </Label>
                            <Input
                                id="hero_mockup_alt_text"
                                value={image.alt_text}
                                onChange={(e) =>
                                    onChangeImage({ alt_text: e.target.value })
                                }
                                placeholder="Deskripsi singkat gambar untuk aksesibilitas"
                                maxLength={160}
                            />
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Bila dikosongkan pada sumber produk, sistem
                                memakai judul produk terpilih.
                            </p>
                            <InputError
                                message={errors['mockup.image.alt_text']}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
