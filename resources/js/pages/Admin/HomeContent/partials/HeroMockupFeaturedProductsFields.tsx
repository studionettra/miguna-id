import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import InputError from '@/components/input-error';
import type {
    HeroFeaturedProductOption,
    HeroFeaturedProductSlot,
    HeroMockupFeaturedProductsConfig,
} from '@/types/home-content';

type Props = {
    config: HeroMockupFeaturedProductsConfig;
    productOptions: HeroFeaturedProductOption[];
    warning?: string | null;
    errors: Record<string, string | undefined>;
    onChange: (patch: Partial<HeroMockupFeaturedProductsConfig>) => void;
};

function formatRupiah(amount: number | null): string {
    if (amount === null) {
        return 'Belum ada harga';
    }
    if (amount <= 0) {
        return 'Gratis';
    }
    return `Mulai Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export function HeroMockupFeaturedProductsFields({
    config,
    productOptions,
    warning,
    errors,
    onChange,
}: Props) {
    const items = config.items ?? [];

    const updateSlot = (
        index: number,
        patch: Partial<HeroFeaturedProductSlot>,
    ) => {
        const next = [...items];
        next[index] = { ...next[index], ...patch };
        onChange({ items: next });
    };

    const addSlot = () => {
        if (items.length >= 3) {
            return;
        }
        onChange({
            items: [
                ...items,
                {
                    product_id: null,
                    tab_title: '',
                    tab_subtitle: '',
                },
            ],
        });
    };

    const removeSlot = (index: number) => {
        onChange({
            items: items.filter((_, idx) => idx !== index),
        });
    };

    return (
        <div className="border-border/70 space-y-6 border-t pt-5">
            {warning && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <p className="leading-relaxed">{warning}</p>
                </div>
            )}

            {/* Header & Badge Kartu */}
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
                <div className="grid gap-2">
                    <Label htmlFor="hero_fp_card_title">Judul Kartu</Label>
                    <Input
                        id="hero_fp_card_title"
                        value={config.card_title}
                        maxLength={50}
                        onChange={(e) =>
                            onChange({ card_title: e.target.value })
                        }
                        placeholder="3 Produk Pilihan"
                    />
                    <InputError
                        message={errors['mockup.featured_products.card_title']}
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="hero_fp_card_subtitle">
                        Subjudul Kartu
                    </Label>
                    <Input
                        id="hero_fp_card_subtitle"
                        value={config.card_subtitle}
                        maxLength={80}
                        onChange={(e) =>
                            onChange({ card_subtitle: e.target.value })
                        }
                        placeholder="Pilih kebutuhan yang paling sesuai saat ini"
                    />
                    <InputError
                        message={
                            errors['mockup.featured_products.card_subtitle']
                        }
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="hero_fp_card_badge">Lencana Kanan</Label>
                    <Input
                        id="hero_fp_card_badge"
                        value={config.card_badge}
                        maxLength={30}
                        onChange={(e) =>
                            onChange({ card_badge: e.target.value })
                        }
                        placeholder="Siap Pakai"
                    />
                    <InputError
                        message={errors['mockup.featured_products.card_badge']}
                    />
                </div>
            </div>

            {/* Label Tombol Aksi pada Panel Pratinjau */}
            <div className="border-border/70 grid grid-cols-1 items-start gap-4 border-t pt-5 md:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="hero_fp_cta_label">
                        Label Tombol Utama Produk
                    </Label>
                    <Input
                        id="hero_fp_cta_label"
                        value={config.cta_label}
                        maxLength={30}
                        onChange={(e) =>
                            onChange({ cta_label: e.target.value })
                        }
                        placeholder="Lihat Produk"
                    />
                    <InputError
                        message={errors['mockup.featured_products.cta_label']}
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="hero_fp_demo_label">
                        Label Tombol Live Demo
                    </Label>
                    <Input
                        id="hero_fp_demo_label"
                        value={config.demo_label}
                        maxLength={30}
                        onChange={(e) =>
                            onChange({ demo_label: e.target.value })
                        }
                        placeholder="Live Demo"
                    />
                    <p className="text-muted-foreground text-[11px]">
                        Tombol demo hanya tampil otomatis untuk produk yang
                        memiliki URL demo.
                    </p>
                    <InputError
                        message={errors['mockup.featured_products.demo_label']}
                    />
                </div>
            </div>

            {/* Daftar 1–3 Slot Produk Kurasi Manual */}
            <div className="border-border/70 space-y-3 border-t pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-2">
                            <Label>Kurasi Produk Pilihan</Label>
                            <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                                {items.length}/3
                            </span>
                        </div>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Pilih 1 hingga 3 produk aktif. Judul dan subjudul
                            tab bersifat opsional (otomatis memakai judul &amp;
                            kategori produk bila dikosongkan).
                        </p>
                    </div>

                    {items.length < 3 && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={addSlot}
                        >
                            <Plus className="size-3.5" />
                            Tambah Slot Produk
                        </Button>
                    )}
                </div>

                {productOptions.length === 0 ? (
                    <div className="border-border bg-muted/20 rounded-xl border border-dashed p-4 text-xs text-muted-foreground">
                        Belum ada produk aktif di katalog. Tambahkan atau
                        aktifkan minimal satu produk terlebih dahulu untuk
                        menggunakan mode ini.
                    </div>
                ) : items.length === 0 ? (
                    <div className="border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-4">
                        <p className="text-muted-foreground text-xs">
                            Belum ada slot produk dipilih. Tambahkan minimal 1
                            produk (maksimal 3) untuk ditampilkan pada kartu
                            hero.
                        </p>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={addSlot}
                        >
                            <Plus className="size-3.5" />
                            Tambah Slot Pertama
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {items.map((slot, idx) => {
                            const selectedProduct = productOptions.find(
                                (p) => p.id === slot.product_id,
                            );

                            return (
                                <div
                                    key={idx}
                                    className="border-border bg-muted/25 space-y-3.5 rounded-xl border p-4"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="bg-primary/10 text-primary inline-flex size-6 items-center justify-center rounded-md text-xs font-bold">
                                                {idx + 1}
                                            </span>
                                            <span className="text-foreground text-xs font-semibold">
                                                Slot Produk #{idx + 1}
                                            </span>
                                            {selectedProduct?.has_demo && (
                                                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                                    Ada Live Demo
                                                </span>
                                            )}
                                        </div>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeSlot(idx)}
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2 text-xs"
                                        >
                                            <Trash2 className="size-3.5" />
                                            Hapus
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
                                        <div className="grid min-w-0 gap-1.5 md:col-span-2">
                                            <Label
                                                htmlFor={`hero_fp_product_${idx}`}
                                                className="text-xs"
                                            >
                                                Pilih Produk Aktif
                                            </Label>
                                            <NativeSelect
                                                id={`hero_fp_product_${idx}`}
                                                className="w-full max-w-full truncate"
                                                value={
                                                    slot.product_id
                                                        ? String(
                                                              slot.product_id,
                                                          )
                                                        : ''
                                                }
                                                onChange={(e) =>
                                                    updateSlot(idx, {
                                                        product_id: e.target
                                                            .value
                                                            ? Number(
                                                                  e.target
                                                                      .value,
                                                              )
                                                            : null,
                                                    })
                                                }
                                            >
                                                <option value="">
                                                    -- Pilih produk dari katalog
                                                    --
                                                </option>
                                                {productOptions.map((opt) => (
                                                    <option
                                                        key={opt.id}
                                                        value={opt.id}
                                                    >
                                                        {opt.title}
                                                        {opt.category_name
                                                            ? ` (${opt.category_name})`
                                                            : ''}{' '}
                                                        —{' '}
                                                        {formatRupiah(
                                                            opt.min_price,
                                                        )}
                                                        {opt.has_demo
                                                            ? ' [Live Demo]'
                                                            : ''}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                            <InputError
                                                message={
                                                    errors[
                                                        `mockup.featured_products.items.${idx}.product_id`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label
                                                htmlFor={`hero_fp_tab_title_${idx}`}
                                                className="text-xs"
                                            >
                                                Judul Tab Kebutuhan (Opsional)
                                            </Label>
                                            <Input
                                                id={`hero_fp_tab_title_${idx}`}
                                                value={slot.tab_title}
                                                maxLength={50}
                                                onChange={(e) =>
                                                    updateSlot(idx, {
                                                        tab_title:
                                                            e.target.value,
                                                    })
                                                }
                                                placeholder={
                                                    selectedProduct?.title ||
                                                    'Contoh: Pencatatan Keuangan UMKM'
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors[
                                                        `mockup.featured_products.items.${idx}.tab_title`
                                                    ]
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label
                                                htmlFor={`hero_fp_tab_subtitle_${idx}`}
                                                className="text-xs"
                                            >
                                                Subjudul Singkat (Opsional)
                                            </Label>
                                            <Input
                                                id={`hero_fp_tab_subtitle_${idx}`}
                                                value={slot.tab_subtitle}
                                                maxLength={80}
                                                onChange={(e) =>
                                                    updateSlot(idx, {
                                                        tab_subtitle:
                                                            e.target.value,
                                                    })
                                                }
                                                placeholder={
                                                    selectedProduct?.category_name ||
                                                    'Contoh: Arus kas tercatat rapi tanpa rumus rumit'
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors[
                                                        `mockup.featured_products.items.${idx}.tab_subtitle`
                                                    ]
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <InputError
                    message={errors['mockup.featured_products.items']}
                />
            </div>
        </div>
    );
}
