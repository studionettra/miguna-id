import { Head, Link, router } from '@inertiajs/react';
import { Layers, Package, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import GuestLayout from '@/layouts/GuestLayout';
import { pushDataLayerEvent } from '@/lib/analytics';
import { trackMetaEvent } from '@/lib/meta-pixel';

type BundleProduct = {
    id: number;
    title: string;
    slug: string;
    cover_image: string | null;
    category?: { name: string } | null;
    variations?: Array<{ id: number; name: string; price: number }>;
};

type BundleItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    discount_percentage: number;
    regular_price: number;
    discounted_price: number;
    savings_amount: number;
    products: BundleProduct[];
};

export default function BundlesIndex({ bundles }: { bundles: BundleItem[] }) {
    const [addingId, setAddingId] = useState<number | null>(null);

    const handleAddBundle = (bundleId: number) => {
        const selectedBundle = bundles.find((b) => b.id === bundleId);
        setAddingId(bundleId);
        router.post(
            '/cart/bundle',
            { bundle_id: bundleId },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (selectedBundle) {
                        const bundlePrice = Number(
                            selectedBundle.discounted_price || 0,
                        );
                        pushDataLayerEvent({
                            event: 'add_to_cart',
                            ecommerce: {
                                currency: 'IDR',
                                value: bundlePrice,
                                items: selectedBundle.products.map((p) => ({
                                    item_id: p.slug,
                                    item_name: p.title,
                                    item_category:
                                        p.category?.name || 'Uncategorized',
                                    price: Number(
                                        p.variations?.[0]?.price || 0,
                                    ),
                                    quantity: 1,
                                })),
                            },
                        });
                        trackMetaEvent('AddToCart', {
                            content_ids: selectedBundle.products.map(
                                (p) => p.slug,
                            ),
                            content_name: selectedBundle.name,
                            content_type: 'product',
                            value: bundlePrice,
                            currency: 'IDR',
                        });
                    }
                },
                onFinish: () => setAddingId(null),
            },
        );
    };

    const formatRupiah = (amount: number) =>
        `Rp ${new Intl.NumberFormat('id-ID').format(amount || 0)}`;

    return (
        <GuestLayout>
            <Head title="Bundle Hemat" />

            <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 md:pt-12 md:pb-20 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end dark:border-white/10">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] ring-1 ring-rose-600/20 ring-inset dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <Layers className="h-3.5 w-3.5" />
                            <span>Bundle</span>
                        </div>
                        <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl dark:text-white">
                            Bundle Hemat
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                            Beli beberapa produk digital sekaligus dengan
                            potongan harga langsung.
                        </p>
                    </div>
                    <Link
                        href="/products"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                    >
                        Lihat Katalog Satuan &rarr;
                    </Link>
                </div>

                {bundles.length === 0 ? (
                    <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-zinc-300 bg-white p-10 py-20 text-center dark:border-white/15 dark:bg-[#141c13]">
                        <Package className="mx-auto mb-3 h-10 w-10 text-zinc-400" />
                        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                            Belum Ada Bundle
                        </h2>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Bundle belum tersedia saat ini. Lihat produk digital
                            kami di halaman katalog.
                        </p>
                        <Link
                            href="/products"
                            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#ED2144] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#d4193b]"
                        >
                            Jelajahi Katalog Produk
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {bundles.map((bundle) => (
                            <section
                                key={bundle.id}
                                className="rounded-3xl border border-rose-200/70 bg-gradient-to-br from-rose-50/40 via-white to-white p-6 shadow-xs sm:p-8 dark:border-rose-900/40 dark:from-rose-950/25 dark:via-[#141c13] dark:to-[#141c13]"
                            >
                                <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ED2144] px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase">
                                            Diskon {bundle.discount_percentage}%
                                        </span>
                                        <h2 className="mt-2.5 text-xl font-bold text-zinc-900 sm:text-2xl dark:text-white">
                                            {bundle.name}
                                        </h2>
                                        {bundle.description && (
                                            <p className="mt-1 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
                                                {bundle.description}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-left sm:text-right">
                                        <span className="block text-xs text-zinc-400 line-through">
                                            {formatRupiah(bundle.regular_price)}
                                        </span>
                                        <span className="block text-2xl font-extrabold text-zinc-900 tabular-nums dark:text-white">
                                            {formatRupiah(
                                                bundle.discounted_price,
                                            )}
                                        </span>
                                        <span className="inline-block text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                            Hemat{' '}
                                            {formatRupiah(
                                                bundle.savings_amount,
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
                                        {bundle.products.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={`/products/${item.slug}`}
                                                className="group flex items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3 shadow-2xs transition-colors hover:border-[#ED2144] dark:border-white/10 dark:bg-[#1e281d]"
                                            >
                                                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-[#141c13]">
                                                    {item.cover_image ? (
                                                        <img
                                                            src={`/storage/${item.cover_image}`}
                                                            alt={item.title}
                                                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-400">
                                                            -
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <span className="block truncate text-[10px] font-medium text-zinc-400">
                                                        {item.category?.name ||
                                                            'Produk Digital'}
                                                    </span>
                                                    <h3 className="line-clamp-1 text-xs font-bold text-zinc-900 group-hover:text-[#ED2144] dark:text-white dark:group-hover:text-[#F85A89]">
                                                        {item.title}
                                                    </h3>
                                                    <p className="mt-0.5 text-xs font-semibold text-zinc-600 tabular-nums dark:text-zinc-300">
                                                        {(item.variations?.[0]
                                                            ?.price || 0) <= 0
                                                            ? 'Gratis'
                                                            : formatRupiah(
                                                                  item
                                                                      .variations?.[0]
                                                                      ?.price ||
                                                                      0,
                                                              )}
                                                    </p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>

                                    <div className="lg:col-span-3">
                                        <button
                                            type="button"
                                            disabled={addingId === bundle.id}
                                            onClick={() =>
                                                handleAddBundle(bundle.id)
                                            }
                                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#ED2144] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-[0.98] disabled:opacity-60"
                                        >
                                            <ShoppingBag className="h-4 w-4" />
                                            <span>
                                                {addingId === bundle.id
                                                    ? 'Menambahkan...'
                                                    : 'Beli Bundle Ini'}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </GuestLayout>
    );
}
