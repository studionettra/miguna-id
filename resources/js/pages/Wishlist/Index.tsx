import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import { Heart, ArrowRight, ShoppingBag, Bookmark, Star } from 'lucide-react';
import { useWishlist } from '@/hooks/use-wishlist';

type ProductVariation = {
    id: number;
    name: string;
    price: number;
};

type Product = {
    id: number;
    title: string;
    slug: string;
    description: string;
    cover_image: string | null;
    category?: {
        name: string;
    };
    variations?: ProductVariation[];
    reviews_avg_rating?: number | null;
    reviews_count?: number;
};

type Props = {
    products: Product[];
};

export default function WishlistIndex({ products }: Props) {
    const { auth } = usePage<any>().props;
    const { toggleWishlist, isWishlisted, initialized } = useWishlist();
    const [selectedVariations, setSelectedVariations] = useState<
        Record<number, number>
    >({});
    const [movingProductId, setMovingProductId] = useState<number | null>(null);

    const moveToCart = (product: Product) => {
        const variations = product.variations || [];
        if (variations.length === 0) {
            router.visit(`/products/${product.slug}`);
            return;
        }

        const variationId = selectedVariations[product.id] ?? variations[0].id;

        setMovingProductId(product.id);
        router.post(
            '/cart',
            {
                product_id: product.id,
                product_variation_id: variationId,
            },
            {
                preserveScroll: true,
                onFinish: () => setMovingProductId(null),
                onSuccess: () => {
                    if (isWishlisted(product.id)) {
                        void toggleWishlist(
                            product.id,
                            product.title,
                            product.slug,
                        );
                    }
                },
            },
        );
    };

    // If guest and URL does not have ids parameter, automatically reload with stored IDs
    useEffect(() => {
        if (!auth?.user && typeof window !== 'undefined') {
            const saved = localStorage.getItem('miguna_guest_wishlist_ids_v1');
            if (saved) {
                try {
                    const ids = JSON.parse(saved);
                    const currentUrl = new URL(window.location.href);
                    const urlIds = currentUrl.searchParams.get('ids');
                    const idsStr = ids.join(',');

                    if (ids.length > 0 && urlIds !== idsStr) {
                        router.get(
                            '/wishlist',
                            { ids: idsStr },
                            { preserveState: true, replace: true },
                        );
                    }
                } catch {
                    // ignore
                }
            }
        }
    }, [auth?.user]);

    const displayedProducts = initialized
        ? products.filter((p) => isWishlisted(p.id))
        : products;

    return (
        <GuestLayout>
            <Head title="Wishlist" />

            <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 md:pt-12 md:pb-20 lg:px-8">
                {/* Header */}
                <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end dark:border-white/10">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/20 ring-inset dark:bg-rose-950/40 dark:text-rose-300">
                            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                            <span>Produk Tersimpan</span>
                        </div>
                        <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl dark:text-white">
                            Wishlist
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                            Simpan produk digital pilihan Anda dan beli kapan
                            saja.
                        </p>
                    </div>

                    <Link
                        href="/products"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                    >
                        Lanjut Belanja di Katalog &rarr;
                    </Link>
                </div>

                {/* Guest Account Prompt */}
                {!auth?.user && displayedProducts.length > 0 && (
                    <div className="mb-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row dark:border-amber-800/60 dark:bg-amber-950/30">
                        <div className="flex items-center gap-3 text-left">
                            <Bookmark className="h-5 w-5 shrink-0 text-amber-600" />
                            <p className="text-xs text-amber-800 dark:text-amber-300">
                                <strong>Simpan Permanen:</strong> Wishlist saat
                                ini tersimpan di browser ini.
                                <Link
                                    href="/login"
                                    className="ml-1 font-bold underline hover:text-amber-950 dark:hover:text-white"
                                >
                                    Masuk
                                </Link>{' '}
                                atau{' '}
                                <Link
                                    href="/register"
                                    className="font-bold underline hover:text-amber-950 dark:hover:text-white"
                                >
                                    Daftar Akun
                                </Link>{' '}
                                agar tersimpan dan bisa dibuka dari perangkat
                                mana saja.
                            </p>
                        </div>
                    </div>
                )}

                {/* Product Grid */}
                {displayedProducts.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {displayedProducts.map((product) => {
                            const minPrice =
                                product.variations &&
                                product.variations.length > 0
                                    ? Math.min(
                                          ...product.variations.map(
                                              (v) => v.price,
                                          ),
                                      )
                                    : 0;

                            return (
                                <div
                                    key={product.id}
                                    className="group relative flex flex-col overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:border-white/10 dark:bg-[#141c13]"
                                >
                                    {/* Cover Image & Remove Button */}
                                    <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100 dark:bg-[#1e281d]">
                                        {product.cover_image ? (
                                            <img
                                                src={`/storage/${product.cover_image}`}
                                                alt={product.title}
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                                Tidak ada gambar
                                            </div>
                                        )}

                                        {/* Remove from Wishlist Button */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleWishlist(
                                                    product.id,
                                                    product.title,
                                                    product.slug,
                                                )
                                            }
                                            className="absolute top-3 right-3 cursor-pointer rounded-full bg-white/90 p-2 text-rose-500 shadow-sm backdrop-blur-xs transition-transform hover:scale-110 hover:bg-rose-50 active:scale-95 dark:bg-[#141c13]/90 dark:hover:bg-rose-950/40"
                                            title="Hapus dari wishlist"
                                            aria-label="Hapus dari wishlist"
                                        >
                                            <Heart className="h-4 w-4 fill-rose-500" />
                                        </button>

                                        {product.category && (
                                            <span className="absolute bottom-3 left-3 rounded-full bg-zinc-900/80 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs dark:bg-white/90 dark:text-zinc-900">
                                                {product.category.name}
                                            </span>
                                        )}
                                    </div>

                                    {/* Product Details */}
                                    <div className="flex flex-1 flex-col p-5">
                                        {/* Rating preview */}
                                        {product.reviews_count &&
                                        product.reviews_count > 0 ? (
                                            <div className="mb-2 flex items-center gap-1 text-xs font-semibold text-amber-500">
                                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                                <span>
                                                    {Number(
                                                        product.reviews_avg_rating ||
                                                            0,
                                                    ).toFixed(1)}
                                                </span>
                                                <span className="font-normal text-zinc-400">
                                                    ({product.reviews_count})
                                                </span>
                                            </div>
                                        ) : null}

                                        <h3 className="line-clamp-1 text-base font-bold tracking-tight text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-white dark:group-hover:text-[#F85A89]">
                                            <Link
                                                href={`/products/${product.slug}`}
                                            >
                                                {product.title}
                                            </Link>
                                        </h3>

                                        <p className="mt-1 mb-4 line-clamp-2 flex-1 text-xs text-zinc-500 dark:text-zinc-400">
                                            {product.description?.replace(
                                                /<[^>]*>?/gm,
                                                '',
                                            ) || 'Produk digital siap pakai.'}
                                        </p>

                                        <div className="mt-auto space-y-3 border-t border-zinc-100 pt-3 dark:border-white/10">
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <span className="block text-xs font-medium text-zinc-500 dark:text-[#8e9b8b]">
                                                        Mulai dari
                                                    </span>
                                                    <span className="text-base font-extrabold text-zinc-900 tabular-nums dark:text-white">
                                                        Rp{' '}
                                                        {new Intl.NumberFormat(
                                                            'id-ID',
                                                        ).format(minPrice)}
                                                    </span>
                                                </div>

                                                <Link
                                                    href={`/products/${product.slug}`}
                                                    className="inline-flex items-center justify-center rounded-full border border-zinc-200 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-white/15 dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                                >
                                                    Detail
                                                    <ArrowRight className="ml-1 h-3 w-3" />
                                                </Link>
                                            </div>

                                            {product.variations &&
                                                product.variations.length >
                                                    1 && (
                                                    <select
                                                        value={String(
                                                            selectedVariations[
                                                                product.id
                                                            ] ??
                                                                product
                                                                    .variations[0]
                                                                    .id,
                                                        )}
                                                        onChange={(e) =>
                                                            setSelectedVariations(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    [product.id]:
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                }),
                                                            )
                                                        }
                                                        aria-label={`Pilih varian ${product.title}`}
                                                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-800 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                                    >
                                                        {product.variations.map(
                                                            (v) => (
                                                                <option
                                                                    key={v.id}
                                                                    value={String(
                                                                        v.id,
                                                                    )}
                                                                >
                                                                    {v.name} -
                                                                    Rp{' '}
                                                                    {new Intl.NumberFormat(
                                                                        'id-ID',
                                                                    ).format(
                                                                        v.price,
                                                                    )}
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                )}

                                            <button
                                                type="button"
                                                disabled={
                                                    movingProductId ===
                                                        product.id ||
                                                    !product.variations ||
                                                    product.variations
                                                        .length === 0
                                                }
                                                onClick={() =>
                                                    moveToCart(product)
                                                }
                                                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#ED2144] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#d4193b] disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                <ShoppingBag className="h-3.5 w-3.5" />
                                                <span>
                                                    {movingProductId ===
                                                    product.id
                                                        ? 'Memindahkan...'
                                                        : 'Pindahkan ke Keranjang'}
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* Zero State */
                    <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-zinc-300 bg-white p-8 py-20 text-center shadow-xs dark:border-white/15 dark:bg-[#141c13]">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-8 ring-rose-50/50 dark:bg-rose-950/40 dark:ring-rose-950/20">
                            <Heart className="h-8 w-8" />
                        </div>
                        <h2 className="mb-2 text-xl font-bold text-zinc-900 dark:text-white">
                            Wishlist Anda Masih Kosong
                        </h2>
                        <p className="mx-auto mb-8 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                            Jelajahi produk digital kami, lalu klik ikon hati
                            untuk menyimpannya di sini.
                        </p>
                        <Link
                            href="/products"
                            className="inline-flex items-center justify-center rounded-full bg-[#ED2144] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-[#d4193b] active:scale-95"
                        >
                            Jelajahi Katalog Produk
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </div>
                )}
            </div>
        </GuestLayout>
    );
}
