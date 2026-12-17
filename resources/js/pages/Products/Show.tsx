import { Head, useForm, Link, router, usePage } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import { FormEvent, useEffect, useState } from 'react';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ShieldCheck,
    DownloadCloud,
    Share2,
    Link as LinkIcon,
    MessageCircle,
    Twitter,
    Mail,
    Facebook,
    FileText,
    History,
    Sliders,
    Zap,
    ExternalLink,
    Clock,
    Tag,
    ShoppingBag,
    Star,
    MessageSquare,
    Heart,
    BookOpen,
    Code2,
    Copy,
    Check,
    X,
} from 'lucide-react';
import { add } from '@/routes/cart';
import StarRating from '@/components/StarRating';
import { useWishlist } from '@/hooks/use-wishlist';
import { formatDateLong } from '@/lib/date';
import CountdownTimer from '@/components/CountdownTimer';
import { pushDataLayerEvent } from '@/lib/analytics';
import { hasCookieConsent, trackMetaEvent } from '@/lib/meta-pixel';

type ProductVariation = {
    id: number;
    name: string;
    price: number;
    platform_type?: 'gdrive' | 'gsheet' | 'canva' | 'webapp' | 'other' | string;
    access_strategy?: 'public_url' | 'gdrive_restricted' | string;
    requires_license_key?: boolean;
};

type ProductUpdate = {
    id: number;
    version: string;
    changelog: string;
    html_changelog?: string;
    published_at: string;
};

type ProductImage = {
    id: number;
    image_path: string;
    alt_text?: string | null;
};

type Product = {
    id: number;
    title: string;
    slug: string;
    description: string;
    meta_title?: string | null;
    meta_description?: string | null;
    cover_image: string | null;
    images?: ProductImage[];
    demo_url?: string | null;
    preview_pdf?: string | null;
    code_snippet?: string | null;
    code_snippet_lang?: string | null;
    category: {
        name: string;
    };
    variations: ProductVariation[];
    updates?: ProductUpdate[];
};

type Review = {
    id: number;
    customer_name: string;
    rating: number;
    comment: string;
    is_verified_buyer: boolean;
    created_at: string;
};

type ReviewsStats = {
    average: number;
    count: number;
    breakdown: {
        [key: number]: number;
    };
};

type BundleProduct = {
    id: number;
    title: string;
    slug: string;
    cover_image: string | null;
    category?: { name: string };
    variations: Array<{ id: number; name: string; price: number }>;
};

