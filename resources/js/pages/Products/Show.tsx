import { Head, useForm, Link, router, usePage } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
import { FormEvent, TouchEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    DownloadCloud,
    FileText,
    History,
    Sliders,
    Zap,
    ExternalLink,
    Clock,
    Tag,
    ShoppingBag,
    Star,
    Heart,
    HelpCircle,
    Send,
    X,
    ZoomIn,
} from 'lucide-react';
import { add } from '@/routes/cart';
import { store as storeProductQuestion } from '@/routes/products/questions';
import StarRating from '@/components/StarRating';
import { useWishlist } from '@/hooks/use-wishlist';
import { formatDateLong } from '@/lib/date';
import CountdownTimer from '@/components/CountdownTimer';
import { SocialShareButtons } from '@/components/social-share-buttons';
import { pushDataLayerEvent } from '@/lib/analytics';
import { hasCookieConsent, trackMetaEvent } from '@/lib/meta-pixel';

type ProductVariation = {
    id: number;
    name: string;
    price: number;
    compare_at_price?: number | null;
    platform_type?: string;
    access_strategy?: string;
    requires_license_key?: boolean;
    summary?: string | null;
    features?: string[] | null;
    is_active?: boolean;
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

type ProductQuestionItem = {
    id: number;
    asker_name: string;
    question: string;
    answer?: string | null;
    answered_at?: string | null;
    created_at: string;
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
    category: {
        name: string;
    };
    variations: ProductVariation[];
    updates?: ProductUpdate[];
    questions?: ProductQuestionItem[];
    tags?: Array<{ id: number; name: string; slug: string }>;
};

type Review = {
    id: number;
    customer_name: string;
    rating: number;
    comment: string;
    admin_reply?: string | null;
    admin_replied_at?: string | null;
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

    const activeVariations = (product.variations || []).filter(
        (v) => v.is_active !== false,
    );
    const firstActiveVariation = activeVariations[0] ?? null;
    const hasActiveVariations = activeVariations.length > 0;

    const { post, processing, data, setData } = useForm({
        product_id: product.id,
        product_variation_id: firstActiveVariation?.id || '',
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

    const {
        data: questionData,
        setData: setQuestionData,
        post: postQuestion,
        processing: questionProcessing,
        reset: resetQuestion,
        errors: questionErrors,
    } = useForm({
        asker_name: auth?.user?.name || '',
        question: '',
    });

    const handleQuestionSubmit = (e: FormEvent) => {
        e.preventDefault();
        postQuestion(storeProductQuestion.url(product.id), {
            preserveScroll: true,
            onSuccess: () => {
                resetQuestion('question');
            },
        });
    };

    const flashSaleTargetDate =
        site_settings?.flash_sale?.ends_at_iso ||
        site_settings?.flash_sale?.ends_at ||
        null;

    const [isBuyingNow, setIsBuyingNow] = useState(false);
    const [isClaimingFree, setIsClaimingFree] = useState(false);
    const [claimGoogleEmail, setClaimGoogleEmail] = useState<string>(
        auth?.user?.email || '',
    );
    const [flashSaleExpired, setFlashSaleExpired] = useState(false);

    useEffect(() => {
        if (auth?.user?.email && !claimGoogleEmail) {
            setClaimGoogleEmail(auth.user.email);
        }
    }, [auth?.user?.email]);

    useEffect(() => {
        setFlashSaleExpired(false);
    }, [flashSaleTargetDate]);
    const [activeTab, setActiveTab] = useState<
        'desc' | 'specs' | 'updates' | 'reviews'
    >('desc');
    const [activeImagePath, setActiveImagePath] = useState<string | null>(
        product.cover_image || product.images?.[0]?.image_path || null,
    );
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const lightboxTouchStartRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
        setActiveImagePath(
            product.cover_image || product.images?.[0]?.image_path || null,
        );
        setLightboxOpen(false);
        setActiveTab('desc');
        setData({
            product_id: product.id,
            product_variation_id: firstActiveVariation?.id || '',
        });
        setReviewData('order_item_id', eligibleOrderItemId || 0);
    }, [product.id, eligibleOrderItemId]);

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
    const activeImageIndex = Math.max(
        0,
        galleryImages.findIndex((img) => img.path === activeImagePath),
    );
    const activeImageAlt =
        galleryImages[activeImageIndex]?.alt || product.title;

    const showPrevImage = () => {
        if (galleryImages.length <= 1) {
            return;
        }
        const prev =
            (activeImageIndex - 1 + galleryImages.length) %
            galleryImages.length;
        setActiveImagePath(galleryImages[prev].path);
    };

    const showNextImage = () => {
        if (galleryImages.length <= 1) {
            return;
        }
        const next = (activeImageIndex + 1) % galleryImages.length;
        setActiveImagePath(galleryImages[next].path);
    };

    const handleLightboxTouchStart = (event: TouchEvent<HTMLDivElement>) => {
        if (event.touches.length !== 1) {
            lightboxTouchStartRef.current = null;
            return;
        }
        const touch = event.touches[0];
        lightboxTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleLightboxTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
        const start = lightboxTouchStartRef.current;
        lightboxTouchStartRef.current = null;
        if (
            !start ||
            galleryImages.length <= 1 ||
            event.changedTouches.length === 0
        ) {
            return;
        }
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - start.x;
        const deltaY = touch.clientY - start.y;
        if (
            Math.abs(deltaX) > 48 &&
            Math.abs(deltaX) > Math.abs(deltaY) * 1.2
        ) {
            if (deltaX < 0) {
                showNextImage();
            } else {
                showPrevImage();
            }
        }
    };

    useEffect(() => {
        if (!lightboxOpen) {
            return;
        }
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [lightboxOpen]);

    useEffect(() => {
        if (!lightboxOpen) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setLightboxOpen(false);
            } else if (event.key === 'ArrowRight' && galleryImages.length > 1) {
                const next = (activeImageIndex + 1) % galleryImages.length;
                setActiveImagePath(galleryImages[next].path);
            } else if (event.key === 'ArrowLeft' && galleryImages.length > 1) {
                const prev =
                    (activeImageIndex - 1 + galleryImages.length) %
                    galleryImages.length;
                setActiveImagePath(galleryImages[prev].path);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [lightboxOpen, activeImageIndex, galleryImages]);

    const productUrl = (() => {
        if (typeof window === 'undefined') {
            return '';
        }

        const clean = new URL(
            `/products/${product.slug}`,
            window.location.origin,
        );
        const refParam = new URLSearchParams(window.location.search).get('ref');
        if (refParam) {
            clean.searchParams.set('ref', refParam);
        }

        return clean.toString();
    })();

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
        if (!hasActiveVariations || !selectedVariation) {
            return;
        }
        post(add.url(), {
            onSuccess: trackAddToCart,
        });
    };

    const handleBuyNow = () => {
        if (!hasActiveVariations || !selectedVariation) {
            return;
        }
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
        if (!hasActiveVariations || !selectedVariation) {
            return;
        }
        setIsClaimingFree(true);
        const chosen = activeVariations.find((v) => v.id === variationId);
        router.post(
            `/products/${product.id}/claim-free`,
            {
                product_variation_id: variationId,
                meta_consent_granted: hasCookieConsent(),
                ...(chosen?.access_strategy === 'gdrive_restricted' &&
                claimGoogleEmail.trim()
                    ? { google_email: claimGoogleEmail.trim() }
                    : {}),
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
                            { allowAfterRedirect: true },
                        );
                    }
                },
                onFinish: () => setIsClaimingFree(false),
            },
        );
    };

    const selectedVariation =
        activeVariations.find(
            (v) => v.id === Number(data.product_variation_id),
        ) || firstActiveVariation;

    const selectedPrice = Number(selectedVariation?.price ?? 0);
    const selectedComparePrice =
        selectedVariation?.compare_at_price &&
        Number(selectedVariation.compare_at_price) > selectedPrice
            ? Number(selectedVariation.compare_at_price)
            : null;
    const selectedDiscountPercent =
        selectedComparePrice !== null && selectedComparePrice > 0
            ? Math.round(
                  ((selectedComparePrice - selectedPrice) /
                      selectedComparePrice) *
                      100,
              )
            : null;
    const isSelectedFree = hasActiveVariations && selectedPrice <= 0;

    const formatRupiah = (amount: number) =>
        `Rp ${new Intl.NumberFormat('id-ID').format(amount || 0)}`;

    const handleAddToCartAction = () => {
        if (
            !hasActiveVariations ||
            !selectedVariation ||
            processing ||
            isBuyingNow
        ) {
            return;
        }
        post(add.url(), {
            onSuccess: trackAddToCart,
        });
    };

    const scrollToReviewsTab = () => {
        setActiveTab('reviews');
        if (typeof document !== 'undefined') {
            document.getElementById('product-tabs')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }
    };

    const selectedOwnedEntitlementId = selectedVariation
        ? ownedEntitlements[selectedVariation.id]
        : undefined;

    const platformDeliveryLabel = (() => {
        switch (selectedVariation?.platform_type) {
            case 'gdrive':
                return selectedVariation?.access_strategy ===
                    'gdrive_restricted'
                    ? 'Akses Google Drive Khusus Pembeli'
                    : 'Link Google Drive';
            case 'gsheet':
                return 'Link Salin Template Google Sheet';
            case 'canva':
                return 'Link Template Canva';
            case 'webapp':
                return 'Link Akses Web App / File Aplikasi';
            default:
                return 'Link Akses Langsung';
        }
    })();

    return (
        <GuestLayout hideMobileBottomNav hasCustomMobileBottomBar minimalFooter>
            {product.meta_title ? (
                <Head>
                    <title>{product.meta_title}</title>
                </Head>
            ) : (
                <Head title={product.title} />
            )}

            <div className="bg-zinc-50/60 dark:bg-transparent">
                <div className="mx-auto max-w-7xl px-4 pt-5 pb-16 sm:px-6 sm:pt-8 md:pt-10 md:pb-20 lg:px-8">
                    {/* Breadcrumbs Back */}
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-8">
                        <Link
                            href="/products"
                            className="inline-flex items-center text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4 shrink-0" />
                            <span>Kembali ke Katalog</span>
                        </Link>
                        <span className="truncate text-xs text-zinc-400">
                            Kategori:{' '}
                            <strong className="font-semibold text-zinc-700 dark:text-zinc-300">
                                {product.category?.name || 'Produk Digital'}
                            </strong>
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-x-10 lg:gap-y-8 xl:gap-x-14">
                        {/* Block 1 (Mobile #1, Desktop Left Top): Product Visual Gallery */}
                        <div className="lg:col-span-8 lg:col-start-1 lg:row-start-1">
                            {/* Main Preview Frame */}
                            <div className="group relative flex items-center justify-center overflow-hidden rounded-3xl border border-zinc-200/80 bg-white p-2 shadow-xs sm:p-4 dark:border-white/10 dark:bg-[#141c13]">
                                {activeImagePath ? (
                                    <button
                                        type="button"
                                        onClick={() => setLightboxOpen(true)}
                                        aria-label="Perbesar gambar produk"
                                        className="relative block w-full cursor-zoom-in overflow-hidden rounded-2xl focus-visible:ring-2 focus-visible:ring-[#ED2144] focus-visible:outline-none"
                                    >
                                        <img
                                            src={`/storage/${activeImagePath}`}
                                            alt={activeImageAlt}
                                            className="h-auto max-h-[540px] w-full rounded-2xl bg-zinc-50 object-contain transition-transform duration-300 group-hover:scale-[1.01] dark:bg-[#0d150b]"
                                        />
                                        <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-zinc-900/75 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md transition-opacity sm:opacity-85 sm:group-hover:opacity-100 dark:bg-[#081007]/85">
                                            <ZoomIn className="h-3.5 w-3.5" />
                                            <span>Perbesar</span>
                                        </span>
                                    </button>
                                ) : (
                                    <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl bg-zinc-100 text-sm font-medium text-zinc-500 dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                                        Tidak ada gambar
                                    </div>
                                )}

                                {/* Bottom Right Demo Link Overlay */}
                                {product.demo_url && (
                                    <div className="pointer-events-none absolute right-4 bottom-4 z-10 flex items-center justify-end">
                                        <a
                                            href={product.demo_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-zinc-900/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-zinc-950 active:scale-95 dark:bg-white/95 dark:text-zinc-900 dark:hover:bg-white"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5 text-[#ED2144] dark:text-[#F85A89]" />
                                            <span>Lihat Demo</span>
                                        </a>
                                    </div>
                                )}

                                {/* Floating Wishlist Button */}
                                <div className="absolute top-4 right-4 z-10">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toggleWishlist(
                                                product.id,
                                                product.title,
                                                product.slug,
                                                Number(
                                                    selectedVariation?.price ??
                                                        0,
                                                ),
                                            )
                                        }
                                        className={`cursor-pointer rounded-full p-2.5 shadow-md backdrop-blur-md transition-all hover:scale-110 active:scale-95 sm:p-3 ${
                                            isWishlisted(product.id)
                                                ? 'bg-rose-50/95 text-rose-500 ring-2 ring-rose-300 dark:bg-rose-950/90 dark:ring-rose-800'
                                                : 'bg-white/90 text-zinc-400 hover:text-rose-500 dark:bg-[#0d150b]/90'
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
                                            className={`h-5 w-5 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : ''}`}
                                        />
                                    </button>
                                </div>
                            </div>

                            {galleryImages.length > 1 && (
                                <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1 sm:mt-4 sm:gap-3">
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
                        </div>

                        {/* Block 2 (Mobile #2 right below gallery, Desktop Right Sticky): Checkout Card */}
                        <div className="lg:sticky lg:top-24 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
                            <div className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-xs sm:p-6 md:p-7 dark:border-white/10 dark:bg-[#141c13]">
                                <div className="mb-5 border-b border-zinc-100 pb-5 dark:border-white/10">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                        <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] ring-1 ring-[#ED2144]/15 ring-inset dark:bg-rose-950/30 dark:text-[#F85A89]">
                                            {product.category?.name ||
                                                'Produk Digital'}
                                        </span>

                                        {site_settings?.flash_sale?.is_active &&
                                            flashSaleTargetDate &&
                                            !flashSaleExpired && (
                                                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-xs text-amber-700 dark:text-amber-300">
                                                    <CountdownTimer
                                                        targetDate={
                                                            flashSaleTargetDate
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
                                                onClick={scrollToReviewsTab}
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
                                        ) : (
                                            <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                                                <Star className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600" />
                                                <span>Belum ada ulasan</span>
                                            </div>
                                        )}
                                    </div>

                                    <h1 className="mb-3.5 text-xl leading-snug font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
                                        {product.title}
                                    </h1>

                                    {/* Price Summary (Gratis / Compare Price / Discount Badge) */}
                                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                        {!hasActiveVariations ? (
                                            <span className="text-xl font-bold text-zinc-500 dark:text-zinc-400">
                                                Tidak Tersedia
                                            </span>
                                        ) : (
                                            <>
                                                {isSelectedFree ? (
                                                    <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                                                        Gratis
                                                    </span>
                                                ) : (
                                                    <span className="text-2xl font-extrabold text-zinc-900 tabular-nums dark:text-zinc-50">
                                                        {formatRupiah(
                                                            selectedPrice,
                                                        )}
                                                    </span>
                                                )}

                                                {selectedComparePrice !==
                                                    null && (
                                                    <span className="text-sm text-zinc-400 tabular-nums line-through dark:text-[#8e9b8b]">
                                                        {formatRupiah(
                                                            selectedComparePrice,
                                                        )}
                                                    </span>
                                                )}

                                                {selectedDiscountPercent !==
                                                    null &&
                                                    selectedDiscountPercent >
                                                        0 && (
                                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                            Hemat{' '}
                                                            {
                                                                selectedDiscountPercent
                                                            }
                                                            %
                                                        </span>
                                                    )}

                                                <span className="text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                                    {isSelectedFree
                                                        ? 'Akses gratis'
                                                        : 'Sekali bayar'}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <form onSubmit={submit} className="space-y-5">
                                    {product.variations &&
                                        product.variations.length > 0 && (
                                            <div>
                                                <h3 className="mb-3 text-xs font-bold tracking-wider text-zinc-900 uppercase dark:text-zinc-100">
                                                    Pilih Varian
                                                </h3>
                                                <div className="grid grid-cols-1 gap-2.5">
                                                    {product.variations.map(
                                                        (variation) => {
                                                            const isInactive =
                                                                variation.is_active ===
                                                                false;
                                                            const isChecked =
                                                                !isInactive &&
                                                                Number(
                                                                    data.product_variation_id,
                                                                ) ===
                                                                    variation.id;
                                                            const varPrice =
                                                                Number(
                                                                    variation.price,
                                                                );
                                                            const hasCompare =
                                                                variation.compare_at_price &&
                                                                Number(
                                                                    variation.compare_at_price,
                                                                ) > varPrice;

                                                            return (
                                                                <label
                                                                    key={
                                                                        variation.id
                                                                    }
                                                                    aria-disabled={
                                                                        isInactive ||
                                                                        undefined
                                                                    }
                                                                    className={`relative flex rounded-2xl border p-3.5 transition-all duration-200 ${
                                                                        isInactive
                                                                            ? 'cursor-not-allowed border-dashed border-zinc-200 bg-zinc-100/70 opacity-60 dark:border-white/10 dark:bg-white/[0.03]'
                                                                            : isChecked
                                                                              ? 'cursor-pointer border-[#ED2144] bg-rose-50/40 ring-1 ring-[#ED2144] dark:bg-rose-950/25'
                                                                              : 'cursor-pointer border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 dark:border-white/10 dark:bg-[#1e281d] dark:hover:border-white/20'
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type="radio"
                                                                        name="product_variation_id"
                                                                        value={
                                                                            variation.id
                                                                        }
                                                                        checked={
                                                                            isChecked
                                                                        }
                                                                        disabled={
                                                                            isInactive
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) => {
                                                                            if (
                                                                                isInactive
                                                                            ) {
                                                                                return;
                                                                            }
                                                                            setData(
                                                                                'product_variation_id',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            );
                                                                        }}
                                                                        className="sr-only"
                                                                    />
                                                                    <div className="flex min-w-0 flex-1 flex-col">
                                                                        <div className="flex items-start justify-between gap-3">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                <span
                                                                                    className={`text-sm leading-snug font-semibold ${
                                                                                        isInactive
                                                                                            ? 'text-zinc-500 dark:text-zinc-400'
                                                                                            : isChecked
                                                                                              ? 'text-[#313A2E] dark:text-rose-200'
                                                                                              : 'text-zinc-900 dark:text-zinc-100'
                                                                                    }`}
                                                                                >
                                                                                    {
                                                                                        variation.name
                                                                                    }
                                                                                </span>
                                                                                {isInactive && (
                                                                                    <span className="inline-flex items-center rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
                                                                                        Nonaktif
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <div className="shrink-0 text-right whitespace-nowrap">
                                                                                {hasCompare && (
                                                                                    <span className="mr-1.5 block text-[11px] text-zinc-400 tabular-nums line-through sm:inline dark:text-zinc-500">
                                                                                        {formatRupiah(
                                                                                            Number(
                                                                                                variation.compare_at_price,
                                                                                            ),
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                                <span
                                                                                    className={`text-sm font-bold tabular-nums ${
                                                                                        varPrice <=
                                                                                        0
                                                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                                                            : isChecked
                                                                                              ? 'text-[#ED2144] dark:text-[#F85A89]'
                                                                                              : 'text-zinc-900 dark:text-zinc-100'
                                                                                    }`}
                                                                                >
                                                                                    {varPrice <=
                                                                                    0
                                                                                        ? 'Gratis'
                                                                                        : formatRupiah(
                                                                                              varPrice,
                                                                                          )}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        {variation.summary && (
                                                                            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                                                                                {
                                                                                    variation.summary
                                                                                }
                                                                            </p>
                                                                        )}
                                                                        {Array.isArray(
                                                                            variation.features,
                                                                        ) &&
                                                                            variation
                                                                                .features
                                                                                .length >
                                                                                0 && (
                                                                                <ul className="mt-2 space-y-1">
                                                                                    {variation.features.map(
                                                                                        (
                                                                                            feature,
                                                                                            fIdx,
                                                                                        ) => (
                                                                                            <li
                                                                                                key={
                                                                                                    fIdx
                                                                                                }
                                                                                                className="flex items-start gap-1.5 text-[11px] leading-snug text-zinc-700 dark:text-zinc-300"
                                                                                            >
                                                                                                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                                                                                <span>
                                                                                                    {
                                                                                                        feature
                                                                                                    }
                                                                                                </span>
                                                                                            </li>
                                                                                        ),
                                                                                    )}
                                                                                </ul>
                                                                            )}
                                                                        {isChecked && (
                                                                            <div className="mt-1.5 flex items-center text-[11px] font-medium text-[#ED2144] dark:text-[#F85A89]">
                                                                                <CheckCircle2 className="mr-1 h-3 w-3 shrink-0" />
                                                                                <span>
                                                                                    Varian
                                                                                    Terpilih
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </label>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                    {/* Action Buttons: Add to Cart & Direct Checkout */}
                                    <div className="space-y-2.5 pt-1">
                                        {!hasActiveVariations && (
                                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
                                                Produk ini sedang tidak
                                                tersedia.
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
                                                    Buka Produk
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
                                                {selectedVariation.access_strategy ===
                                                    'gdrive_restricted' && (
                                                    <div className="space-y-1.5 rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/25">
                                                        <label
                                                            htmlFor="claim-google-email"
                                                            className="block text-xs font-semibold text-blue-900 dark:text-blue-200"
                                                        >
                                                            Email Google Drive
                                                        </label>
                                                        <input
                                                            id="claim-google-email"
                                                            type="email"
                                                            value={
                                                                claimGoogleEmail
                                                            }
                                                            onChange={(e) =>
                                                                setClaimGoogleEmail(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder={
                                                                auth?.user
                                                                    ?.email ||
                                                                'nama@gmail.com'
                                                            }
                                                            className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-[#ED2144] focus:outline-hidden dark:border-blue-900/60 dark:bg-[#0b130a] dark:text-zinc-100"
                                                        />
                                                        <p className="text-[11px] leading-relaxed text-blue-800/85 dark:text-blue-300/85">
                                                            Akses Google Drive
                                                            akan dibuka untuk
                                                            alamat email ini.
                                                        </p>
                                                    </div>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleClaimFree(
                                                            selectedVariation.id,
                                                        )
                                                    }
                                                    disabled={
                                                        !hasActiveVariations ||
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
                                                        !hasActiveVariations ||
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
                                                    className={`grid ${product.demo_url ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1' : 'grid-cols-1'} gap-2.5`}
                                                >
                                                    <button
                                                        type="submit"
                                                        disabled={
                                                            !hasActiveVariations ||
                                                            processing ||
                                                            isBuyingNow
                                                        }
                                                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-semibold whitespace-nowrap text-zinc-800 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:hover:bg-[#273425]"
                                                    >
                                                        <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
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
                                                            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-xs font-semibold whitespace-nowrap text-[#ED2144] transition-all hover:bg-rose-100/50 active:scale-[0.98] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89] dark:hover:bg-rose-900/40"
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                                            Lihat Demo
                                                        </a>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </form>

                                {/* Trust Signals Checklist */}
                                <div className="mt-6 space-y-2.5 border-t border-zinc-100 pt-5 dark:border-white/10">
                                    <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-300">
                                        <Zap className="mr-2.5 h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                        <span>
                                            Akses file otomatis setelah
                                            pembayaran
                                        </span>
                                    </div>
                                    <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-300">
                                        <ShieldCheck className="mr-2.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                        <span>
                                            File diperiksa sebelum tayang
                                        </span>
                                    </div>
                                    <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-300">
                                        <DownloadCloud className="mr-2.5 h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                        <span>
                                            Akses ulang kapan saja melalui
                                            Dashboard
                                        </span>
                                    </div>
                                </div>

                                {/* Social Share (Official Brand Icons + Threads + Native Mobile Share) */}
                                <div className="mt-5 border-t border-zinc-100 pt-5 dark:border-white/10">
                                    <h4 className="mb-3 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                                        Bagikan Produk
                                    </h4>
                                    <SocialShareButtons
                                        title={product.title}
                                        url={productUrl}
                                        contentType="product"
                                        contentSlug={product.slug}
                                        includeThreads
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Block 3 (Mobile #3 below Checkout Card, Desktop Left Bottom): Tags, Tabs & Bundles */}
                        <div className="lg:col-span-8 lg:col-start-1 lg:row-start-2">
                            {product.tags && product.tags.length > 0 && (
                                <div className="mb-6 flex flex-wrap items-center gap-2">
                                    {product.tags.map((tag) => (
                                        <Link
                                            key={tag.id}
                                            href={`/products?tag=${encodeURIComponent(tag.slug)}`}
                                            className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-[#ED2144] hover:text-[#ED2144] dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:border-[#F85A89] dark:hover:text-[#F85A89]"
                                        >
                                            #{tag.name}
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {/* Structured Tabs Bar (4 Tabs preserved per Opsi B) */}
                            <div
                                id="product-tabs"
                                className="no-scrollbar mb-6 flex scroll-mt-24 gap-5 overflow-x-auto border-b border-zinc-200 sm:mb-8 sm:gap-6 dark:border-white/10"
                            >
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('desc')}
                                    className={`relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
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
                                    className={`relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'specs'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <Sliders className="h-4 w-4" />
                                    Spesifikasi & Isi Produk
                                    {activeTab === 'specs' && (
                                        <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#ED2144] dark:bg-[#F85A89]" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('updates')}
                                    className={`relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'updates'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <History className="h-4 w-4" />
                                    Riwayat Update
                                    {product.updates &&
                                        product.updates.length > 0 && (
                                            <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-[#ED2144] dark:bg-rose-950/50 dark:text-[#F85A89]">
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
                                    className={`relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap transition-all ${
                                        activeTab === 'reviews'
                                            ? 'text-[#ED2144] dark:text-[#F85A89]'
                                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <Star className="h-4 w-4" />
                                    Ulasan Pembeli
                                    {reviewsStats && reviewsStats.count > 0 && (
                                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                            {reviewsStats.count}
                                        </span>
                                    )}
                                    {activeTab === 'reviews' && (
                                        <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#ED2144] dark:bg-[#F85A89]" />
                                    )}
                                </button>
                            </div>

                            {/* Tab 1: Description Content */}
                            {activeTab === 'desc' && (
                                <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                        <FileText className="h-5 w-5 text-[#ED2144] dark:text-[#F85A89]" />
                                        Detail Produk
                                    </h2>
                                    <div
                                        className="prose prose-zinc dark:prose-invert max-w-none text-base leading-relaxed break-words text-zinc-600 dark:text-[#dce6d4] [&_a]:break-all [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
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
                                                Cara Akses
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
                                                Dashboard Member
                                            </p>
                                        </div>
                                        <div className="rounded-2xl border border-zinc-200/50 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#1e281d]">
                                            <span className="mb-1 block text-xs text-zinc-400 dark:text-[#a1ae9e]">
                                                Hak Penggunaan &amp; Akses
                                            </span>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                {selectedVariation?.requires_license_key
                                                    ? 'Dilengkapi Kode Lisensi'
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
                                            lunas, link akses produk tersedia
                                            langsung di halaman status pesanan
                                            dan Dashboard Member Anda. Untuk
                                            produk Google Drive khusus pembeli,
                                            masukkan email Google Anda saat
                                            checkout agar akses dibuka secara
                                            otomatis.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Tab 3: Changelog Timeline */}
                            {activeTab === 'updates' && (
                                <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <h2 className="mb-6 text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                        Riwayat Update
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
                                                            className="prose prose-sm dark:prose-invert mt-2 break-words text-zinc-600 dark:text-zinc-300 [&_a]:break-all [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                                                            dangerouslySetInnerHTML={{
                                                                __html:
                                                                    update.html_changelog ??
                                                                    '',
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
                                                Belum ada pembaruan versi.
                                            </p>
                                            <p className="mt-1 text-xs">
                                                Setiap update produk nantinya
                                                akan tampil di sini.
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
                                            Ulasan asli dari pembeli produk ini.
                                        </p>
                                    </div>

                                    {/* Score & Breakdown Summary */}
                                    <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-zinc-200/60 bg-zinc-50 p-6 md:grid-cols-12 dark:border-white/10 dark:bg-[#1e281d]">
                                        {/* Big Score */}
                                        <div className="border-zinc-200 text-center md:col-span-4 md:border-r md:pr-6 dark:border-white/10">
                                            <div className="text-5xl font-extrabold tracking-tight text-zinc-900 tabular-nums dark:text-white">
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
                                                        <span className="w-16 shrink-0 text-right font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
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
                                                menggunakan produk ini untuk
                                                membantu calon pembeli lainnya.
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
                                                    <label
                                                        htmlFor="product-review-comment"
                                                        className="mb-1.5 block text-xs font-semibold tracking-wider text-zinc-700 uppercase dark:text-zinc-300"
                                                    >
                                                        Komentar Ulasan
                                                    </label>
                                                    <textarea
                                                        id="product-review-comment"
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
                                                        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 placeholder-zinc-400 focus:ring-2 focus:ring-[#ED2144] focus:outline-hidden sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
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
                                                        {rev.admin_reply && (
                                                            <div className="mt-3 rounded-xl border border-zinc-200/80 bg-zinc-50/90 px-4 py-3 dark:border-white/10 dark:bg-[#1e281d]/70">
                                                                <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                                                                    Balasan
                                                                    Resmi{' '}
                                                                    {site_settings?.site_name ||
                                                                        'Miguna'}
                                                                </p>
                                                                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                                                                    {
                                                                        rev.admin_reply
                                                                    }
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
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

                            {/* Tanya Jawab Produk (Q&A) Section */}
                            <section
                                id="tanya-jawab"
                                className="mt-12 scroll-mt-24 space-y-6"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-2.5 rounded-full bg-[#ED2144]" />
                                        <h2 className="text-xl font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                            Tanya Jawab Produk
                                        </h2>
                                        <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-600 dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                                            {product.questions?.length ?? 0}
                                        </span>
                                    </div>
                                    <p className="text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                        Pertanyaan Anda akan tayang setelah
                                        dijawab oleh tim{' '}
                                        {site_settings?.site_name || 'Miguna'}.
                                    </p>
                                </div>

                                <div className="space-y-6 rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    {/* Form Ajukan Pertanyaan */}
                                    <form
                                        onSubmit={handleQuestionSubmit}
                                        className="space-y-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-5 dark:border-white/10 dark:bg-[#1e281d]/50"
                                    >
                                        <div className="flex items-center gap-2">
                                            <HelpCircle className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                            <h3 className="text-sm font-bold text-zinc-900 dark:text-[#f4f7f3]">
                                                Ajukan Pertanyaan tentang Produk
                                                Ini
                                            </h3>
                                        </div>

                                        {auth?.user ? (
                                            <p className="text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                                Bertanya sebagai{' '}
                                                <strong className="text-zinc-900 dark:text-[#f4f7f3]">
                                                    {auth.user.name}
                                                </strong>
                                                . Jawaban akan dikirimkan juga
                                                ke email akun Anda.
                                            </p>
                                        ) : (
                                            <div className="grid gap-1.5 sm:max-w-sm">
                                                <label
                                                    htmlFor="qa-asker-name"
                                                    className="text-xs font-semibold text-zinc-700 dark:text-[#f4f7f3]"
                                                >
                                                    Nama Anda{' '}
                                                    <span className="text-red-500">
                                                        *
                                                    </span>
                                                </label>
                                                <input
                                                    id="qa-asker-name"
                                                    type="text"
                                                    value={
                                                        questionData.asker_name
                                                    }
                                                    onChange={(e) =>
                                                        setQuestionData(
                                                            'asker_name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Masukkan nama Anda"
                                                    required
                                                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-[#ED2144] focus:ring-2 focus:ring-[#ED2144]/20 focus:outline-hidden sm:text-sm dark:border-white/10 dark:bg-[#141c13] dark:text-[#f4f7f3]"
                                                />
                                                {questionErrors.asker_name && (
                                                    <p className="text-xs text-red-600 dark:text-red-400">
                                                        {
                                                            questionErrors.asker_name
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        <div className="grid gap-1.5">
                                            <label
                                                htmlFor="qa-question-text"
                                                className="text-xs font-semibold text-zinc-700 dark:text-[#f4f7f3]"
                                            >
                                                Pertanyaan Anda{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </label>
                                            <textarea
                                                id="qa-question-text"
                                                rows={3}
                                                value={questionData.question}
                                                onChange={(e) =>
                                                    setQuestionData(
                                                        'question',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Tulis pertanyaan mengenai isi file, cara penggunaan, atau ketentuan lisensi (minimal 8 karakter)..."
                                                required
                                                minLength={8}
                                                maxLength={1000}
                                                className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-[#ED2144] focus:ring-2 focus:ring-[#ED2144]/20 focus:outline-hidden sm:text-sm dark:border-white/10 dark:bg-[#141c13] dark:text-[#f4f7f3]"
                                            />
                                            {questionErrors.question && (
                                                <p className="text-xs text-red-600 dark:text-red-400">
                                                    {questionErrors.question}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex justify-end">
                                            <button
                                                type="submit"
                                                disabled={questionProcessing}
                                                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ED2144] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#d4193b] disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                <Send className="h-3.5 w-3.5" />
                                                {questionProcessing
                                                    ? 'Mengirim...'
                                                    : 'Kirim Pertanyaan'}
                                            </button>
                                        </div>
                                    </form>

                                    {/* Daftar Q&A Terjawab */}
                                    {product.questions &&
                                    product.questions.length > 0 ? (
                                        <div className="divide-y divide-zinc-100 dark:divide-white/10">
                                            {product.questions.map((qa) => (
                                                <div
                                                    key={qa.id}
                                                    className="space-y-3 py-5 first:pt-0 last:pb-0"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#313A2E] text-xs font-bold text-white uppercase dark:bg-[#273425] dark:text-[#f4f7f3]">
                                                                {qa.asker_name.charAt(
                                                                    0,
                                                                )}
                                                            </div>
                                                            <span className="text-sm font-semibold text-zinc-900 dark:text-[#f4f7f3]">
                                                                {qa.asker_name}
                                                            </span>
                                                        </div>
                                                        <span className="text-xs text-zinc-400 dark:text-[#8e9b8b]">
                                                            {formatDateLong(
                                                                qa.created_at,
                                                            )}
                                                        </span>
                                                    </div>

                                                    <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                                                        {qa.question}
                                                    </p>

                                                    {qa.answer && (
                                                        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/90 px-4 py-3 dark:border-white/10 dark:bg-[#1e281d]/70">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <p className="text-xs font-semibold text-[#313A2E] dark:text-[#f4f7f3]">
                                                                    Jawaban Tim{' '}
                                                                    {site_settings?.site_name ||
                                                                        'Miguna'}
                                                                </p>
                                                                {qa.answered_at && (
                                                                    <span className="text-[11px] text-zinc-400 dark:text-[#8e9b8b]">
                                                                        {formatDateLong(
                                                                            qa.answered_at,
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="mt-1.5 text-xs leading-relaxed whitespace-pre-line text-zinc-600 dark:text-zinc-300">
                                                                {qa.answer}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-dashed border-zinc-200 px-6 py-10 text-center dark:border-white/15">
                                            <HelpCircle className="mx-auto mb-2 h-8 w-8 text-zinc-300 dark:text-[#8e9b8b]/50" />
                                            <p className="text-sm font-medium text-zinc-700 dark:text-[#f4f7f3]">
                                                Belum ada pertanyaan untuk
                                                produk ini
                                            </p>
                                            <p className="mt-1 text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                                Gunakan formulir di atas jika
                                                Anda memiliki pertanyaan sebelum
                                                membeli.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Sering Dibeli Bersama / Bundle Hemat Section */}
                            {bundles && bundles.length > 0 && (
                                <div className="mt-12 space-y-6">
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-2.5 rounded-full bg-[#ED2144]" />
                                        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                                            Bundle Hemat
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
                                            <div className="grid grid-cols-1 items-center gap-6 xl:grid-cols-12">
                                                <div className="flex flex-col items-center gap-3 overflow-x-auto pb-2 sm:flex-row sm:gap-4 xl:col-span-8">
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
                                                                        ) : (
                                                                            <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-500">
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

                                                <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 xl:col-span-4 dark:border-white/10 dark:bg-[#1e281d]">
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
                                                        <span className="text-2xl font-extrabold text-zinc-900 tabular-nums dark:text-white">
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
                                                                : 'Beli Bundle Ini'}
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Section: Related Products */}
                    {relatedProducts && relatedProducts.length > 0 && (
                        <div className="mt-16 border-t border-zinc-200/80 pt-12 sm:mt-20 dark:border-white/10">
                            <div className="mb-8 flex items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
                                        Produk Terkait
                                    </h3>
                                    <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
                                        Produk digital lainnya dalam kategori
                                        yang sama.
                                    </p>
                                </div>
                                <Link
                                    href="/products"
                                    className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                >
                                    Lihat Semua{' '}
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>

                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                                {relatedProducts.map((relProduct) => {
                                    const relHasVariations =
                                        (relProduct.variations?.length ?? 0) >
                                        0;
                                    const lowestPrice = relHasVariations
                                        ? Math.min(
                                              ...relProduct.variations.map(
                                                  (v) => v.price,
                                              ),
                                          )
                                        : 0;
                                    const lowestVariation =
                                        relProduct.variations?.find(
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
                                    const isRelFree =
                                        relHasVariations && lowestPrice <= 0;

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
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                                        Tidak ada gambar
                                                    </div>
                                                )}
                                                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                                                    <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 shadow-xs backdrop-blur-md dark:bg-[#141c13]/90 dark:text-[#dce6d4]">
                                                        {relProduct.category
                                                            ?.name ||
                                                            'Produk Digital'}
                                                    </span>
                                                    {isRelFree && (
                                                        <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                                                            Gratis
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <h4 className="mb-2 line-clamp-2 text-base leading-snug font-semibold text-zinc-900 transition-colors group-hover:text-[#ED2144] dark:text-zinc-50 dark:group-hover:text-[#F85A89]">
                                                {relProduct.title}
                                            </h4>
                                            <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-white/10">
                                                <div className="flex flex-wrap items-baseline gap-1.5">
                                                    {isRelFree ? (
                                                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                                            Gratis
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                                                                {formatRupiah(
                                                                    lowestPrice,
                                                                )}
                                                            </span>
                                                            {lowestComparePrice !==
                                                                null && (
                                                                <span className="text-xs text-zinc-400 tabular-nums line-through dark:text-zinc-500">
                                                                    {formatRupiah(
                                                                        lowestComparePrice,
                                                                    )}
                                                                </span>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                                <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[#ED2144] transition-transform group-hover:translate-x-1 dark:text-[#F85A89]">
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

            {/* Sticky Bottom Buy Bar (Mobile & Tablet < lg) */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/95 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.12)] backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-[#0a1209]/95">
                <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        {selectedVariation && (
                            <p className="truncate text-[11px] font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                {selectedVariation.name}
                            </p>
                        )}
                        <div className="flex flex-wrap items-baseline gap-1.5">
                            {!hasActiveVariations ? (
                                <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
                                    Tidak Tersedia
                                </span>
                            ) : (
                                <>
                                    {isSelectedFree ? (
                                        <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                                            Gratis
                                        </span>
                                    ) : (
                                        <span className="text-base font-extrabold text-zinc-900 tabular-nums dark:text-[#f4f7f3]">
                                            {formatRupiah(selectedPrice)}
                                        </span>
                                    )}
                                    {selectedComparePrice !== null && (
                                        <span className="text-xs text-zinc-400 tabular-nums line-through dark:text-[#8e9b8b]">
                                            {formatRupiah(selectedComparePrice)}
                                        </span>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {selectedOwnedEntitlementId ? (
                            <Link
                                href={`/member/products/${selectedOwnedEntitlementId}`}
                                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-emerald-700 active:scale-[0.98]"
                            >
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                <span>Akses Produk</span>
                            </Link>
                        ) : selectedVariation &&
                          Number(selectedVariation.price) <= 0 &&
                          isVerifiedMember ? (
                            <button
                                type="button"
                                onClick={() =>
                                    handleClaimFree(selectedVariation.id)
                                }
                                disabled={
                                    !hasActiveVariations || isClaimingFree
                                }
                                className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Zap className="h-4 w-4 shrink-0 fill-white" />
                                <span>
                                    {isClaimingFree
                                        ? 'Memproses...'
                                        : 'Klaim Gratis'}
                                </span>
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={handleAddToCartAction}
                                    disabled={
                                        !hasActiveVariations ||
                                        processing ||
                                        isBuyingNow
                                    }
                                    aria-label="Tambah ke Keranjang"
                                    title="Tambah ke Keranjang"
                                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-800 transition-colors hover:bg-zinc-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                >
                                    <ShoppingBag className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBuyNow}
                                    disabled={
                                        !hasActiveVariations ||
                                        isBuyingNow ||
                                        processing
                                    }
                                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#ED2144] px-5 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#d4193b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                                >
                                    <Zap className="h-4 w-4 shrink-0 fill-white" />
                                    <span>
                                        {isBuyingNow
                                            ? 'Memproses...'
                                            : 'Beli Sekarang'}
                                    </span>
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Gallery Image Zoom Lightbox Modal (portaled to document.body to escape layout stacking contexts) */}
            {lightboxOpen &&
                activeImagePath &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Preview gambar produk diperbesar"
                        onClick={() => setLightboxOpen(false)}
                        className="fixed inset-0 z-[100] flex flex-col bg-black/92 backdrop-blur-md"
                    >
                        {/* Top Bar: Counter & Close Button */}
                        <div className="flex shrink-0 items-center justify-between gap-4 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 sm:px-6 sm:pt-4">
                            <div className="min-w-0">
                                {galleryImages.length > 1 && (
                                    <span
                                        onClick={(e) => e.stopPropagation()}
                                        className="inline-flex items-center rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-white/90 tabular-nums ring-1 ring-white/15"
                                    >
                                        {activeImageIndex + 1} /{' '}
                                        {galleryImages.length}
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLightboxOpen(false);
                                }}
                                aria-label="Tutup preview"
                                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:scale-95 sm:h-10 sm:w-10"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Center Image Stage */}
                        <div
                            onTouchStart={handleLightboxTouchStart}
                            onTouchEnd={handleLightboxTouchEnd}
                            className="relative flex min-h-0 flex-1 items-center justify-center px-3 py-2 sm:px-20 sm:py-4"
                        >
                            {galleryImages.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            showPrevImage();
                                        }}
                                        aria-label="Gambar sebelumnya"
                                        className="absolute left-4 z-10 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:scale-95 sm:inline-flex"
                                    >
                                        <ChevronLeft className="h-5 w-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            showNextImage();
                                        }}
                                        aria-label="Gambar berikutnya"
                                        className="absolute right-4 z-10 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:scale-95 sm:inline-flex"
                                    >
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                </>
                            )}

                            <img
                                src={`/storage/${activeImagePath}`}
                                alt={activeImageAlt}
                                onClick={(e) => e.stopPropagation()}
                                className="max-h-full max-w-full rounded-xl object-contain shadow-2xl select-none sm:rounded-2xl"
                            />
                        </div>

                        {/* Bottom Controls: Thumbnails & Mobile Prev/Next */}
                        {galleryImages.length > 1 ? (
                            <div className="flex shrink-0 items-center justify-center gap-3 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        showPrevImage();
                                    }}
                                    aria-label="Gambar sebelumnya"
                                    className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 active:scale-95 sm:hidden"
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>

                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="no-scrollbar flex min-w-0 items-center gap-2 overflow-x-auto px-1 py-0.5"
                                >
                                    {galleryImages.map((img, idx) => {
                                        const isSelected =
                                            idx === activeImageIndex;
                                        return (
                                            <button
                                                key={img.key}
                                                type="button"
                                                onClick={() =>
                                                    setActiveImagePath(img.path)
                                                }
                                                aria-label={`Lihat gambar ${idx + 1} dari ${galleryImages.length}`}
                                                aria-current={
                                                    isSelected
                                                        ? 'true'
                                                        : undefined
                                                }
                                                className={`h-11 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-all sm:h-12 sm:w-16 ${
                                                    isSelected
                                                        ? 'border-[#ED2144] opacity-100 ring-2 ring-[#ED2144]/40'
                                                        : 'border-white/20 opacity-55 hover:opacity-90'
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

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        showNextImage();
                                    }}
                                    aria-label="Gambar berikutnya"
                                    className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 active:scale-95 sm:hidden"
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </div>
                        ) : (
                            <div className="h-[max(1rem,env(safe-area-inset-bottom))] shrink-0 sm:h-4" />
                        )}
                    </div>,
                    document.body,
                )}
        </GuestLayout>
    );
}
