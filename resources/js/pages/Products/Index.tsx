import { Head, Link, router } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import {
    ArrowRight,
    Search,
    X,
    SlidersHorizontal,
    ChevronLeft,
    ChevronRight,
    Zap,
    Heart,
    Star,
} from 'lucide-react';
import { useState, FormEvent } from 'react';
import { AppSelect } from '@/components/ui/app-select';
import { useWishlist } from '@/hooks/use-wishlist';

type ProductVariation = {
    id: number;
    name: string;
    price: number;
    compare_at_price?: number | null;
};

type Product = {
    id: number;
    title: string;
    slug: string;
    description: string;
    cover_image: string | null;
    category: {
        id: number;
        name: string;
        slug: string;
    };
    variations: ProductVariation[];
    reviews_avg_rating?: number | null;
    reviews_count?: number;
};

type Category = {
    id: number;
    name: string;
    slug: string;
    products_count?: number;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type TagItem = {
    id: number;
    name: string;
    slug: string;
    products_count?: number;
};

type Props = {
    products: {
        data: Product[];
        links: PaginationLink[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
    };
    categories: Category[];
    tags?: TagItem[];
    filters: {
        search: string;
        category: string;
        tag?: string;
        min_price?: string;
        max_price?: string;
        min_rating?: string;
        sort: string;
    };
};

export default function Index({
    products,
    categories,
    tags = [],
    filters,
}: Props) {
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [minPrice, setMinPrice] = useState(filters.min_price || '');
    const [maxPrice, setMaxPrice] = useState(filters.max_price || '');

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({
            search: searchTerm,
            min_price: minPrice,
            max_price: maxPrice,
        });
    };

    const handleCategoryClick = (categorySlug: string) => {
        applyFilters({
            category: categorySlug === filters.category ? '' : categorySlug,
        });
    };

    const handleTagClick = (tagSlug: string) => {
        applyFilters({
            tag: tagSlug === filters.tag ? '' : tagSlug,
        });
    };

    const handleSortChange = (sortValue: string) => {
        applyFilters({ sort: sortValue });
    };

    const clearFilters = () => {
        setSearchTerm('');
        setMinPrice('');
        setMaxPrice('');
        router.get(
            '/products',
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const applyFilters = (
        newParams: Partial<{
            search: string;
            category: string;
            tag: string;
            min_price: string;
            max_price: string;
            min_rating: string;
            sort: string;
        }>,
    ) => {
        const query: Record<string, string> = {};

        const search =
            newParams.search !== undefined ? newParams.search : searchTerm;
        const category =
            newParams.category !== undefined
                ? newParams.category
                : filters.category;
        const tag =
            newParams.tag !== undefined ? newParams.tag : filters.tag || '';
        const nextMinPrice =
            newParams.min_price !== undefined ? newParams.min_price : minPrice;
        const nextMaxPrice =
            newParams.max_price !== undefined ? newParams.max_price : maxPrice;
        const nextMinRating =
            newParams.min_rating !== undefined
                ? newParams.min_rating
                : filters.min_rating || '';
        const sort =
            newParams.sort !== undefined ? newParams.sort : filters.sort;

        if (search) query.search = search;
        if (category) query.category = category;
        if (tag) query.tag = tag;
        if (nextMinPrice) query.min_price = nextMinPrice;
        if (nextMaxPrice) query.max_price = nextMaxPrice;
        if (nextMinRating) query.min_rating = nextMinRating;
        if (sort && sort !== 'latest') query.sort = sort;

        router.get('/products', query, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.category ||
        filters.tag ||
        filters.min_price ||
        filters.max_price ||
        filters.min_rating ||
        (filters.sort && filters.sort !== 'latest'),
    );

    return (
        <GuestLayout>
            <Head title="Katalog Produk Digital" />

            {/* Header Section */}
            <div className="relative overflow-hidden border-b border-zinc-200/80 bg-gradient-to-b from-rose-50/40 via-white to-white dark:border-white/10 dark:bg-gradient-to-br dark:from-[#081007] dark:via-[#141c13] dark:to-[#1e281d]">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -left-24 hidden h-72 w-72 rounded-full bg-[#ED2144]/12 blur-3xl dark:block"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 -bottom-24 hidden h-72 w-72 rounded-full bg-[#F85A89]/10 blur-3xl dark:block"
                />
                <div className="relative z-10 mx-auto max-w-7xl px-4 pt-8 pb-8 sm:px-6 sm:pt-10 md:pt-12 md:pb-10 lg:px-8">
                    <div className="max-w-3xl">
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-200/60 bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <Zap className="h-3.5 w-3.5 text-[#ED2144] dark:text-[#F85A89]" />
                            <span>
                                Worksheet, Template &amp; Web App Siap Pakai
                            </span>
                        </div>
                        <h1 className="mb-2.5 text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl dark:text-zinc-50">
                            Katalog Produk Digital
                        </h1>
                        <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                            Jelajahi worksheet PDF anak, template Google Sheet
                            UMKM, template desain Canva, serta web app siap
                            pakai untuk kebutuhan sehari-hari maupun bisnis.
                        </p>
                    </div>

                    {/* Search & Sort Controls Bar */}
                    <div className="mt-6 flex flex-col items-stretch justify-between gap-3.5 border-t border-zinc-100 pt-6 lg:flex-row lg:items-center dark:border-white/10">
                        {/* Search Input */}
                        <form
                            onSubmit={handleSearch}
                            className="relative max-w-lg flex-1"
                        >
                            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Cari worksheet, Google Sheet, Canva, web app..."
                                aria-label="Cari produk digital"
                                className="w-full rounded-full border border-zinc-200 bg-zinc-50 py-2.5 pr-10 pl-10 text-base text-zinc-900 placeholder-zinc-400 transition-all focus:ring-2 focus:ring-[#ED2144] focus:outline-none sm:text-sm dark:border-white/10 dark:bg-[#141c13]/90 dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchTerm('');
                                        applyFilters({ search: '' });
                                    }}
                                    aria-label="Hapus pencarian"
                                    className="absolute top-1/2 right-2.5 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-600 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </form>

                        {/* Sort & Advanced Filters */}
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex w-full items-center gap-2 sm:w-auto">
                                <input
                                    type="number"
                                    min="0"
                                    value={minPrice}
                                    onChange={(e) =>
                                        setMinPrice(e.target.value)
                                    }
                                    placeholder="Min Rp"
                                    aria-label="Harga minimum"
                                    className="min-w-0 flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-base text-zinc-900 placeholder-zinc-400 focus:ring-2 focus:ring-[#ED2144] focus:outline-none sm:w-28 sm:flex-none sm:text-xs dark:border-white/10 dark:bg-[#141c13]/90 dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                                />
                                <input
                                    type="number"
                                    min="0"
                                    value={maxPrice}
                                    onChange={(e) =>
                                        setMaxPrice(e.target.value)
                                    }
                                    placeholder="Maks Rp"
                                    aria-label="Harga maksimum"
                                    className="min-w-0 flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-base text-zinc-900 placeholder-zinc-400 focus:ring-2 focus:ring-[#ED2144] focus:outline-none sm:w-28 sm:flex-none sm:text-xs dark:border-white/10 dark:bg-[#141c13]/90 dark:text-[#f4f7f3] dark:placeholder-[#7f8e7c]"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyFilters({
                                            min_price: minPrice,
                                            max_price: maxPrice,
                                        })
                                    }
                                    className="shrink-0 cursor-pointer rounded-full bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                >
                                    Terapkan
                                </button>
                            </div>

                            <AppSelect
                                value={filters.min_rating || ''}
                                onChange={(val) =>
                                    applyFilters({ min_rating: val })
                                }
                                aria-label="Filter rating"
                                shape="pill"
                                size="sm"
                                tone="public"
                                className="w-auto min-w-[136px]"
                                popoverMinWidth={160}
                                options={[
                                    { value: '', label: 'Semua Rating' },
                                    { value: '4', label: 'Rating 4.0+' },
                                    { value: '4.5', label: 'Rating 4.5+' },
                                ]}
                            />

                            <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                <span>Urutkan:</span>
                            </div>
                            <AppSelect
                                value={filters.sort || 'latest'}
                                onChange={(val) => handleSortChange(val)}
                                aria-label="Urutkan produk"
                                shape="pill"
                                size="sm"
                                tone="public"
                                className="w-auto min-w-[152px]"
                                popoverMinWidth={176}
                                options={[
                                    { value: 'latest', label: 'Terbaru' },
                                    { value: 'popular', label: 'Terlaris' },
                                    {
                                        value: 'rating_desc',
                                        label: 'Rating Tertinggi',
                                    },
                                    { value: 'price_asc', label: 'Termurah' },
                                    { value: 'price_desc', label: 'Termahal' },
                                    {
                                        value: 'name_asc',
                                        label: 'Nama: A - Z',
                                    },
                                ]}
                            />
                        </div>
                    </div>

                    {/* Category Filter Pills */}
                    {categories.length > 0 && (
                        <div className="mt-6 flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleCategoryClick('')}
                                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                                    !filters.category
                                        ? 'bg-zinc-900 text-white shadow-sm dark:bg-[#f4f7f3] dark:text-[#081007]'
                                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:border dark:border-white/10 dark:bg-[#1e281d] dark:text-[#a1ae9e] dark:hover:bg-[#273425] dark:hover:text-[#f4f7f3]'
                                }`}
                            >
                                Semua Kategori
                            </button>
                            {categories.map((cat) => {
                                const isActive = filters.category === cat.slug;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() =>
                                            handleCategoryClick(cat.slug)
                                        }
                                        className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                                            isActive
                                                ? 'bg-[#ED2144] text-white shadow-sm'
                                                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:border dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]'
                                        }`}
                                    >
                                        <span>{cat.name}</span>
                                        {cat.products_count !== undefined && (
                                            <span
                                                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                                    isActive
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-zinc-200 text-zinc-500 dark:bg-[#141c13] dark:text-[#a1ae9e]'
                                                }`}
                                            >
                                                {cat.products_count}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="ml-auto flex cursor-pointer items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                                >
                                    <X className="h-3 w-3" />
                                    Reset Filter
                                </button>
                            )}
                        </div>
                    )}

                    {categories.length === 0 && hasActiveFilters && (
                        <div className="mt-4 flex justify-end">
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="flex cursor-pointer items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                            >
                                <X className="h-3 w-3" />
                                Reset Filter
                            </button>
                        </div>
                    )}

                    {/* Tag Filter Chips */}
                    {tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <span className="mr-1 text-[11px] font-medium text-zinc-500 dark:text-[#8e9b8b]">
                                Topik:
                            </span>
                            {tags.map((tagItem) => {
                                const isActive = filters.tag === tagItem.slug;
                                return (
                                    <button
                                        key={tagItem.id}
                                        type="button"
                                        onClick={() =>
                                            handleTagClick(tagItem.slug)
                                        }
                                        className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                            isActive
                                                ? 'border-[#ED2144] bg-rose-50 text-[#ED2144] dark:border-[#F85A89] dark:bg-rose-950/40 dark:text-[#F85A89]'
                                                : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/10 dark:bg-[#141c13] dark:text-[#a1ae9e] dark:hover:text-[#f4f7f3]'
                                        }`}
                                    >
                                        #{tagItem.name}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Catalog Grid Section */}
            <div className="min-h-[420px] bg-zinc-50/70 pt-8 pb-16 md:pt-10 md:pb-20 dark:bg-transparent">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Result count status */}
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>
                            Menampilkan <strong>{products.total}</strong> produk
                            digital
                        </span>
                        {filters.search && (
                            <span>
                                Hasil pencarian untuk: &ldquo;
                                <strong>{filters.search}</strong>&rdquo;
                            </span>
                        )}
                    </div>

                    {products.data.length > 0 ? (
                        <>
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
                                {products.data.map((product) => {
                                    const lowestPrice =
                                        product.variations?.length > 0
                                            ? Math.min(
                                                  ...product.variations.map(
                                                      (v) => v.price,
                                                  ),
                                              )
                                            : 0;
                                    const lowestVariation =
                                        product.variations?.find(
                                            (v) =>
                                                Number(v.price) === lowestPrice,
                                        );
                                    const lowestComparePrice =
                                        lowestVariation?.compare_at_price &&
                                        Number(
                                            lowestVariation.compare_at_price,
                                        ) > lowestPrice
                                            ? Number(
                                                  lowestVariation.compare_at_price,
                                              )
                                            : null;

                                    return (
                                        <div
                                            key={product.id}
                                            className="group relative flex flex-col rounded-3xl border border-zinc-200/80 bg-white p-4 shadow-xs transition-all duration-300 hover:border-zinc-300 hover:shadow-md dark:border-white/10 dark:bg-[#141c13] dark:hover:border-[#F85A89]/40"
                                        >
                                            {/* Wishlist Button (sibling, not nested inside Link) */}
                                            <div className="absolute top-7 right-7 z-20">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        void toggleWishlist(
                                                            product.id,
                                                            product.title,
                                                            product.slug,
                                                            Number(lowestPrice),
                                                        );
                                                    }}
                                                    className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full shadow-xs backdrop-blur-md transition-all hover:scale-110 active:scale-95 ${
                                                        isWishlisted(product.id)
                                                            ? 'bg-rose-50/90 text-rose-500 ring-1 ring-rose-200 dark:bg-rose-950/90 dark:ring-rose-800'
                                                            : 'bg-white/85 text-zinc-400 hover:text-rose-500 dark:bg-[#0d150b]/85'
                                                    }`}
                                                    title={
                                                        isWishlisted(product.id)
                                                            ? 'Hapus dari Wishlist'
                                                            : 'Simpan ke Wishlist'
                                                    }
                                                    aria-label={
                                                        isWishlisted(product.id)
                                                            ? 'Hapus dari Wishlist'
                                                            : 'Simpan ke Wishlist'
                                                    }
                                                >
                                                    <Heart
                                                        className={`h-4 w-4 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                                                    />
                                                </button>
                                            </div>

                                            <Link
                                                href={`/products/${product.slug}`}
                                                className="flex flex-1 flex-col"
                                            >
                                                {/* Thumbnail / Cover */}
                                                <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl border border-zinc-200/40 bg-zinc-100 dark:border-white/10 dark:bg-[#1e281d]">
                                                    {product.cover_image ? (
                                                        <img
                                                            src={`/storage/${product.cover_image}`}
                                                            alt={product.title}
                                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center bg-zinc-100 text-xs font-medium text-zinc-500 dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                                                            Tidak ada gambar
                                                        </div>
                                                    )}

                                                    <div className="absolute top-3 left-3 pr-12">
                                                        <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 shadow-xs backdrop-blur-md dark:bg-[#141c13]/90 dark:text-[#dce6d4]">
                                                            {product.category
                                                                ?.name ||
                                                                'Produk Digital'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Details */}
                                                <div className="flex flex-1 flex-col px-1">
                                                    {product.reviews_count &&
                                                    product.reviews_count >
                                                        0 ? (
                                                        <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                                                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                                            <span>
                                                                {Number(
                                                                    product.reviews_avg_rating ||
                                                                        0,
                                                                ).toFixed(1)}
                                                            </span>
                                                            <span className="font-normal text-zinc-400">
                                                                (
                                                                {
                                                                    product.reviews_count
                                                                }
                                                                )
                                                            </span>
                                                        </div>
                                                    ) : null}

                                                    <h3 className="mb-2 line-clamp-2 text-base leading-snug font-bold text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-zinc-50 dark:group-hover:text-[#F85A89]">
                                                        {product.title}
                                                    </h3>

                                                    <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-white/10">
                                                        <div>
                                                            <span className="block text-xs font-normal text-zinc-500 dark:text-[#8e9b8b]">
                                                                {lowestPrice <=
                                                                    0 &&
                                                                product
                                                                    .variations
                                                                    .length > 0
                                                                    ? 'Akses penuh'
                                                                    : 'Mulai dari'}
                                                            </span>
                                                            <div className="flex flex-wrap items-baseline gap-1.5">
                                                                {lowestPrice <=
                                                                    0 &&
                                                                product
                                                                    .variations
                                                                    .length >
                                                                    0 ? (
                                                                    <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                                                                        Gratis
                                                                    </span>
                                                                ) : (
                                                                    <>
                                                                        <span className="text-base font-bold text-zinc-900 tabular-nums dark:text-[#f4f7f3]">
                                                                            Rp{' '}
                                                                            {new Intl.NumberFormat(
                                                                                'id-ID',
                                                                            ).format(
                                                                                lowestPrice,
                                                                            )}
                                                                        </span>
                                                                        {lowestComparePrice !==
                                                                            null && (
                                                                            <span className="text-xs text-zinc-400 line-through dark:text-zinc-500">
                                                                                Rp{' '}
                                                                                {new Intl.NumberFormat(
                                                                                    'id-ID',
                                                                                ).format(
                                                                                    lowestComparePrice,
                                                                                )}
                                                                            </span>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 transition-all duration-300 group-hover:bg-[#ED2144] group-hover:text-white dark:bg-[#273425] dark:text-[#dce6d4]">
                                                            <ArrowRight className="h-4 w-4" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Pagination Controls */}
                            {products.last_page > 1 && (
                                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-200/80 pt-8 sm:flex-row dark:border-white/10">
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                        Halaman {products.current_page} dari{' '}
                                        {products.last_page} ({products.total}{' '}
                                        produk)
                                    </p>

                                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                                        {products.links.map((link, idx) => {
                                            // Handle Previous label
                                            const isPrevious =
                                                link.label.includes(
                                                    'Previous',
                                                ) ||
                                                link.label.includes('&laquo;');
                                            // Handle Next label
                                            const isNext =
                                                link.label.includes('Next') ||
                                                link.label.includes('&raquo;');

                                            if (!link.url) {
                                                return (
                                                    <span
                                                        key={idx}
                                                        className="cursor-not-allowed rounded-xl border border-transparent px-3 py-1.5 text-xs text-zinc-400 dark:text-zinc-600"
                                                    >
                                                        {isPrevious ? (
                                                            <ChevronLeft className="h-4 w-4" />
                                                        ) : isNext ? (
                                                            <ChevronRight className="h-4 w-4" />
                                                        ) : (
                                                            link.label
                                                        )}
                                                    </span>
                                                );
                                            }

                                            return (
                                                <Link
                                                    key={idx}
                                                    href={link.url}
                                                    preserveScroll
                                                    preserveState
                                                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                                                        link.active
                                                            ? 'bg-[#ED2144] font-semibold text-white shadow-xs'
                                                            : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:bg-[#1e281d]'
                                                    }`}
                                                >
                                                    {isPrevious ? (
                                                        <span className="flex items-center gap-1">
                                                            <ChevronLeft className="h-3.5 w-3.5" />{' '}
                                                            Sebelumnya
                                                        </span>
                                                    ) : isNext ? (
                                                        <span className="flex items-center gap-1">
                                                            Selanjutnya{' '}
                                                            <ChevronRight className="h-3.5 w-3.5" />
                                                        </span>
                                                    ) : (
                                                        link.label
                                                    )}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-zinc-300 bg-white p-8 py-24 text-center dark:border-white/15 dark:bg-[#141c13]">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                <Search className="h-6 w-6" />
                            </div>
                            <h3 className="text-lg font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                Produk Tidak Ditemukan
                            </h3>
                            <p className="mt-2 text-sm text-zinc-500 dark:text-[#a1ae9e]">
                                {filters.search
                                    ? `Tidak ada produk yang cocok dengan kata kunci "${filters.search}".`
                                    : 'Belum ada produk yang sesuai dengan filter ini.'}
                            </p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-6 inline-flex items-center justify-center rounded-full bg-zinc-900 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-[#f4f7f3] dark:text-[#081007]"
                                >
                                    Reset Filter
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </GuestLayout>
    );
}