type Bundle = {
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

type Props = {
    product: Product;
    relatedProducts?: Product[];
    bundles?: Bundle[];
    reviews?: Review[];
    reviewsStats?: ReviewsStats;
    eligibleOrderItemId?: number | null;
    ownedEntitlements?: Record<number, number>;
};

export default function Show({
    product,
    relatedProducts = [],
    bundles = [],
    reviews = [],
    reviewsStats,
    eligibleOrderItemId,
    ownedEntitlements = {},
}: Props) {
    const { auth, site_settings } = usePage<any>().props;
    const isVerifiedMember = Boolean(auth?.user && auth.user.email_verified_at);
    const { isWishlisted, toggleWishlist } = useWishlist();
    const [isAddingBundle, setIsAddingBundle] = useState<number | null>(null);

    const handleAddBundle = (bundleId: number) => {
        const selectedBundle = bundles.find((b) => b.id === bundleId);
        setIsAddingBundle(bundleId);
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
                onFinish: () => setIsAddingBundle(null),
            },
        );
    };

    const { post, processing, data, setData } = useForm({
        product_id: product.id,
        product_variation_id: product.variations?.[0]?.id || '',
    });

    const {
        data: reviewData,
        setData: setReviewData,
        post: postReview,
        processing: reviewProcessing,
        reset: resetReview,
        errors: reviewErrors,
    } = useForm({
        order_item_id: eligibleOrderItemId || 0,
        rating: 5,
        comment: '',
    });

    const [isBuyingNow, setIsBuyingNow] = useState(false);
    const [isClaimingFree, setIsClaimingFree] = useState(false);
    const [flashSaleExpired, setFlashSaleExpired] = useState(false);

    useEffect(() => {
        setFlashSaleExpired(false);
    }, [site_settings?.flash_sale?.ends_at]);
    const [activeTab, setActiveTab] = useState<
        'desc' | 'specs' | 'updates' | 'reviews' | 'code'
    >('desc');
    const [showPdfModal, setShowPdfModal] = useState(false);
    const [activeImagePath, setActiveImagePath] = useState<string | null>(
        product.cover_image || product.images?.[0]?.image_path || null,
    );
    const [codeCopied, setCodeCopied] = useState(false);

    useEffect(() => {
        setActiveImagePath(
            product.cover_image || product.images?.[0]?.image_path || null,
        );
        setActiveTab('desc');
        setShowPdfModal(false);
    }, [product.id]);

    const galleryImages: Array<{ key: string; path: string; alt: string }> = [
        ...(product.cover_image
            ? [
                  {
                      key: 'cover',
                      path: product.cover_image,
                      alt: product.title,
                  },
              ]
            : []),
        ...(product.images?.map((img) => ({
            key: `img-${img.id}`,
            path: img.image_path,
            alt: img.alt_text || product.title,
        })) ?? []),
    ];
    const [copied, setCopied] = useState(false);
    const productUrl =
        typeof window !== 'undefined' ? window.location.href : '';

    const copyCodeToClipboard = () => {
        if (
            product.code_snippet &&
            typeof navigator !== 'undefined' &&
            navigator.clipboard?.writeText
        ) {
            navigator.clipboard
                .writeText(product.code_snippet)
                .then(() => {
                    setCodeCopied(true);
                    setTimeout(() => setCodeCopied(false), 2000);
                })
                .catch(() => {});
        }
    };

    const handleReviewSubmit = (e: FormEvent) => {
        e.preventDefault();
        postReview('/reviews', {
            preserveScroll: true,
            onSuccess: () => {
                resetReview('comment');
            },
        });
    };

    useEffect(() => {
        const initialPrice = Number(product.variations?.[0]?.price || 0);

        pushDataLayerEvent({
            event: 'view_item',
            ecommerce: {
                currency: 'IDR',
                value: initialPrice,
                items: [
                    {
                        item_id: product.slug,
                        item_name: product.title,
                        price: initialPrice,
                        item_category:
                            product.category?.name || 'Uncategorized',
                    },
                ],
            },
        });

        trackMetaEvent('ViewContent', {
            content_ids: [product.slug],
            content_name: product.title,
            content_category: product.category?.name || 'Uncategorized',
            content_type: 'product',
            value: initialPrice,
            currency: 'IDR',
        });
    }, [product]);

    const getSelectedVariation = () =>
        product.variations?.find(
            (v) => String(v.id) === String(data.product_variation_id),
        ) ?? product.variations?.[0];

    const trackAddToCart = () => {
        const chosen = getSelectedVariation();
        const price = Number(chosen?.price ?? 0);

        pushDataLayerEvent({
            event: 'add_to_cart',
            ecommerce: {
                currency: 'IDR',
                value: price,
                items: [
                    {
                        item_id: product.slug,
                        item_name: product.title,
                        item_variant: chosen?.name || undefined,
                        item_category:
                            product.category?.name || 'Uncategorized',
                        price,
                        quantity: 1,
                    },
                ],
            },
        });

        trackMetaEvent('AddToCart', {
            content_ids: [product.slug],
            content_name: product.title,
            content_type: 'product',
            value: price,
            currency: 'IDR',
        });
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(add.url(), {
            onSuccess: trackAddToCart,
        });
    };

    const handleBuyNow = () => {
        setIsBuyingNow(true);
        router.post(
            add.url(),
            {
                product_id: product.id,
                product_variation_id: data.product_variation_id,
                buy_now: 1,
            },
            {
                onSuccess: trackAddToCart,
                onFinish: () => setIsBuyingNow(false),
            },
        );
    };

    const handleClaimFree = (variationId: number) => {
        setIsClaimingFree(true);
        router.post(
            `/products/${product.id}/claim-free`,
            {
                product_variation_id: variationId,
                meta_consent_granted: hasCookieConsent(),
            },
            {
                onSuccess: (page: any) => {
                    const metaEvent = page?.props?.flash?.meta_event;
                    if (metaEvent?.event_name) {
                        trackMetaEvent(
                            metaEvent.event_name,
                            {
                                content_ids: metaEvent.content_ids || [
                                    product.slug,
                                ],
                                content_name:
                                    metaEvent.content_name || product.title,
                                content_type: 'product',
                                currency: 'IDR',
                                value: 0,
                            },
                            metaEvent.event_id,
                        );
                    }
                },
                onFinish: () => setIsClaimingFree(false),
            },
        );
    };

    const copyToClipboard = () => {
        if (
            typeof window !== 'undefined' &&
            typeof navigator !== 'undefined' &&
            navigator.clipboard?.writeText
        ) {
            navigator.clipboard
                .writeText(productUrl)
                .then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                })
                .catch(() => {});
        }
    };

    const hasVariations = Boolean(
        product.variations && product.variations.length > 0,
    );

    const shareLinks = {
        whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(product.title + ' ' + productUrl)}`,
        telegram: `https://t.me/share/url?url=${encodeURIComponent(productUrl)}&text=${encodeURIComponent(product.title)}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`,
        x: `https://twitter.com/intent/tweet?url=${encodeURIComponent(productUrl)}&text=${encodeURIComponent(product.title)}`,
        threads: `https://www.threads.net/intent/post?text=${encodeURIComponent(product.title + ' ' + productUrl)}`,
        email: `mailto:?subject=${encodeURIComponent(product.title)}&body=${encodeURIComponent('Lihat produk ini: ' + productUrl)}`,
    };

    const selectedVariation =
        product.variations?.find(
            (v) => v.id === Number(data.product_variation_id),
        ) || product.variations?.[0];

    const selectedOwnedEntitlementId = selectedVariation
        ? ownedEntitlements[selectedVariation.id]
        : undefined;

    const platformDeliveryLabel = (() => {
        switch (selectedVariation?.platform_type) {
            case 'gdrive':
                return selectedVariation?.access_strategy ===
                    'gdrive_restricted'
                    ? 'Tautan Google Drive Terbatas (Izin per Email Pembeli)'
                    : 'Tautan Google Drive (Folder / Dokumen PDF)';
            case 'gsheet':
                return 'Tautan Salin Template Google Sheet (/copy)';
            case 'canva':
                return 'Tautan Template Desain Canva (Siap Duplikasi)';
            case 'webapp':
                return 'Tautan Web App / Source Code / Repository Cloud';
            default:
                return 'Tautan Akses Digital Instan';
        }
    })();

    return (
        <GuestLayout>
            {product.meta_title ? (
                <Head>
                    <title>{product.meta_title}</title>
                </Head>
            ) : (
                <Head title={product.title} />
            )}

            <div className="min-h-screen bg-zinc-50/60 pb-20 dark:bg-transparent">
                <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 lg:px-8">
                    {/* Breadcrumbs Back */}
                    <div className="mb-8 flex items-center justify-between">
                        <Link
                            href="/products"
                            className="inline-flex items-center text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Kembali ke Katalog
                        </Link>
                        <span className="text-xs text-zinc-400">
                            Kategori:{' '}
                            <strong className="font-semibold text-zinc-700 dark:text-zinc-300">
                                {product.category?.name || 'Aset Digital'}
                            </strong>
                        </span>
                    </div>

                    <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-10 xl:gap-14">
                        {/* Left Column: Product Visual & Tabbed Info */}
                        <div className="mb-12 lg:col-span-8 lg:mb-0">
                            {/* Main Preview Frame */}
                            <div className="group relative mb-4 flex items-center justify-center overflow-hidden rounded-3xl border border-zinc-200/80 bg-white p-2 shadow-xs sm:p-4 dark:border-white/10 dark:bg-[#141c13]">
                                {activeImagePath ? (
                                    <img
                                        src={`/storage/${activeImagePath}`}
                                        alt={product.title}
                                        className="h-auto max-h-[540px] w-full rounded-2xl bg-zinc-50 object-contain dark:bg-[#0d150b]"
                                    />
                                ) : (
                                    <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl bg-zinc-100 font-mono text-sm text-zinc-400 dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                                        Tidak ada gambar
                                    </div>
                                )}

                                {/* Bottom Action Buttons Overlay */}
                                <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-10 flex flex-wrap items-center justify-between gap-2">
                                    <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                                        {product.preview_pdf && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowPdfModal(true)
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-rose-600/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-rose-700 active:scale-95"
                                            >
                                                <BookOpen className="h-3.5 w-3.5" />
                                                <span>Baca Cuplikan PDF</span>
                                            </button>
                                        )}
                                        {product.code_snippet && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActiveTab('code');
                                                    const tabElem =
                                                        document.getElementById(
                                                            'product-tabs',
                                                        );
                                                    if (tabElem)
                                                        tabElem.scrollIntoView({
                                                            behavior: 'smooth',
                                                        });
                                                }}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-zinc-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-zinc-950 active:scale-95 dark:bg-[#1e281d]/95 dark:hover:bg-[#273425]"
                                            >
                                                <Code2 className="h-3.5 w-3.5 text-emerald-400" />
                                                <span>Cuplikan Kode</span>
                                            </button>
                                        )}
                                    </div>

                                    {product.demo_url && (
                                        <a
                                            href={product.demo_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="pointer-events-auto ml-auto inline-flex items-center gap-1.5 rounded-full bg-zinc-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-zinc-950 active:scale-95 dark:bg-white/95 dark:text-zinc-900 dark:hover:bg-white"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5 text-[#ED2144] dark:text-[#F85A89]" />
                                            <span>Lihat Demo</span>
                                        </a>
                                    )}
                                </div>

                                {/* Floating Wishlist Button */}
                                <div className="absolute top-4 right-4 z-10">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toggleWishlist(
                                                product.id,
                                                product.title,
                                            )
                                        }
                                        className={`cursor-pointer rounded-full p-3 shadow-md backdrop-blur-md transition-all hover:scale-110 active:scale-95 ${
                                            isWishlisted(product.id)
                                                ? 'bg-rose-50/95 text-rose-500 ring-2 ring-rose-300 dark:bg-rose-950/90 dark:ring-rose-800'
                                                : 'bg-white/90 text-zinc-400 hover:text-rose-500 dark:bg-[#0d150b]/90'
                                        }`}
                                        title={
                                            isWishlisted(product.id)
                                                ? 'Hapus dari Wishlist'
                                                : 'Simpan ke Wishlist'
                                        }
                                        aria-label="Wishlist"
                                    >
                                        <Heart
                                            className={`h-5 w-5 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                                        />
                                    </button>
                                </div>
                            </div>

                            {galleryImages.length > 1 && (
                                <div className="mb-8 flex gap-3 overflow-x-auto pb-1">
                                    {galleryImages.map((img) => {
                                        const isSelected =
                                            activeImagePath === img.path;
                                        return (
                                            <button
                                                key={img.key}
                                                type="button"
                                                onClick={() =>
                                                    setActiveImagePath(img.path)
                                                }
                                                className={`h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                                                    isSelected
                                                        ? 'border-[#ED2144] ring-2 ring-[#ED2144]/20'
                                                        : 'border-zinc-200 opacity-70 hover:opacity-100 dark:border-white/10'
                                                }`}
                                            >
                                                <img
                                                    src={`/storage/${img.path}`}
                                                    alt={img.alt}
                                                    className="h-full w-full object-cover"
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Structured Tabs Bar */}
                            <div
                                id="product-tabs"
                                className="mb-8 flex scrollbar-none gap-6 overflow-x-auto border-b border-zinc-200 dark:border-white/10"
                            >
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('desc')}
                                    className={`relative flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'desc'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <FileText className="h-4 w-4" />
                                    Deskripsi & Fitur
                                    {activeTab === 'desc' && (
                                        <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#ED2144] dark:bg-[#F85A89]" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('specs')}
                                    className={`relative flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'specs'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <Sliders className="h-4 w-4" />
                                    Spesifikasi & Berkas
                                    {activeTab === 'specs' && (
                                        <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#ED2144] dark:bg-[#F85A89]" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('updates')}
                                    className={`relative flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'updates'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <History className="h-4 w-4" />
                                    Catatan Rilis
                                    {product.updates &&
                                        product.updates.length > 0 && (
                                            <span className="py-0.2 rounded-full bg-rose-100 px-1.5 text-[10px] font-bold text-[#ED2144] dark:bg-rose-950/50 dark:text-[#F85A89]">
                                                {product.updates.length}
                                            </span>
                                        )}
                                    {activeTab === 'updates' && (
                                        <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#ED2144] dark:bg-[#F85A89]" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('reviews')}
                                    className={`relative flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'reviews'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <Star className="h-4 w-4" />
                                    Ulasan Pembeli
                                    {reviewsStats && reviewsStats.count > 0 && (
                                        <span className="py-0.2 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                            {reviewsStats.count}
                                        </span>
                                    )}
                                    {activeTab === 'reviews' && (
                                        <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#ED2144] dark:bg-[#F85A89]" />
                                    )}
                                </button>

                                {product.code_snippet && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('code')}
                                        className={`relative flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                            activeTab === 'code'
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                        }`}
                                    >
                                        <Code2 className="h-4 w-4 text-emerald-500" />
                                        Cuplikan Kode & Sandbox
                                        <span className="py-0.2 rounded-full bg-emerald-100 px-1.5 text-[10px] font-bold text-emerald-800 uppercase dark:bg-emerald-950/60 dark:text-emerald-300">
                                            {product.code_snippet_lang ||
                                                'Code'}
                                        </span>
                                        {activeTab === 'code' && (
                                            <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                                        )}
                                    </button>
                                )}
                            </div>

                            {/* Tab 1: Description Content */}
                            {activeTab === 'desc' && (
                                <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                        <FileText className="h-5 w-5 text-[#ED2144] dark:text-[#F85A89]" />
                                        Detail Produk
                                    </h2>
                                    <div
                                        className="prose prose-zinc dark:prose-invert max-w-none text-base leading-relaxed text-zinc-600 dark:text-[#dce6d4]"
                                        dangerouslySetInnerHTML={{
                                            __html:
                                                product.description ||
                                                '<p>Tidak ada rincian deskripsi tambahan.</p>',
                                        }}
                                    />
                                </div>
                            )}

                            {/* Tab 2: Specifications & Deliverables */}
                            {activeTab === 'specs' && (
                                <div className="space-y-6 rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                        Spesifikasi & Yang Anda Dapatkan
                                    </h2>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="rounded-2xl border border-zinc-200/50 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#1e281d]">
                                            <span className="mb-1 block text-xs text-zinc-400 dark:text-[#a1ae9e]">
                                                Format Pengiriman
                                            </span>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                {platformDeliveryLabel}
                                            </p>
                                        </div>
                                        <div className="rounded-2xl border border-zinc-200/50 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#1e281d]">
                                            <span className="mb-1 block text-xs text-zinc-400 dark:text-[#a1ae9e]">
                                                Kategori Produk
                                            </span>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                {product.category?.name ||
                                                    'Produk Digital'}
                                            </p>
                                        </div>
                                        <div className="rounded-2xl border border-zinc-200/50 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#1e281d]">
                                            <span className="mb-1 block text-xs text-zinc-400 dark:text-[#a1ae9e]">
                                                Pembaruan Versi
                                            </span>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                Tersedia di Halaman Produk &amp;
                                                Dasbor Member
                                            </p>
                                        </div>
                                        <div className="rounded-2xl border border-zinc-200/50 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#1e281d]">
                                            <span className="mb-1 block text-xs text-zinc-400 dark:text-[#a1ae9e]">
                                                Hak Penggunaan &amp; Akses
                                            </span>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                {selectedVariation?.requires_license_key
                                                    ? 'Dilengkapi Kunci Lisensi Aktivasi'
                                                    : 'Sesuai Lisensi Varian yang Dipilih'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-6 space-y-2 rounded-2xl border border-rose-200/50 bg-rose-50/60 p-5 text-xs text-zinc-600 sm:text-sm dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-zinc-300">
                                        <h4 className="flex items-center gap-2 font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                            <ShieldCheck className="h-4 w-4" />
                                            Panduan Akses Produk
                                        </h4>
                                        <p>
                                            Setelah pembayaran dikonfirmasi
                                            lunas, tautan akses produk tersedia
                                            langsung di halaman status pesanan
                                            dan dasbor member Anda. Untuk produk
                                            Google Drive terbatas, masukkan
                                            email Google Anda saat checkout agar
                                            sistem memberikan izin baca secara
                                            otomatis.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Tab 3: Changelog Timeline */}
                            {activeTab === 'updates' && (
                                <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <h2 className="mb-6 text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                        Riwayat Pembaruan & Catatan Rilis
                                    </h2>

                                    {product.updates &&
                                    product.updates.length > 0 ? (
                                        <div className="relative space-y-6 before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-zinc-200 dark:before:bg-white/10">
                                            {product.updates.map((update) => (
                                                <div
                                                    key={update.id}
                                                    className="group relative pl-9"
                                                >
                                                    <div className="absolute top-1.5 left-2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-4 border-white bg-[#ED2144] ring-2 ring-[#ED2144]/20 dark:border-[#141c13]" />

                                                    <div className="rounded-2xl border border-zinc-200/60 bg-zinc-50 p-5 dark:border-white/10 dark:bg-[#1e281d]">
                                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                            <span className="inline-flex items-center rounded-lg bg-[#ED2144] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                                                                {update.version}
                                                            </span>
                                                            {update.published_at && (
                                                                <span className="flex items-center gap-1 text-xs text-zinc-400">
                                                                    <Clock className="h-3.5 w-3.5" />
                                                                    {formatDateLong(
                                                                        update.published_at,
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div
                                                            className="prose prose-sm dark:prose-invert mt-2 text-zinc-600 dark:text-zinc-300"
                                                            dangerouslySetInnerHTML={{
                                                                __html:
                                                                    update.html_changelog ||
                                                                    update.changelog,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="py-12 text-center text-zinc-400 dark:text-zinc-500">
                                            <History className="mx-auto mb-2 h-10 w-10 opacity-50" />
                                            <p className="text-sm font-medium">
                                                Ini merupakan rilis stabil versi
                                                awal.
                                            </p>
                                            <p className="mt-1 text-xs">
                                                Pembaruan di masa mendatang akan
                                                dicatat di sini secara
                                                transparan.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Tab 4: Reviews Content */}
                            {activeTab === 'reviews' && (
                                <div className="space-y-8 rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <div>
                                        <h2 className="mb-2 text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                            Ulasan & Rating Pembeli
                                        </h2>
                                        <p className="text-sm text-zinc-500 dark:text-[#a1ae9e]">
                                            Pengalaman nyata dari pelanggan yang
                                            telah membeli produk ini.
                                        </p>
                                    </div>

                                    {/* Score & Breakdown Summary */}
                                    <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-zinc-200/60 bg-zinc-50 p-6 md:grid-cols-12 dark:border-white/10 dark:bg-[#1e281d]">
                                        {/* Big Score */}
                                        <div className="border-zinc-200 text-center md:col-span-4 md:border-r md:pr-6 dark:border-white/10">
                                            <div className="text-5xl font-black tracking-tight text-zinc-900 dark:text-white">
                                                {reviewsStats?.average
                                                    ? reviewsStats.average.toFixed(
                                                          1,
                                                      )
                                                    : '0.0'}
                                            </div>
                                            <div className="mt-2 flex justify-center">
                                                <StarRating
                                                    rating={
                                                        reviewsStats?.average ||
                                                        0
                                                    }
                                                    size="md"
                                                />
                                            </div>
                                            <p className="mt-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                                Berdasarkan{' '}
                                                {reviewsStats?.count || 0}{' '}
                                                ulasan
                                            </p>
                                            <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700 dark:border-green-800/60 dark:bg-green-950/40 dark:text-green-300">
                                                <ShieldCheck className="h-3.5 w-3.5" />
                                                Pembeli Terverifikasi
                                            </div>
                                        </div>

                                        {/* Rating Breakdown Bars */}
                                        <div className="space-y-2 md:col-span-8">
                                            {[5, 4, 3, 2, 1].map((star) => {
                                                const count =
                                                    reviewsStats?.breakdown?.[
                                                        star
                                                    ] || 0;
                                                const total =
                                                    reviewsStats?.count || 0;
                                                const percentage =
                                                    total > 0
                                                        ? Math.round(
                                                              (count / total) *
                                                                  100,
                                                          )
                                                        : 0;

                                                return (
                                                    <div
                                                        key={star}
                                                        className="flex items-center gap-3 text-xs"
                                                    >
                                                        <span className="flex w-8 items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-300">
                                                            {star}{' '}
                                                            <Star className="inline h-3 w-3 fill-amber-400 text-amber-400" />
                                                        </span>
                                                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-[#273425]">
                                                            <div
                                                                className="h-full rounded-full bg-amber-400 transition-all duration-500"
                                                                style={{
                                                                    width: `${percentage}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="w-12 text-right font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                                            {count} (
                                                            {percentage}%)
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Submit Review Box (If Eligible) */}
                                    {eligibleOrderItemId && (
                                        <div className="rounded-2xl border border-rose-200/60 bg-rose-50/60 p-6 dark:border-rose-900/40 dark:bg-rose-950/20">
                                            <h3 className="mb-1 text-base font-bold text-zinc-900 dark:text-white">
                                                Tulis Ulasan Anda
                                            </h3>
                                            <p className="mb-4 text-xs text-zinc-600 dark:text-zinc-400">
                                                Bagikan pengalaman Anda
                                                menggunakan template/aset ini
                                                untuk membantu calon pembeli
                                                lainnya.
                                            </p>

                                            <form
                                                onSubmit={handleReviewSubmit}
                                                className="space-y-4"
                                            >
                                                <div>
                                                    <label className="mb-1.5 block text-xs font-semibold tracking-wider text-zinc-700 uppercase dark:text-zinc-300">
                                                        Pilih Rating
                                                    </label>
                                                    <StarRating
                                                        rating={
                                                            reviewData.rating
                                                        }
                                                        size="lg"
                                                        interactive
                                                        onChange={(r) =>
                                                            setReviewData(
                                                                'rating',
                                                                r,
                                                            )
                                                        }
                                                    />
                                                    {reviewErrors.rating && (
                                                        <p className="mt-1 text-xs text-red-500">
                                                            {
                                                                reviewErrors.rating
                                                            }
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="mb-1.5 block text-xs font-semibold tracking-wider text-zinc-700 uppercase dark:text-zinc-300">
                                                        Komentar Ulasan
                                                    </label>
                                                    <textarea
                                                        rows={3}
                                                        value={
                                                            reviewData.comment
                                                        }
                                                        onChange={(e) =>
                                                            setReviewData(
                                                                'comment',
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Apa yang paling Anda sukai dari produk ini? Ceritakan kemudahan penggunaannya..."
                                                        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:ring-2 focus:ring-[#ED2144] focus:outline-hidden dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                                        required
                                                    />
                                                    {reviewErrors.comment && (
                                                        <p className="mt-1 text-xs text-red-500">
                                                            {
                                                                reviewErrors.comment
                                                            }
                                                        </p>
                                                    )}
                                                </div>

                                                <button
                                                    type="submit"
                                                    disabled={reviewProcessing}
                                                    className="inline-flex items-center justify-center rounded-full bg-[#ED2144] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#d4193b] disabled:opacity-50"
                                                >
                                                    {reviewProcessing
                                                        ? 'Mengirim Ulasan...'
                                                        : 'Kirim Ulasan'}
                                                </button>
                                            </form>
                                        </div>
                                    )}

                                    {/* Reviews List */}
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-bold tracking-wider text-zinc-500 uppercase">
                                            Semua Ulasan ({reviews?.length || 0}
                                            )
                                        </h3>

                                        {reviews && reviews.length > 0 ? (
                                            <div className="divide-y divide-zinc-100 dark:divide-white/10">
                                                {reviews.map((rev) => (
                                                    <div
                                                        key={rev.id}
                                                        className="space-y-2 py-5 first:pt-0 last:pb-0"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-[#ED2144] to-[#F85A89] text-xs font-bold text-white uppercase">
                                                                    {rev.customer_name.charAt(
                                                                        0,
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-sm font-bold text-zinc-900 dark:text-white">
                                                                            {
                                                                                rev.customer_name
                                                                            }
                                                                        </span>
                                                                        {rev.is_verified_buyer && (
                                                                            <span className="inline-flex items-center gap-0.5 rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-400">
                                                                                <CheckCircle2 className="h-3 w-3" />
                                                                                Terverifikasi
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <span className="text-xs text-zinc-400">
                                                                {formatDateLong(
                                                                    rev.created_at,
                                                                )}
                                                            </span>
                                                        </div>

                                                        <StarRating
                                                            rating={rev.rating}
                                                            size="sm"
                                                        />

                                                        <p className="pt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                                                            {rev.comment}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : selectedVariation &&
                                          Number(selectedVariation.price) <=
                                              0 &&
                                          isVerifiedMember ? (
                                            <div className="space-y-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleClaimFree(
                                                            selectedVariation.id,
                                                        )
                                                    }
                                                    disabled={
                                                        !hasVariations ||
                                                        isClaimingFree
                                                    }
                                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <Zap className="h-4 w-4 fill-white" />
                                                    {isClaimingFree
                                                        ? 'Memproses Klaim...'
                                                        : 'Klaim Gratis Sekarang'}
                                                </button>
                                                {product.demo_url && (
                                                    <a
                                                        href={product.demo_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        Lihat Demo
                                                    </a>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="rounded-2xl border border-dashed border-zinc-200 p-6 py-12 text-center text-zinc-400 dark:border-white/15">
                                                <Star className="mx-auto mb-2 h-10 w-10 text-amber-400 opacity-30" />
                                                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                                                    Belum ada ulasan untuk
                                                    produk ini
                                                </p>
                                                <p className="mt-1 text-xs text-zinc-400">
                                                    Jadilah pembeli pertama yang
                                                    memberikan ulasan setelah
                                                    menyelesaikan transaksi!
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Tab 5: Code Snippet & Sandbox */}
                            {activeTab === 'code' && product.code_snippet && (
                                <div className="animate-in fade-in overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl duration-200">
                                    {/* Terminal Header */}
                                    <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3.5">
                                        <div className="flex items-center gap-2">
                                            <div className="h-3 w-3 rounded-full bg-rose-500/80" />
                                            <div className="h-3 w-3 rounded-full bg-amber-500/80" />
                                            <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
                                            <span className="ml-2 font-mono text-xs font-medium text-zinc-400">
                                                preview.
                                                {product.code_snippet_lang ||
                                                    'txt'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="rounded-md border border-emerald-800/60 bg-emerald-950/60 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-emerald-400/90 uppercase">
                                                {product.code_snippet_lang ||
                                                    'Code'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={copyCodeToClipboard}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-all hover:bg-zinc-700 hover:text-white active:scale-95"
                                                title="Salin kode ke clipboard"
                                            >
                                                {codeCopied ? (
                                                    <>
                                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                                        <span className="font-semibold text-emerald-400">
                                                            Tersalin!
                                                        </span>
                                                    </>
                                                ) : selectedVariation &&
                                                  Number(
                                                      selectedVariation.price,
                                                  ) <= 0 &&
                                                  isVerifiedMember ? (
                                                    <div className="space-y-2.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleClaimFree(
                                                                    selectedVariation.id,
                                                                )
                                                            }
                                                            disabled={
                                                                !hasVariations ||
                                                                isClaimingFree
                                                            }
                                                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <Zap className="h-4 w-4 fill-white" />
                                                            {isClaimingFree
                                                                ? 'Memproses Klaim...'
                                                                : 'Klaim Gratis Sekarang'}
                                                        </button>
                                                        {product.demo_url && (
                                                            <a
                                                                href={
                                                                    product.demo_url
                                                                }
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                            >
                                                                <ExternalLink className="h-3.5 w-3.5" />
                                                                Lihat Demo
                                                            </a>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <>
                                                        <Copy className="h-3.5 w-3.5" />
                                                        <span>Salin Kode</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Code Content */}
                                    <div className="max-h-[520px] overflow-x-auto bg-zinc-950/95 p-5 font-mono text-sm leading-relaxed text-zinc-200 sm:p-6">
                                        <pre className="selection:bg-[#ED2144]/40 selection:text-white">
                                            <code>{product.code_snippet}</code>
                                        </pre>
                                    </div>

                                    {/* Sandbox Footer Info */}
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 bg-zinc-900/60 p-4 text-xs text-zinc-400">
                                        <p className="flex items-center gap-1.5">
                                            <Code2 className="h-3.5 w-3.5 text-amber-400" />
                                            Struktur & cuplikan kode sumber yang
                                            disertakan pada produk ini.
                                        </p>
                                        {product.demo_url && (
                                            <a
                                                href={product.demo_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-1 font-semibold text-[#F85A89] hover:text-rose-300"
                                            >
                                                Coba Demo Aplikasi Lengkap{' '}
                                                <ExternalLink className="h-3 w-3" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Sering Dibeli Bersama / Bundle Hemat Section */}
                            {bundles && bundles.length > 0 && (
                                <div className="mt-12 space-y-6">
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-2.5 rounded-full bg-[#ED2144]" />
                                        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                                            Paket Bundle Hemat
                                        </h2>
                                    </div>
                                    {bundles.map((bundle) => (
                                        <div
                                            key={bundle.id}
                                            className="relative overflow-hidden rounded-3xl border border-rose-200/80 bg-gradient-to-br from-white to-rose-50/40 p-6 shadow-xs sm:p-8 dark:border-rose-900/50 dark:from-[#141c13] dark:to-rose-950/25"
                                        >
                                            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                                <div>
                                                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#ED2144] px-3 py-1 text-xs font-bold text-white shadow-xs">
                                                        <Tag className="h-3.5 w-3.5 text-amber-300" />
                                                        <span>
                                                            Hemat{' '}
                                                            {
                                                                bundle.discount_percentage
                                                            }
                                                            %
                                                        </span>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                                                        {bundle.name}
                                                    </h3>
                                                    {bundle.description && (
                                                        <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
                                                            {bundle.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Items Row & Pricing CTA */}
                                            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                                                <div className="flex flex-col items-center gap-3 overflow-x-auto pb-2 sm:flex-row sm:gap-4 lg:col-span-8">
                                                    {bundle.products.map(
                                                        (item, idx) => (
                                                            <div
                                                                key={item.id}
                                                                className="flex w-full items-center gap-3 sm:w-auto sm:gap-4"
                                                            >
                                                                <Link
                                                                    href={`/products/${item.slug}`}
                                                                    className="group/item flex w-full items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3 text-center shadow-xs transition-all hover:border-[#ED2144] sm:w-36 sm:flex-col dark:border-white/10 dark:bg-[#1e281d]"
                                                                >
                                                                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:h-20 sm:w-28 dark:bg-[#141c13]">
                                                                        {item.cover_image ? (
                                                                            <img
                                                                                src={`/storage/${item.cover_image}`}
                                                                                alt={
                                                                                    item.title
                                                                                }
                                                                                className="h-full w-full object-cover transition-transform group-hover/item:scale-105"
                                                                            />
                                                                        ) : selectedVariation &&
                                                                          Number(
                                                                              selectedVariation.price,
                                                                          ) <=
                                                                              0 &&
                                                                          isVerifiedMember ? (
                                                                            <div className="space-y-2.5">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        handleClaimFree(
                                                                                            selectedVariation.id,
                                                                                        )
                                                                                    }
                                                                                    disabled={
                                                                                        !hasVariations ||
                                                                                        isClaimingFree
                                                                                    }
                                                                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                                                >
                                                                                    <Zap className="h-4 w-4 fill-white" />
                                                                                    {isClaimingFree
                                                                                        ? 'Memproses Klaim...'
                                                                                        : 'Klaim Gratis Sekarang'}
                                                                                </button>
                                                                                {product.demo_url && (
                                                                                    <a
                                                                                        href={
                                                                                            product.demo_url
                                                                                        }
                                                                                        target="_blank"
                                                                                        rel="noopener noreferrer"
                                                                                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                                                    >
                                                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                                                        Lihat
                                                                                        Demo
                                                                                    </a>
                                                                                )}
                                                                            </div>
                                                                        ) : (
                                                                            <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-zinc-400">
                                                                                Tidak
                                                                                ada
                                                                                gambar
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex-1 text-left sm:text-center">
                                                                        <h4 className="line-clamp-2 text-xs leading-tight font-semibold text-zinc-800 dark:text-zinc-200">
                                                                            {
                                                                                item.title
                                                                            }
                                                                        </h4>
                                                                        <p className="mt-1 text-xs font-bold text-[#ED2144] dark:text-[#F85A89]">
                                                                            Rp{' '}
                                                                            {new Intl.NumberFormat(
                                                                                'id-ID',
                                                                            ).format(
                                                                                item
                                                                                    .variations?.[0]
                                                                                    ?.price ||
                                                                                    0,
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                </Link>
                                                                {idx <
                                                                    bundle
                                                                        .products
                                                                        .length -
                                                                        1 && (
                                                                    <div className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-base font-bold text-[#ED2144] sm:flex dark:bg-rose-900/60 dark:text-[#F85A89]">
                                                                        +
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ),
                                                    )}
                                                </div>

                                                <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 lg:col-span-4 dark:border-white/10 dark:bg-[#1e281d]">
                                                    <div className="space-y-0.5">
                                                        <span className="block text-[11px] font-medium text-zinc-400">
                                                            Harga Normal:
                                                        </span>
                                                        <span className="text-xs text-zinc-400 line-through">
                                                            Rp{' '}
                                                            {new Intl.NumberFormat(
                                                                'id-ID',
                                                            ).format(
                                                                bundle.regular_price,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                            Hemat Rp{' '}
                                                            {new Intl.NumberFormat(
                                                                'id-ID',
                                                            ).format(
                                                                bundle.savings_amount,
                                                            )}
                                                        </span>
                                                        <span className="text-2xl font-black text-zinc-900 dark:text-white">
                                                            Rp{' '}
                                                            {new Intl.NumberFormat(
                                                                'id-ID',
                                                            ).format(
                                                                bundle.discounted_price,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleAddBundle(
                                                                bundle.id,
                                                            )
                                                        }
                                                        disabled={
                                                            isAddingBundle ===
                                                            bundle.id
                                                        }
                                                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ED2144] px-4 py-3 text-xs font-bold text-white shadow-md transition-all hover:bg-[#d4193b] active:scale-[0.98] disabled:opacity-75"
                                                    >
                                                        <ShoppingBag className="h-4 w-4" />
                                                        <span>
                                                            {isAddingBundle ===
                                                            bundle.id
                                                                ? 'Menambahkan...'
                                                                : 'Beli Paket Sekaligus'}
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Checkout Card, Variation Selector & Trust Signals (Sticky) */}
                        <div className="sticky top-24 lg:col-span-4">
                            <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs md:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                <div className="mb-6 border-b border-zinc-100 pb-6 dark:border-white/10">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                        <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] ring-1 ring-[#ED2144]/15 ring-inset dark:bg-rose-950/30 dark:text-[#F85A89]">
                                            {product.category?.name ||
                                                'Aset Digital'}
                                        </span>
                                        {site_settings?.flash_sale?.is_active &&
                                            site_settings?.flash_sale
                                                ?.ends_at &&
                                            !flashSaleExpired && (
                                                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-xs text-amber-700 dark:text-amber-300">
                                                    <CountdownTimer
                                                        targetDate={
                                                            site_settings
                                                                .flash_sale
                                                                .ends_at
                                                        }
                                                        variant="compact"
                                                        onExpire={() =>
                                                            setFlashSaleExpired(
                                                                true,
                                                            )
                                                        }
                                                    />
                                                </div>
                                            )}
                                    </div>

                                    {/* Star Rating Badge */}
                                    <div className="mb-2">
                                        {reviewsStats &&
                                        reviewsStats.count > 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActiveTab('reviews');
                                                    window.scrollTo({
                                                        top: 400,
                                                        behavior: 'smooth',
                                                    });
                                                }}
                                                className="group inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:text-[#ED2144] dark:text-zinc-300 dark:hover:text-[#F85A89]"
                                            >
                                                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                                                <span className="font-bold text-zinc-900 dark:text-white">
                                                    {reviewsStats.average.toFixed(
                                                        1,
                                                    )}
                                                </span>
                                                <span className="text-zinc-400">
                                                    ({reviewsStats.count}{' '}
                                                    ulasan)
                                                </span>
                                                <span className="ml-1 text-[#ED2144] group-hover:underline dark:text-[#F85A89]">
                                                    Lihat Ulasan &rarr;
                                                </span>
                                            </button>
                                        ) : selectedVariation &&
                                          Number(selectedVariation.price) <=
                                              0 &&
                                          isVerifiedMember ? (
                                            <div className="space-y-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleClaimFree(
                                                            selectedVariation.id,
                                                        )
                                                    }
                                                    disabled={
                                                        !hasVariations ||
                                                        isClaimingFree
                                                    }
                                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <Zap className="h-4 w-4 fill-white" />
                                                    {isClaimingFree
                                                        ? 'Memproses Klaim...'
                                                        : 'Klaim Gratis Sekarang'}
                                                </button>
                                                {product.demo_url && (
                                                    <a
                                                        href={product.demo_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        Lihat Demo
                                                    </a>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                                                <Star className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600" />
                                                <span>Belum ada ulasan</span>
                                            </div>
                                        )}
                                    </div>

                                    <h1 className="mb-4 text-2xl leading-snug font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                                        {product.title}
                                    </h1>

                                    <div className="flex items-baseline gap-2">
                                        <span className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
                                            Rp{' '}
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(
                                                selectedVariation?.price || 0,
                                            )}
                                        </span>
                                        <span className="text-xs text-zinc-400">
                                            / lisensi
                                        </span>
                                    </div>
                                </div>

                                <form onSubmit={submit} className="space-y-6">
                                    {product.variations &&
                                        product.variations.length > 0 && (
                                            <div>
                                                <h3 className="mb-3 text-xs font-bold tracking-wider text-zinc-900 uppercase dark:text-zinc-100">
                                                    Pilih Lisensi / Varian
                                                </h3>
                                                <div className="grid grid-cols-1 gap-2.5">
                                                    {product.variations.map(
                                                        (variation) => (
                                                            <label
                                                                key={
                                                                    variation.id
                                                                }
                                                                className={`relative flex cursor-pointer rounded-2xl border p-3.5 transition-all duration-200 ${
                                                                    Number(
                                                                        data.product_variation_id,
                                                                    ) ===
                                                                    variation.id
                                                                        ? 'border-[#ED2144] bg-rose-50/40 ring-1 ring-[#ED2144] dark:bg-rose-950/25'
                                                                        : 'border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 dark:border-white/10 dark:bg-[#1e281d] dark:hover:border-white/20'
                                                                }`}
                                                            >
                                                                <input
                                                                    type="radio"
                                                                    name="product_variation_id"
                                                                    value={
                                                                        variation.id
                                                                    }
                                                                    checked={
                                                                        Number(
                                                                            data.product_variation_id,
                                                                        ) ===
                                                                        variation.id
                                                                    }
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        setData(
                                                                            'product_variation_id',
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    className="sr-only"
                                                                />
                                                                <div className="flex flex-1 flex-col">
                                                                    <div className="mb-0.5 flex items-center justify-between">
                                                                        <span
                                                                            className={`text-sm font-semibold ${Number(data.product_variation_id) === variation.id ? 'text-[#313A2E] dark:text-rose-200' : 'text-zinc-900 dark:text-zinc-100'}`}
                                                                        >
                                                                            {
                                                                                variation.name
                                                                            }
                                                                        </span>
                                                                        <span
                                                                            className={`text-sm font-bold ${Number(data.product_variation_id) === variation.id ? 'text-[#ED2144] dark:text-[#F85A89]' : 'text-zinc-900 dark:text-zinc-100'}`}
                                                                        >
                                                                            Rp{' '}
                                                                            {new Intl.NumberFormat(
                                                                                'id-ID',
                                                                            ).format(
                                                                                variation.price,
                                                                            )}
                                                                        </span>
                                                                    </div>
                                                                    {Number(
                                                                        data.product_variation_id,
                                                                    ) ===
                                                                        variation.id && (
                                                                        <div className="mt-0.5 flex items-center text-[11px] font-medium text-[#ED2144] dark:text-[#F85A89]">
                                                                            <CheckCircle2 className="mr-1 h-3 w-3" />
                                                                            Lisensi
                                                                            Aktif
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </label>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                    {/* Action Buttons: Add to Cart & Direct Checkout */}
                                    <div className="space-y-3 pt-2">
                                        {!hasVariations && (
                                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
                                                Varian lisensi produk ini sedang
                                                tidak tersedia.
                                            </div>
                                        )}

                                        {selectedOwnedEntitlementId ? (
                                            <div className="space-y-2.5">
                                                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                                                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                                                    <span>
                                                        Anda sudah memiliki
                                                        varian ini di akun Anda.
                                                    </span>
                                                </div>
                                                <Link
                                                    href={`/member/products/${selectedOwnedEntitlementId}`}
                                                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98]"
                                                >
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Sudah Dimiliki — Akses
                                                    Produk
                                                </Link>
                                                {product.demo_url && (
                                                    <a
                                                        href={product.demo_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        Lihat Demo
                                                    </a>
                                                )}
                                            </div>
                                        ) : selectedVariation &&
                                          Number(selectedVariation.price) <=
                                              0 &&
                                          isVerifiedMember ? (
                                            <div className="space-y-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleClaimFree(
                                                            selectedVariation.id,
                                                        )
                                                    }
                                                    disabled={
                                                        !hasVariations ||
                                                        isClaimingFree
                                                    }
                                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <Zap className="h-4 w-4 fill-white" />
                                                    {isClaimingFree
                                                        ? 'Memproses Klaim...'
                                                        : 'Klaim Gratis Sekarang'}
                                                </button>
                                                {product.demo_url && (
                                                    <a
                                                        href={product.demo_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        Lihat Demo
                                                    </a>
                                                )}
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={handleBuyNow}
                                                    disabled={
                                                        !hasVariations ||
                                                        isBuyingNow ||
                                                        processing
                                                    }
                                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#ED2144] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#d4193b] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <Zap className="h-4 w-4 fill-white" />
                                                    {isBuyingNow
                                                        ? 'Memproses...'
                                                        : 'Beli Sekarang'}
                                                </button>

                                                <div
                                                    className={`grid ${product.demo_url ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-2.5`}
                                                >
                                                    <button
                                                        type="submit"
                                                        disabled={
                                                            !hasVariations ||
                                                            processing ||
                                                            isBuyingNow
                                                        }
                                                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-semibold text-zinc-800 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:hover:bg-[#273425]"
                                                    >
                                                        <ShoppingBag className="h-3.5 w-3.5" />
                                                        {processing
                                                            ? 'Menambahkan...'
                                                            : 'Tambah ke Keranjang'}
                                                    </button>

                                                    {product.demo_url && (
                                                        <a
                                                            href={
                                                                product.demo_url
                                                            }
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                            Lihat Demo
                                                        </a>
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        {/* Wishlist Button */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleWishlist(
                                                    product.id,
                                                    product.title,
                                                )
                                            }
                                            className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold transition-all active:scale-[0.98] ${
                                                isWishlisted(product.id)
                                                    ? 'border-rose-200 bg-rose-50/80 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400'
                                                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:text-rose-500 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:border-white/25'
                                            }`}
                                        >
                                            <Heart
                                                className={`h-3.5 w-3.5 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                                            />
                                            <span>
                                                {isWishlisted(product.id)
                                                    ? 'Tersimpan di Wishlist'
                                                    : 'Simpan ke Wishlist'}
                                            </span>
                                        </button>

                                        {/* In-App Preview / Sample Shortcuts */}
                                        {(product.preview_pdf ||
                                            product.code_snippet) && (
                                            <div className="pt-2">
                                                <div className="space-y-2 rounded-2xl border border-zinc-200/80 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-[#1e281d]">
                                                    <span className="block text-[11px] font-bold tracking-wider text-zinc-400 uppercase dark:text-[#a1ae9e]">
                                                        Cuplikan & Pratinjau
                                                        Gratis
                                                    </span>
                                                    <div className="flex flex-col gap-1.5">
                                                        {product.preview_pdf && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setShowPdfModal(
                                                                        true,
                                                                    )
                                                                }
                                                                className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition-all hover:border-rose-300 hover:text-rose-600 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:border-rose-800 dark:hover:text-rose-400"
                                                            >
                                                                <span className="flex items-center gap-2">
                                                                    <BookOpen className="h-3.5 w-3.5 text-rose-500 transition-transform group-hover:scale-110" />
                                                                    Lihat
                                                                    Pratinjau
                                                                    Sampel PDF
                                                                    (Gratis)
                                                                </span>
                                                                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                                                                    Preview
                                                                </span>
                                                            </button>
                                                        )}
                                                        {product.code_snippet && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setActiveTab(
                                                                        'code',
                                                                    );
                                                                    const el =
                                                                        document.getElementById(
                                                                            'product-tabs',
                                                                        );
                                                                    if (el)
                                                                        el.scrollIntoView(
                                                                            {
                                                                                behavior:
                                                                                    'smooth',
                                                                            },
                                                                        );
                                                                }}
                                                                className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition-all hover:border-emerald-300 hover:text-emerald-600 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:border-emerald-800 dark:hover:text-emerald-400"
                                                            >
                                                                <span className="flex items-center gap-2">
                                                                    <Code2 className="h-3.5 w-3.5 text-emerald-500 transition-transform group-hover:scale-110" />
                                                                    Cuplikan
                                                                    Kode &
                                                                    Sandbox
                                                                </span>
                                                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600 uppercase dark:bg-emerald-950/60 dark:text-emerald-300">
                                                                    {product.code_snippet_lang ||
                                                                        'Code'}
                                                                </span>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </form>

                                {/* Trust Signals Checklist */}
                                <div className="mt-8 space-y-3 border-t border-zinc-100 pt-6 dark:border-white/10">
                                    <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-300">
                                        <Zap className="mr-2.5 h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                        <span>
                                            Pengiriman berkas otomatis setelah
                                            pembayaran
                                        </span>
                                    </div>
                                    <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-300">
                                        <ShieldCheck className="mr-2.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                                        <span>
                                            Berkas diperiksa sebelum
                                            dipublikasikan
                                        </span>
                                    </div>
                                    <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-300">
                                        <DownloadCloud className="mr-2.5 h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                        <span>
                                            Unduh ulang kapan saja melalui
                                            dasbor
                                        </span>
                                    </div>
                                </div>

                                {/* Social Share */}
                                <div className="mt-6 border-t border-zinc-100 pt-6 dark:border-white/10">
                                    <h4 className="mb-3 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                                        Bagikan Produk
                                    </h4>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <a
                                            href={shareLinks.whatsapp}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366]/10 text-[#25D366] transition-colors hover:bg-[#25D366]/20"
                                            title="WhatsApp"
                                        >
                                            <MessageCircle className="h-3.5 w-3.5" />
                                        </a>
                                        <a
                                            href={shareLinks.telegram}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0088cc]/10 text-[#0088cc] transition-colors hover:bg-[#0088cc]/20"
                                            title="Telegram"
                                        >
                                            <Share2 className="h-3.5 w-3.5" />
                                        </a>
                                        <a
                                            href={shareLinks.x}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/10 text-zinc-900 transition-colors hover:bg-zinc-900/20 dark:bg-zinc-100/10 dark:text-zinc-100"
                                            title="X (Twitter)"
                                        >
                                            <Twitter className="h-3.5 w-3.5" />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={copyToClipboard}
                                            className={`inline-flex h-8 items-center justify-center rounded-full border px-2.5 text-xs font-medium transition-colors ${copied ? 'border-green-500 bg-green-50 text-green-700 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-400' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4]'}`}
                                            title="Salin Link"
                                        >
                                            {copied ? (
                                                <>
                                                    <CheckCircle2 className="mr-1 h-3 w-3 text-green-600" />{' '}
                                                    Tersalin
                                                </>
                                            ) : selectedVariation &&
                                              Number(selectedVariation.price) <=
                                                  0 &&
                                              isVerifiedMember ? (
                                                <div className="space-y-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleClaimFree(
                                                                selectedVariation.id,
                                                            )
                                                        }
                                                        disabled={
                                                            !hasVariations ||
                                                            isClaimingFree
                                                        }
                                                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        <Zap className="h-4 w-4 fill-white" />
                                                        {isClaimingFree
                                                            ? 'Memproses Klaim...'
                                                            : 'Klaim Gratis Sekarang'}
                                                    </button>
                                                    {product.demo_url && (
                                                        <a
                                                            href={
                                                                product.demo_url
                                                            }
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                            Lihat Demo
                                                        </a>
                                                    )}
                                                </div>
                                            ) : (
                                                <>
                                                    <LinkIcon className="mr-1 h-3 w-3" />{' '}
                                                    Salin Link
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Section: Related Products */}
                    {relatedProducts && relatedProducts.length > 0 && (
                        <div className="mt-20 border-t border-zinc-200/80 pt-12 dark:border-white/10">
                            <div className="mb-8 flex items-center justify-between">
                                <div>
                                    <h3 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                                        Produk Terkait
                                    </h3>
                                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                                        Aset digital lainnya dalam kategori yang
                                        sama.
                                    </p>
                                </div>
                                <Link
                                    href="/products"
                                    className="flex items-center gap-1 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                >
                                    Lihat Semua{' '}
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>

                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {relatedProducts.map((relProduct) => {
                                    const lowestPrice =
                                        relProduct.variations?.length > 0
                                            ? Math.min(
                                                  ...relProduct.variations.map(
                                                      (v) => v.price,
                                                  ),
                                              )
                                            : 0;

                                    return (
                                        <Link
                                            key={relProduct.id}
                                            href={`/products/${relProduct.slug}`}
                                            className="group flex flex-col rounded-3xl border border-zinc-200/80 bg-white p-4 shadow-xs transition-all duration-300 hover:border-zinc-300 hover:shadow-md dark:border-white/10 dark:bg-[#141c13] dark:hover:border-[#F85A89]/40"
                                        >
                                            <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl bg-zinc-100 dark:bg-[#1e281d]">
                                                {relProduct.cover_image ? (
                                                    <img
                                                        src={`/storage/${relProduct.cover_image}`}
                                                        alt={relProduct.title}
                                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                ) : selectedVariation &&
                                                  Number(
                                                      selectedVariation.price,
                                                  ) <= 0 &&
                                                  isVerifiedMember ? (
                                                    <div className="space-y-2.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleClaimFree(
                                                                    selectedVariation.id,
                                                                )
                                                            }
                                                            disabled={
                                                                !hasVariations ||
                                                                isClaimingFree
                                                            }
                                                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <Zap className="h-4 w-4 fill-white" />
                                                            {isClaimingFree
                                                                ? 'Memproses Klaim...'
                                                                : 'Klaim Gratis Sekarang'}
                                                        </button>
                                                        {product.demo_url && (
                                                            <a
                                                                href={
                                                                    product.demo_url
                                                                }
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                            >
                                                                <ExternalLink className="h-3.5 w-3.5" />
                                                                Lihat Demo
                                                            </a>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-400">
                                                        Tidak ada gambar
                                                    </div>
                                                )}
                                            </div>
                                            <h4 className="mb-2 line-clamp-1 text-base font-semibold text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-zinc-50 dark:group-hover:text-[#F85A89]">
                                                {relProduct.title}
                                            </h4>
                                            <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-2 dark:border-white/10">
                                                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                                                    Rp{' '}
                                                    {new Intl.NumberFormat(
                                                        'id-ID',
                                                    ).format(lowestPrice)}
                                                </span>
                                                <span className="flex items-center gap-1 text-xs font-medium text-[#ED2144] transition-transform group-hover:translate-x-1 dark:text-[#F85A89]">
                                                    Detail{' '}
                                                    <ArrowRight className="h-3 w-3" />
                                                </span>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {/* Interactive PDF Preview Modal */}
            {showPdfModal && product.preview_pdf && (
                <div className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs duration-200 sm:p-6">
                    <div
                        className="fixed inset-0"
                        onClick={() => setShowPdfModal(false)}
                    />
                    <div className="animate-in zoom-in-95 relative z-10 flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl duration-200 dark:border-white/10 dark:bg-[#141c13]">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-white/10 dark:bg-[#1e281d]/80">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-rose-100 p-2 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                                    <BookOpen className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="line-clamp-1 text-base font-bold text-zinc-900 dark:text-zinc-50">
                                        Sampel PDF: {product.title}
                                    </h3>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                        Pratinjau halaman sebelum memutuskan
                                        untuk membeli.
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={`/storage/${product.preview_pdf}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-white/15 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                    title="Buka PDF di tab baru browser"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                        Buka di Tab Baru
                                    </span>
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setShowPdfModal(false)}
                                    className="cursor-pointer rounded-xl p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-[#273425] dark:hover:text-[#f4f7f3]"
                                    aria-label="Tutup Pratinjau"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Body: PDF Viewer Iframe */}
                        <div className="flex flex-1 flex-col overflow-hidden bg-zinc-100 p-2 sm:p-4 dark:bg-[#081007]">
                            <iframe
                                src={`/storage/${product.preview_pdf}#toolbar=0`}
                                className="w-full flex-1 rounded-2xl border border-zinc-200/80 bg-white shadow-inner dark:border-white/10"
                                title={`Preview PDF - ${product.title}`}
                            />
                        </div>

                        {/* Modal Footer */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-white/10 dark:bg-[#1e281d]/80">
                            <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                                Berkas PDF lengkap tersedia otomatis setelah
                                pembayaran terverifikasi.
                            </p>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowPdfModal(false)}
                                    className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800"
                                >
                                    Tutup
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowPdfModal(false);
                                        handleBuyNow();
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ED2144] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-95"
                                >
                                    <Zap className="h-3.5 w-3.5 fill-white" />
                                    Beli Versi Lengkap
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </GuestLayout>
    );
}
