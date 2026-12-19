import { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { ArrowRight, Compass, FolderOpen } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import InputError from '@/components/input-error';
import type { HeaderNavContent } from '@/types/home-content';
import { SectionFormActions } from './SectionFormActions';

export function HeaderNavSectionForm({
    value,
    defaultValue,
    activeProductCategoryCount,
}: {
    value: HeaderNavContent;
    defaultValue: HeaderNavContent;
    activeProductCategoryCount: number;
}) {
    const { data, setData, put, processing, errors } =
        useForm<HeaderNavContent>(value);

    useEffect(() => {
        setData(value);
    }, [value]);

    const flatErrors = errors as Record<string, string | undefined>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/home-content/header_nav', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
            {/* Kolom Utama */}
            <div className="space-y-6 lg:col-span-8">
                {/* Card 1: Navigasi Header Desktop */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Navigasi Header Desktop
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Atur dropdown kategori produk dan tautan cepat Lacak
                            Pesanan pada bilah navigasi atas desktop.
                        </p>
                    </div>

                    <div className="space-y-5">
                        <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                            <input
                                type="checkbox"
                                checked={Boolean(data.show_category_dropdown)}
                                onChange={(e) =>
                                    setData(
                                        'show_category_dropdown',
                                        e.target.checked,
                                    )
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span className="text-sm">
                                <span className="text-foreground block font-medium">
                                    Tampilkan Dropdown Kategori di Desktop
                                </span>
                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                    Menampilkan daftar kategori produk aktif di
                                    navbar desktop agar pengunjung langsung
                                    masuk ke jenis produk yang dicari.
                                </span>
                            </span>
                        </label>

                        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="header_category_label">
                                    Label Tombol Dropdown Kategori
                                </Label>
                                <Input
                                    id="header_category_label"
                                    value={data.category_dropdown_label}
                                    onChange={(e) =>
                                        setData(
                                            'category_dropdown_label',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={30}
                                    required
                                />
                                <InputError
                                    message={flatErrors.category_dropdown_label}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="header_max_dropdown">
                                    Maksimal Kategori di Dropdown (2–12)
                                </Label>
                                <Input
                                    id="header_max_dropdown"
                                    type="number"
                                    min={2}
                                    max={12}
                                    value={data.max_dropdown_categories}
                                    onChange={(e) =>
                                        setData(
                                            'max_dropdown_categories',
                                            Number(e.target.value) || 6,
                                        )
                                    }
                                    required
                                />
                                <InputError
                                    message={flatErrors.max_dropdown_categories}
                                />
                            </div>
                        </div>

                        <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                            <input
                                type="checkbox"
                                checked={Boolean(data.show_track_order_link)}
                                onChange={(e) =>
                                    setData(
                                        'show_track_order_link',
                                        e.target.checked,
                                    )
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span className="text-sm">
                                <span className="text-foreground block font-medium">
                                    Tampilkan Tautan Lacak Pesanan di Desktop
                                </span>
                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                    Memudahkan pembeli tamu menemukan halaman
                                    pelacakan pesanan pada layar desktop lebar.
                                </span>
                            </span>
                        </label>
                    </div>
                </section>

                {/* Card 2: Navigasi Mobile & Bottom Bar */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-5 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Navigasi Khusus Mobile
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Kelola daftar kategori pada laci menu &amp; lembar
                            pencarian mobile serta susunan tab navbar bawah.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                            <input
                                type="checkbox"
                                checked={Boolean(
                                    data.show_mobile_drawer_categories,
                                )}
                                onChange={(e) =>
                                    setData(
                                        'show_mobile_drawer_categories',
                                        e.target.checked,
                                    )
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span className="text-sm">
                                <span className="text-foreground block font-medium">
                                    Tampilkan Daftar Kategori di Menu &amp;
                                    Pencarian Mobile
                                </span>
                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                    Menampilkan akses cepat kategori berproduk
                                    aktif di dalam drawer mobile dan lembar
                                    pencarian mobile.
                                </span>
                            </span>
                        </label>

                        <label className="border-border bg-muted/25 flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5">
                            <input
                                type="checkbox"
                                checked={Boolean(
                                    data.show_mobile_bottom_bundle_tab,
                                )}
                                onChange={(e) =>
                                    setData(
                                        'show_mobile_bottom_bundle_tab',
                                        e.target.checked,
                                    )
                                }
                                className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                            />
                            <span className="text-sm">
                                <span className="text-foreground block font-medium">
                                    Aktifkan Tab Bundle pada Navbar Bawah Mobile
                                    (5 Tab)
                                </span>
                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                    Jika aktif: Beranda, Katalog, Bundle,
                                    Keranjang, Akun. Jika nonaktif: kembali ke 4
                                    tab tanpa Bundle.
                                </span>
                            </span>
                        </label>
                    </div>
                </section>
            </div>

            {/* Kolom Samping Sticky */}
            <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                <SectionFormActions
                    section="header_nav"
                    processing={processing}
                    onResetSuccess={() => setData(defaultValue)}
                />

                <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                    <div className="border-border/70 mb-4 border-b pb-4">
                        <h2 className="text-foreground text-base font-semibold">
                            Status Kategori Navigasi
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            Hanya kategori aktif yang memiliki minimal 1 produk
                            aktif yang ditampilkan di menu navigasi.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="border-border bg-muted/25 flex items-center gap-3 rounded-xl border p-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-[#ED2144] dark:text-[#F85A89]">
                                {activeProductCategoryCount > 0 ? (
                                    <FolderOpen className="size-5" />
                                ) : (
                                    <Compass className="size-5" />
                                )}
                            </div>
                            <div>
                                <p className="text-foreground text-lg leading-tight font-bold">
                                    {activeProductCategoryCount} Kategori
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Siap tampil di dropdown &amp; menu mobile
                                </p>
                            </div>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full"
                        >
                            <Link href="/admin/categories">
                                Kelola Kategori Produk
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </section>
            </aside>
        </form>
    );
}
