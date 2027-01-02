import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import InputError from '@/components/input-error';
import GuestLayout from '@/layouts/GuestLayout';
import { FormEvent, useEffect, useRef, useState } from 'react';
import {
    ShoppingBag,
    Trash2,
    ArrowRight,
    Ticket,
    Loader2,
    CheckCircle2,
    AlertCircle,
    XCircle,
    Package,
    Mail,
    X,
} from 'lucide-react';
import { store as checkoutStore } from '@/routes/checkout';
import { remove as cartRemove } from '@/routes/cart';
import { validate as validateCoupon } from '@/routes/coupon';
import axios from 'axios';
import { pushDataLayerEvent } from '@/lib/analytics';
import { hasCookieConsent, trackMetaEvent } from '@/lib/meta-pixel';

type CartItem = {
    id: number;
    quantity: number;
    bundle_id?: number | null;
    bundle_name?: string | null;
    bundle_discount_percentage?: number;
    effective_price?: number;
    product: {
        id: number;
        title: string;
        slug: string;
        cover_image: string | null;
        is_active?: boolean;
        category: {
            name: string;
        };
    };
    product_variation: {
        id: number;
        name: string;
        price: number;
        is_active?: boolean;
        platform_type?: string;
        access_strategy?: string;
    } | null;
};

type OrderBumpOffer = {
    id: number;
    headline: string;
    description: string | null;
    bump_price: number | null;
    bump_product?: {
        id: number;
        title: string;
        slug: string;
        cover_image: string | null;
    };
    bump_variation?: {
        id: number;
        name: string;
        price: number;
    };
};

export default function CartIndex({
    cartItems,
    orderBumps = [],
    paymentBadges = ['QRIS'],
}: {
    cartItems: CartItem[];
    orderBumps?: OrderBumpOffer[];
    paymentBadges?: string[];
}) {
    const total = cartItems.reduce(
        (sum, item) =>
            sum +
            (item.effective_price ?? item.product_variation?.price ?? 0) *
                item.quantity,
        0,
    );

    const isItemUnavailable = (item: CartItem) =>
        item.product?.is_active === false ||
        !item.product_variation ||
        item.product_variation.is_active === false;

    const hasUnavailableItems = cartItems.some(isItemUnavailable);

    const hasRestrictedDriveItem = cartItems.some(
        (item) =>
            item.product_variation?.access_strategy === 'gdrive_restricted',
    );

    const { auth, site_settings } = usePage<any>().props;
    const defaultGoogleEmail = (() => {
        const userGoogleEmail = auth?.user?.google_email?.trim() || '';
        if (userGoogleEmail) {
            return userGoogleEmail;
        }
        const userEmail = auth?.user?.email?.trim() || '';
        if (
            userEmail.toLowerCase().endsWith('@gmail.com') ||
            userEmail.toLowerCase().endsWith('@googlemail.com')
        ) {
            return userEmail;
        }
        return '';
    })();

    const {
        data,
        setData,
        post: checkoutPost,
        processing: checkoutProcessing,
        errors,
    } = useForm({
        coupon_code: '',
        customer_name: auth?.user?.name || '',
        customer_email: auth?.user?.email || '',
        customer_phone: auth?.user?.phone || '',
        google_email: defaultGoogleEmail,
        'cf-turnstile-response': '',
        meta_consent_granted: hasCookieConsent(),
    });
    const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);
    const lastTrackedCheckoutRef = useRef<string>('');
    const { delete: removeDelete, processing: removeProcessing } = useForm();
    const [sameGoogleEmail, setSameGoogleEmail] = useState<boolean>(false);
    const [couponInput, setCouponInput] = useState<string>('');
    const [discount, setDiscount] = useState<number>(0);
    const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');
    const [couponMessage, setCouponMessage] = useState<string>('');
    const [couponError, setCouponError] = useState<string>('');
    const [couponRequiresLogin, setCouponRequiresLogin] =
        useState<boolean>(false);
    const [couponRequiresVerification, setCouponRequiresVerification] =
        useState<boolean>(false);
    const [validatingCoupon, setValidatingCoupon] = useState<boolean>(false);

    const clearCoupon = () => {
        setCouponInput('');
        setDiscount(0);
        setAppliedCouponCode('');
        setCouponMessage('');
        setCouponError('');
        setCouponRequiresLogin(false);
        setCouponRequiresVerification(false);
        setData('coupon_code', '');
        if (typeof window !== 'undefined') {
            window.sessionStorage.removeItem('miguna_promo_coupon_v1');
        }
    };

    const persistCouponForReturn = () => {
        const codeToSave = couponInput.trim().toUpperCase();
        if (codeToSave && typeof window !== 'undefined') {
            window.sessionStorage.setItem('miguna_promo_coupon_v1', codeToSave);
        }
    };

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const syncConsent = () => {
            setData('meta_consent_granted', hasCookieConsent());
        };

        syncConsent();

        window.addEventListener('cookie_consent_accepted', syncConsent);
        window.addEventListener('cookie_consent_declined', syncConsent);

        return () => {
            window.removeEventListener('cookie_consent_accepted', syncConsent);
            window.removeEventListener('cookie_consent_declined', syncConsent);
        };
    }, [setData]);

    const handleCheckout = (e: FormEvent) => {
        e.preventDefault();
        if (hasUnavailableItems) {
            return;
        }
        const checkoutValue = Math.max(0, total - discount);
        const trackingSignature = `${checkoutValue}:${appliedCouponCode}:${cartItems.map((i) => `${i.id}x${i.quantity}`).join(',')}`;

        if (lastTrackedCheckoutRef.current !== trackingSignature) {
            lastTrackedCheckoutRef.current = trackingSignature;

            pushDataLayerEvent({
                event: 'begin_checkout',
                ecommerce: {
                    currency: 'IDR',
                    value: checkoutValue,
                    coupon: appliedCouponCode || undefined,
                    items: cartItems.map((item) => ({
                        item_id: item.product.slug,
                        item_name: item.product.title,
                        item_variant: item.product_variation?.name || undefined,
                        item_category:
                            item.product.category?.name || 'Uncategorized',
                        price: Number(
                            item.effective_price ??
                                item.product_variation?.price ??
                                0,
                        ),
                        quantity: item.quantity || 1,
                    })),
                },
            });

            trackMetaEvent('InitiateCheckout', {
                content_ids: cartItems.map((item) => item.product.slug),
                content_type: 'product',
                num_items: cartItems.reduce(
                    (sum, item) => sum + (item.quantity || 1),
                    0,
                ),
                value: checkoutValue,
                currency: 'IDR',
            });
        }
        checkoutPost(checkoutStore.url(), {
            onSuccess: () => {
                if (typeof window !== 'undefined') {
                    window.sessionStorage.removeItem('miguna_promo_coupon_v1');
                }
            },
            onError: (validationErrors) => {
                turnstileRef.current?.reset();
                setData('cf-turnstile-response', '');

                const fieldIdMap: Record<string, string> = {
                    customer_name: 'checkout-customer-name',
                    customer_email: 'checkout-customer-email',
                    customer_phone: 'checkout-customer-phone',
                    google_email: 'checkout-google-email',
                    'cf-turnstile-response': 'checkout-turnstile',
                };
                const firstErrorKey = Object.keys(validationErrors)[0];
                const targetId = firstErrorKey
                    ? fieldIdMap[firstErrorKey]
                    : undefined;
                if (targetId && typeof document !== 'undefined') {
                    const el = document.getElementById(targetId);
                    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    if (el instanceof HTMLInputElement) {
                        el.focus({ preventScroll: true });
                    }
                }
            },
        });
    };

    const handleRemove = (id: number) => {
        removeDelete(cartRemove.url(id), {
            preserveScroll: true,
            onSuccess: () => {
                clearCoupon();
            },
        });
    };

    const validateCouponCode = async (rawCode: string) => {
        const normalizedCode = rawCode.trim().toUpperCase();
        if (!normalizedCode) {
            return;
        }

        setValidatingCoupon(true);
        setCouponError('');
        setCouponMessage('');
        setCouponRequiresLogin(false);
        setCouponRequiresVerification(false);

        try {
            const response = await axios.post(validateCoupon.url(), {
                coupon_code: normalizedCode,
                subtotal: total,
                customer_email: data.customer_email.trim() || undefined,
                customer_phone: data.customer_phone.trim() || undefined,
            });

            if (response.data.valid) {
                setCouponInput(normalizedCode);
                setData('coupon_code', normalizedCode);
                setDiscount(response.data.discount);
                setAppliedCouponCode(normalizedCode);
                setCouponMessage(response.data.message);
                setCouponRequiresLogin(false);
                setCouponRequiresVerification(false);
            }
        } catch (error: any) {
            setData('coupon_code', '');
            setDiscount(0);
            setAppliedCouponCode('');
            if (error.response && error.response.data) {
                setCouponError(
                    error.response.data.message || 'Kupon tidak valid.',
                );
                setCouponRequiresLogin(
                    Boolean(error.response.data.requires_login),
                );
                setCouponRequiresVerification(
                    Boolean(error.response.data.requires_email_verification),
                );
            } else {
                setCouponError('Terjadi kesalahan.');
            }
        } finally {
            setValidatingCoupon(false);
        }
    };

    const applyCoupon = () => validateCouponCode(couponInput);

    useEffect(() => {
        if (typeof window === 'undefined' || cartItems.length === 0) {
            return;
        }
        const params = new URLSearchParams(window.location.search);
        const flashSaleAutoCoupon =
            site_settings?.flash_sale?.is_active &&
            site_settings?.flash_sale?.auto_apply &&
            site_settings?.flash_sale?.coupon_code
                ? String(site_settings.flash_sale.coupon_code)
                      .trim()
                      .toUpperCase()
                : '';
        const capturedReferralCode =
            site_settings?.referral?.enabled &&
            site_settings?.referral?.captured_code
                ? String(site_settings.referral.captured_code)
                      .trim()
                      .toUpperCase()
                : '';
        const queryCoupon =
            params.get('coupon')?.trim().toUpperCase() ||
            window.sessionStorage
                .getItem('miguna_promo_coupon_v1')
                ?.trim()
                .toUpperCase() ||
            flashSaleAutoCoupon ||
            capturedReferralCode;
        if (queryCoupon) {
            setCouponInput(queryCoupon);
            void validateCouponCode(queryCoupon);
        }
        // Only auto-apply coupon from query string, promo banner, or active flash sale once on initial mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const finalTotal = Math.max(0, total - discount);
    const hasItems = cartItems.length > 0;

    return (
        <GuestLayout
            hideMobileBottomNav={hasItems}
            hasCustomMobileBottomBar={hasItems}
            minimalFooter={hasItems}
        >
            <Head title="Keranjang Belanja" />

            <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 md:pt-12 md:pb-20 lg:px-8">
                <div className="mb-8 flex items-center gap-3.5 border-b border-zinc-200 pb-6 dark:border-white/10">
                    <div className="rounded-2xl bg-rose-50 p-2.5 text-[#ED2144] dark:bg-rose-950/30 dark:text-[#F85A89]">
                        <ShoppingBag className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                            Keranjang Belanja
                        </h1>
                        <p className="mt-1 text-sm text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                            Selesaikan pembayaran untuk langsung membuka akses
                            produk.
                        </p>
                    </div>
                </div>

                {hasItems ? (
                    <form
                        id="checkout-form"
                        onSubmit={handleCheckout}
                        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8"
                    >
                        {/* Cart Items and Guest Form */}
                        <div className="flex flex-col gap-6 lg:col-span-8 lg:gap-8">
                            <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#141c13]">
                                <div className="divide-y divide-zinc-100 dark:divide-white/10">
                                    {cartItems.map((item) => {
                                        const itemUnavailable =
                                            isItemUnavailable(item);
                                        const bundleDiscountPct = Number(
                                            item.bundle_discount_percentage ??
                                                0,
                                        );
                                        const hasBundleDiscount =
                                            bundleDiscountPct > 0;
                                        const originalPriceFormatted =
                                            new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(
                                                (item.product_variation
                                                    ?.price || 0) *
                                                    item.quantity,
                                            );
                                        const effectivePriceFormatted =
                                            new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(
                                                ((item.effective_price ??
                                                    item.product_variation
                                                        ?.price) ||
                                                    0) * item.quantity,
                                            );

                                        return (
                                            <div
                                                key={item.id}
                                                className={`group flex flex-col gap-3.5 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-6 ${
                                                    itemUnavailable
                                                        ? 'bg-red-50/40 dark:bg-red-950/15'
                                                        : ''
                                                }`}
                                            >
                                                <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-5">
                                                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-zinc-200/50 bg-zinc-100 sm:h-24 sm:w-24 dark:border-white/10 dark:bg-[#1e281d]">
                                                        {item.product
                                                            .cover_image ? (
                                                            <img
                                                                src={`/storage/${item.product.cover_image}`}
                                                                alt={
                                                                    item.product
                                                                        .title
                                                                }
                                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center p-1 text-center text-xs font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                                                Tidak ada gambar
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:min-h-24 sm:justify-between">
                                                        <div className="flex items-start justify-between gap-4">
                                                            <div className="min-w-0 flex-1">
                                                                <span className="mb-0.5 block text-[10px] font-semibold tracking-wider text-[#ED2144] uppercase sm:mb-1 dark:text-[#F85A89]">
                                                                    {
                                                                        item
                                                                            .product
                                                                            .category
                                                                            ?.name
                                                                    }
                                                                </span>
                                                                <Link
                                                                    href={`/products/${item.product.slug}`}
                                                                    className="block text-sm leading-snug font-semibold text-zinc-900 transition-colors hover:text-[#ED2144] sm:text-base dark:text-white dark:hover:text-[#F85A89]"
                                                                >
                                                                    {
                                                                        item
                                                                            .product
                                                                            .title
                                                                    }
                                                                </Link>
                                                            </div>

                                                            <div className="hidden shrink-0 text-right sm:block">
                                                                {hasBundleDiscount && (
                                                                    <div className="text-xs text-zinc-400 line-through">
                                                                        Rp{' '}
                                                                        {
                                                                            originalPriceFormatted
                                                                        }
                                                                    </div>
                                                                )}
                                                                <div className="text-lg font-bold whitespace-nowrap text-zinc-900 tabular-nums dark:text-white">
                                                                    Rp{' '}
                                                                    {
                                                                        effectivePriceFormatted
                                                                    }
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                                                            {item.product_variation ? (
                                                                <div className="flex flex-wrap items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                                                                    <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 ring-1 ring-zinc-500/10 ring-inset sm:py-1 sm:text-xs dark:bg-[#1e281d] dark:text-[#dce6d4] dark:ring-white/10">
                                                                        {
                                                                            item
                                                                                .product_variation
                                                                                .name
                                                                        }
                                                                    </span>
                                                                    {itemUnavailable && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                                                                            <AlertCircle className="h-3 w-3" />
                                                                            Tidak
                                                                            Tersedia
                                                                        </span>
                                                                    )}
                                                                    {Boolean(
                                                                        item.bundle_name,
                                                                    ) &&
                                                                        hasBundleDiscount && (
                                                                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/60 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#ED2144] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89]">
                                                                                <Package className="h-3 w-3 text-[#ED2144] dark:text-[#F85A89]" />
                                                                                Bundle:{' '}
                                                                                {
                                                                                    item.bundle_name
                                                                                }{' '}
                                                                                (-
                                                                                {
                                                                                    bundleDiscountPct
                                                                                }
                                                                                %)
                                                                            </span>
                                                                        )}
                                                                </div>
                                                            ) : (
                                                                <div />
                                                            )}

                                                            <div className="hidden items-center gap-2.5 sm:flex sm:gap-3">
                                                                <span className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4]">
                                                                    1x Akses
                                                                    Digital
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleRemove(
                                                                            item.id,
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        removeProcessing
                                                                    }
                                                                    className="inline-flex cursor-pointer items-center rounded-lg px-2 py-1 text-sm font-medium text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-zinc-500 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                                                >
                                                                    <Trash2 className="mr-1.5 h-4 w-4" />
                                                                    Hapus
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex w-full items-center justify-between gap-3 border-t border-zinc-100 pt-3 sm:hidden dark:border-white/10">
                                                    <div className="text-left">
                                                        {hasBundleDiscount && (
                                                            <div className="text-xs text-zinc-400 line-through">
                                                                Rp{' '}
                                                                {
                                                                    originalPriceFormatted
                                                                }
                                                            </div>
                                                        )}
                                                        <div className="text-base font-bold whitespace-nowrap text-zinc-900 tabular-nums dark:text-white">
                                                            Rp{' '}
                                                            {
                                                                effectivePriceFormatted
                                                            }
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-600 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4]">
                                                            1x Akses Digital
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleRemove(
                                                                    item.id,
                                                                )
                                                            }
                                                            disabled={
                                                                removeProcessing
                                                            }
                                                            className="inline-flex min-h-8 cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-zinc-500 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                                        >
                                                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Order Bump 1-Klik Offers (Tampil untuk Tamu maupun Member) */}
                            {orderBumps.length > 0 && (
                                <div className="space-y-3 rounded-3xl border border-dashed border-[#ED2144]/40 bg-rose-50/50 p-4 shadow-sm sm:p-6 dark:border-[#F85A89]/40 dark:bg-rose-950/20">
                                    <p className="text-xs font-bold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                        Penawaran Pelengkap
                                    </p>
                                    {orderBumps.map((bump) => {
                                        const normalPrice =
                                            bump.bump_variation?.price ?? 0;
                                        const specialPrice =
                                            bump.bump_price !== null
                                                ? Math.min(
                                                      normalPrice,
                                                      bump.bump_price,
                                                  )
                                                : normalPrice;
                                        return (
                                            <div
                                                key={bump.id}
                                                className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200/80 bg-white p-3.5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#141c13]"
                                            >
                                                <div className="space-y-0.5">
                                                    <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                        {bump.headline}
                                                    </p>
                                                    {bump.description && (
                                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                            {bump.description}
                                                        </p>
                                                    )}
                                                    <div className="flex items-baseline gap-2 pt-1 text-xs">
                                                        <span className="font-bold text-[#ED2144] dark:text-[#F85A89]">
                                                            Rp{' '}
                                                            {new Intl.NumberFormat(
                                                                'id-ID',
                                                            ).format(
                                                                specialPrice,
                                                            )}
                                                        </span>
                                                        {specialPrice <
                                                            normalPrice && (
                                                            <span className="text-zinc-400 line-through">
                                                                Rp{' '}
                                                                {new Intl.NumberFormat(
                                                                    'id-ID',
                                                                ).format(
                                                                    normalPrice,
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.post(
                                                            `/cart/order-bump/${bump.id}`,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                                onSuccess:
                                                                    () => {
                                                                        const bumpSlug =
                                                                            bump
                                                                                .bump_product
                                                                                ?.slug ||
                                                                            String(
                                                                                bump.id,
                                                                            );
                                                                        const bumpTitle =
                                                                            bump
                                                                                .bump_product
                                                                                ?.title ||
                                                                            bump.headline;
                                                                        pushDataLayerEvent(
                                                                            {
                                                                                event: 'add_to_cart',
                                                                                ecommerce:
                                                                                    {
                                                                                        currency:
                                                                                            'IDR',
                                                                                        value: Number(
                                                                                            specialPrice ||
                                                                                                0,
                                                                                        ),
                                                                                        items: [
                                                                                            {
                                                                                                item_id:
                                                                                                    bumpSlug,
                                                                                                item_name:
                                                                                                    bumpTitle,
                                                                                                item_variant:
                                                                                                    bump
                                                                                                        .bump_variation
                                                                                                        ?.name ||
                                                                                                    undefined,
                                                                                                price: Number(
                                                                                                    specialPrice ||
                                                                                                        0,
                                                                                                ),
                                                                                                quantity: 1,
                                                                                            },
                                                                                        ],
                                                                                    },
                                                                            },
                                                                        );
                                                                        trackMetaEvent(
                                                                            'AddToCart',
                                                                            {
                                                                                content_ids:
                                                                                    [
                                                                                        bumpSlug,
                                                                                    ],
                                                                                content_name:
                                                                                    bumpTitle,
                                                                                content_type:
                                                                                    'product',
                                                                                value: Number(
                                                                                    specialPrice ||
                                                                                        0,
                                                                                ),
                                                                                currency:
                                                                                    'IDR',
                                                                            },
                                                                        );
                                                                        clearCoupon();
                                                                    },
                                                            },
                                                        )
                                                    }
                                                    className="shrink-0 cursor-pointer rounded-xl bg-[#ED2144] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#d61a3b]"
                                                >
                                                    + Tambah
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {!auth?.user && (
                                <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <div className="mb-5 flex items-center gap-3.5 sm:mb-6 sm:gap-4">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ED2144] text-white shadow-md sm:h-10 sm:w-10">
                                            <span className="text-sm font-bold sm:text-base">
                                                1
                                            </span>
                                        </div>
                                        <div>
                                            <h4 className="text-base font-bold text-zinc-900 sm:text-lg dark:text-white">
                                                Data Pembeli
                                            </h4>
                                            <p className="mt-0.5 text-xs text-zinc-500 sm:mt-1 sm:text-sm dark:text-zinc-400">
                                                Lengkapi data di bawah ini untuk
                                                menerima pesanan Anda. Tanda{' '}
                                                <span className="font-semibold text-red-500">
                                                    *
                                                </span>{' '}
                                                wajib diisi.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Email Safety Alert */}
                                    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50 p-3.5 sm:mb-6 sm:p-4 dark:border-amber-800/50 dark:bg-amber-950/20">
                                        <div className="mt-0.5 shrink-0 rounded-lg bg-amber-100 p-1 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                            <Mail className="h-4 w-4" />
                                        </div>
                                        <p className="text-xs leading-relaxed text-amber-800 sm:text-sm dark:text-amber-300">
                                            <strong>Perhatian:</strong> Pastikan
                                            alamat email Anda aktif dan benar.
                                            Link akses produk dan invoice akan
                                            dikirimkan otomatis ke alamat email
                                            ini setelah transaksi berhasil.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
                                        <div className="sm:col-span-2">
                                            <label
                                                htmlFor="checkout-customer-name"
                                                className="mb-2 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400"
                                            >
                                                Nama Lengkap{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                id="checkout-customer-name"
                                                type="text"
                                                autoComplete="name"
                                                value={data.customer_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'customer_name',
                                                        e.target.value,
                                                    )
                                                }
                                                className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3 text-base text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:py-3.5 sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
                                                placeholder="Contoh: Budi Santoso"
                                                required
                                            />
                                            {errors.customer_name && (
                                                <p className="mt-1.5 text-xs font-medium text-red-500">
                                                    {errors.customer_name}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="checkout-customer-email"
                                                className="mb-2 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400"
                                            >
                                                Alamat Email{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                id="checkout-customer-email"
                                                type="email"
                                                inputMode="email"
                                                autoComplete="email"
                                                value={data.customer_email}
                                                onChange={(e) => {
                                                    const nextEmail =
                                                        e.target.value;
                                                    setData((prev) => ({
                                                        ...prev,
                                                        customer_email:
                                                            nextEmail,
                                                        ...(appliedCouponCode
                                                            ? {
                                                                  coupon_code:
                                                                      '',
                                                              }
                                                            : {}),
                                                        ...(sameGoogleEmail
                                                            ? {
                                                                  google_email:
                                                                      nextEmail,
                                                              }
                                                            : {}),
                                                    }));
                                                    if (appliedCouponCode) {
                                                        setDiscount(0);
                                                        setAppliedCouponCode(
                                                            '',
                                                        );
                                                        setCouponMessage('');
                                                        setCouponError(
                                                            'Email pembeli berubah. Silakan klik Terapkan ulang untuk cek ulang kupon.',
                                                        );
                                                    }
                                                }}
                                                className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3 text-base text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:py-3.5 sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
                                                placeholder="budi@gmail.com"
                                                required
                                            />
                                            {errors.customer_email && (
                                                <p className="mt-1.5 text-xs font-medium text-red-500">
                                                    {errors.customer_email}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="checkout-customer-phone"
                                                className="mb-2 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400"
                                            >
                                                Nomor WhatsApp{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                id="checkout-customer-phone"
                                                type="tel"
                                                inputMode="tel"
                                                autoComplete="tel"
                                                value={data.customer_phone}
                                                onChange={(e) => {
                                                    const nextPhone =
                                                        e.target.value;
                                                    setData((prev) => ({
                                                        ...prev,
                                                        customer_phone:
                                                            nextPhone,
                                                        ...(appliedCouponCode
                                                            ? {
                                                                  coupon_code:
                                                                      '',
                                                              }
                                                            : {}),
                                                    }));
                                                    if (appliedCouponCode) {
                                                        setDiscount(0);
                                                        setAppliedCouponCode(
                                                            '',
                                                        );
                                                        setCouponMessage('');
                                                        setCouponError(
                                                            'Nomor WhatsApp berubah. Silakan klik Terapkan ulang untuk cek ulang kupon.',
                                                        );
                                                    }
                                                }}
                                                className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3 text-base text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:py-3.5 sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
                                                placeholder="081234567890"
                                                required
                                            />
                                            {errors.customer_phone && (
                                                <p className="mt-1.5 text-xs font-medium text-red-500">
                                                    {errors.customer_phone}
                                                </p>
                                            )}
                                        </div>
                                        {hasRestrictedDriveItem && (
                                            <div className="sm:col-span-2">
                                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                    <label
                                                        htmlFor="checkout-google-email"
                                                        className="block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400"
                                                    >
                                                        Email Akun Google /
                                                        Gmail untuk Izin Drive{' '}
                                                        <span className="text-red-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                                                        <input
                                                            type="checkbox"
                                                            checked={
                                                                sameGoogleEmail
                                                            }
                                                            onChange={(e) => {
                                                                const checked =
                                                                    e.target
                                                                        .checked;
                                                                setSameGoogleEmail(
                                                                    checked,
                                                                );
                                                                if (checked) {
                                                                    setData(
                                                                        'google_email',
                                                                        data.customer_email,
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144] dark:border-zinc-700"
                                                        />
                                                        Samakan dengan email
                                                        pembeli
                                                    </label>
                                                </div>
                                                <input
                                                    id="checkout-google-email"
                                                    type="email"
                                                    inputMode="email"
                                                    autoComplete="email"
                                                    value={data.google_email}
                                                    onChange={(e) => {
                                                        setSameGoogleEmail(
                                                            false,
                                                        );
                                                        setData(
                                                            'google_email',
                                                            e.target.value,
                                                        );
                                                    }}
                                                    required
                                                    className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3 text-base text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:py-3.5 sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
                                                    placeholder="budi@gmail.com"
                                                />
                                                {errors.google_email && (
                                                    <p className="mt-1.5 text-xs font-medium text-red-500">
                                                        {errors.google_email}
                                                    </p>
                                                )}
                                                <p className="mt-1.5 text-xs text-zinc-500">
                                                    Wajib diisi karena keranjang
                                                    berisi produk Google Drive
                                                    khusus pembeli. Pastikan
                                                    alamat terhubung ke akun
                                                    Google aktif Anda.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {auth?.user && (
                                <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#141c13]">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <span className="mb-0.5 block text-xs text-zinc-400">
                                                Checkout sebagai Member
                                            </span>
                                            <p className="text-sm font-bold text-zinc-900 dark:text-white">
                                                {auth.user.name} (
                                                {auth.user.email})
                                            </p>
                                        </div>
                                        {auth.user.email_verified_at ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/50 dark:text-emerald-400">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Akun Terverifikasi
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-400">
                                                <AlertCircle className="h-3.5 w-3.5" />
                                                Email Belum Terverifikasi
                                            </span>
                                        )}
                                    </div>
                                    <div className="border-t border-zinc-100 pt-3 dark:border-white/10">
                                        <label
                                            htmlFor="checkout-customer-phone"
                                            className="mb-1.5 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400"
                                        >
                                            Nomor WhatsApp
                                        </label>
                                        <input
                                            id="checkout-customer-phone"
                                            type="tel"
                                            inputMode="tel"
                                            autoComplete="tel"
                                            value={data.customer_phone}
                                            onChange={(e) =>
                                                setData(
                                                    'customer_phone',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full max-w-md rounded-xl border-zinc-200 bg-zinc-50 px-4 py-2.5 text-base text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                            placeholder="Contoh: 081234567890"
                                        />
                                        {errors.customer_phone && (
                                            <p className="mt-1.5 text-xs font-medium text-red-500">
                                                {errors.customer_phone}
                                            </p>
                                        )}
                                        <p className="mt-1 text-xs text-zinc-500">
                                            Konfirmasi pesanan dan link akses
                                            produk akan dikirimkan ke WhatsApp
                                            Anda setelah transaksi selesai.
                                        </p>
                                    </div>
                                    {hasRestrictedDriveItem && (
                                        <div className="border-t border-zinc-100 pt-3 dark:border-white/10">
                                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                                <label
                                                    htmlFor="checkout-google-email"
                                                    className="block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400"
                                                >
                                                    Email Akun Google / Gmail
                                                    untuk Izin Drive{' '}
                                                    <span className="text-red-500">
                                                        *
                                                    </span>
                                                </label>
                                                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                                                    <input
                                                        type="checkbox"
                                                        checked={
                                                            sameGoogleEmail
                                                        }
                                                        onChange={(e) => {
                                                            const checked =
                                                                e.target
                                                                    .checked;
                                                            setSameGoogleEmail(
                                                                checked,
                                                            );
                                                            if (checked) {
                                                                setData(
                                                                    'google_email',
                                                                    auth.user
                                                                        .email ||
                                                                        '',
                                                                );
                                                            }
                                                        }}
                                                        className="rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144] dark:border-zinc-700"
                                                    />
                                                    Samakan dengan email akun
                                                </label>
                                            </div>
                                            <input
                                                id="checkout-google-email"
                                                type="email"
                                                inputMode="email"
                                                autoComplete="email"
                                                value={data.google_email}
                                                onChange={(e) => {
                                                    setSameGoogleEmail(false);
                                                    setData(
                                                        'google_email',
                                                        e.target.value,
                                                    );
                                                }}
                                                required
                                                className="block w-full max-w-md rounded-xl border-zinc-200 bg-zinc-50 px-4 py-2.5 text-base text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                                placeholder="nama@gmail.com"
                                            />
                                            {errors.google_email && (
                                                <p className="mt-1.5 text-xs font-medium text-red-500">
                                                    {errors.google_email}
                                                </p>
                                            )}
                                            <p className="mt-1 text-xs text-zinc-500">
                                                Wajib diisi untuk produk Google
                                                Drive khusus pembeli agar akses
                                                dibuka ke akun Google Anda.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Order Summary */}
                        <div className="lg:col-span-4">
                            <div className="sticky top-24 rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#141c13]">
                                <h3 className="mb-5 text-lg font-bold text-zinc-900 sm:mb-6 dark:text-white">
                                    Ringkasan Pesanan
                                </h3>

                                <div className="mb-6 space-y-4">
                                    <div className="flex justify-between text-sm text-zinc-600 dark:text-zinc-400">
                                        <span>
                                            Subtotal ({cartItems.length} item)
                                        </span>
                                        <span className="font-medium text-zinc-900 dark:text-white">
                                            Rp{' '}
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(total)}
                                        </span>
                                    </div>
                                    {discount > 0 && (
                                        <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                                            <span>Diskon Kupon</span>
                                            <span className="font-medium">
                                                - Rp{' '}
                                                {new Intl.NumberFormat(
                                                    'id-ID',
                                                ).format(discount)}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="mb-6 border-t border-zinc-100 pt-4 dark:border-white/10">
                                    <div className="flex items-end justify-between">
                                        <span className="text-base font-semibold text-zinc-900 dark:text-white">
                                            Total Pembayaran
                                        </span>
                                        <span className="text-2xl font-bold text-zinc-900 tabular-nums dark:text-white">
                                            Rp{' '}
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(finalTotal)}
                                        </span>
                                    </div>
                                </div>

                                <div className="mb-6">
                                    <label className="mb-2 block text-xs font-semibold tracking-wider text-zinc-900 uppercase dark:text-zinc-100">
                                        Punya Kupon?
                                    </label>
                                    <div className="relative flex gap-2">
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                            <Ticket className="h-4 w-4 text-zinc-400" />
                                        </div>
                                        <input
                                            type="text"
                                            value={couponInput}
                                            onChange={(e) => {
                                                const nextVal =
                                                    e.target.value.toUpperCase();
                                                setCouponInput(nextVal);
                                                if (
                                                    appliedCouponCode &&
                                                    nextVal.trim() !==
                                                        appliedCouponCode
                                                ) {
                                                    setData('coupon_code', '');
                                                    setDiscount(0);
                                                    setAppliedCouponCode('');
                                                    setCouponMessage('');
                                                }
                                                if (couponError) {
                                                    setCouponError('');
                                                    setCouponRequiresLogin(
                                                        false,
                                                    );
                                                    setCouponRequiresVerification(
                                                        false,
                                                    );
                                                }
                                            }}
                                            placeholder="Ketik kode di sini"
                                            className="block w-full rounded-xl border-zinc-200 bg-zinc-50 pl-9 text-base text-zinc-900 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                        />
                                        {appliedCouponCode ? (
                                            <button
                                                type="button"
                                                onClick={clearCoupon}
                                                className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 transition-colors hover:text-red-600 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                                title="Batalkan kupon"
                                            >
                                                <X className="mr-1 h-4 w-4" />
                                                Hapus
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={applyCoupon}
                                                disabled={
                                                    validatingCoupon ||
                                                    !couponInput.trim()
                                                }
                                                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 focus:outline-none disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                                            >
                                                Terapkan
                                            </button>
                                        )}
                                    </div>
                                    {couponMessage && (
                                        <p className="mt-2 flex items-center text-xs font-medium text-green-600 dark:text-green-400">
                                            <CheckCircle2 className="mr-1 h-3 w-3" />{' '}
                                            {couponMessage}
                                        </p>
                                    )}
                                    {couponError && (
                                        <div className="mt-2 space-y-1.5">
                                            <p className="flex items-start text-xs font-medium text-red-600 dark:text-red-400">
                                                <XCircle className="mt-0.5 mr-1 h-3 w-3 shrink-0" />
                                                <span>{couponError}</span>
                                            </p>
                                            {couponRequiresLogin && (
                                                <Link
                                                    href="/login"
                                                    onClick={
                                                        persistCouponForReturn
                                                    }
                                                    className="inline-flex items-center rounded-lg bg-[#ED2144]/10 px-2.5 py-1 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-[#ED2144]/20 dark:bg-rose-950/40 dark:text-[#F85A89] dark:hover:bg-rose-950/70"
                                                >
                                                    Masuk sekarang
                                                </Link>
                                            )}
                                            {couponRequiresVerification && (
                                                <Link
                                                    href="/email/verify"
                                                    onClick={
                                                        persistCouponForReturn
                                                    }
                                                    className="inline-flex items-center rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80"
                                                >
                                                    Verifikasi email
                                                </Link>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <p className="mb-4 text-center text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                                    Dengan melanjutkan, Anda menyetujui{' '}
                                    <Link
                                        href="/terms"
                                        target="_blank"
                                        className="underline hover:text-zinc-900 dark:hover:text-zinc-200"
                                    >
                                        Syarat & Ketentuan
                                    </Link>
                                    ,{' '}
                                    <Link
                                        href="/privacy-policy"
                                        target="_blank"
                                        className="underline hover:text-zinc-900 dark:hover:text-zinc-200"
                                    >
                                        Kebijakan Privasi
                                    </Link>
                                    , serta{' '}
                                    <Link
                                        href="/refund-policy"
                                        target="_blank"
                                        className="underline hover:text-zinc-900 dark:hover:text-zinc-200"
                                    >
                                        Kebijakan Refund
                                    </Link>{' '}
                                    kami.
                                </p>

                                {!auth?.user &&
                                    Boolean(
                                        import.meta.env.VITE_TURNSTILE_SITE_KEY,
                                    ) && (
                                        <div
                                            id="checkout-turnstile"
                                            className="mb-4 flex w-full flex-col items-center rounded-xl"
                                        >
                                            <Turnstile
                                                ref={turnstileRef}
                                                siteKey={
                                                    import.meta.env
                                                        .VITE_TURNSTILE_SITE_KEY ||
                                                    ''
                                                }
                                                options={{
                                                    size: 'flexible',
                                                }}
                                                className="w-full"
                                                onSuccess={(token) =>
                                                    setData(
                                                        'cf-turnstile-response',
                                                        token,
                                                    )
                                                }
                                                onExpire={() =>
                                                    setData(
                                                        'cf-turnstile-response',
                                                        '',
                                                    )
                                                }
                                                onError={() =>
                                                    setData(
                                                        'cf-turnstile-response',
                                                        '',
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors[
                                                        'cf-turnstile-response'
                                                    ]
                                                }
                                                className="mt-2"
                                            />
                                        </div>
                                    )}

                                {hasUnavailableItems && (
                                    <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                        <span>
                                            Hapus item yang tidak tersedia untuk
                                            melanjutkan pembayaran.
                                        </span>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={
                                        checkoutProcessing ||
                                        hasUnavailableItems
                                    }
                                    className="flex w-full items-center justify-center rounded-full bg-[#ED2144] px-6 py-4 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#d4193b] focus:ring-2 focus:ring-[#ED2144] focus:ring-offset-2 focus:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {checkoutProcessing ? (
                                        <>
                                            <Loader2 className="mr-2 -ml-1 h-5 w-5 animate-spin text-white" />
                                            Memproses...
                                        </>
                                    ) : (
                                        <>
                                            Lanjutkan Pembayaran
                                            <ArrowRight className="ml-2 h-4 w-4" />
                                        </>
                                    )}
                                </button>

                                {/* DOKU Payment Badges */}
                                <div className="mt-6 space-y-3 border-t border-zinc-100 pt-6 text-center dark:border-white/10">
                                    <span className="block text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-[#a1ae9e]">
                                        Pembayaran Aman via DOKU
                                    </span>
                                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-[#dce6d4]">
                                        {(paymentBadges.length > 0
                                            ? paymentBadges
                                            : ['QRIS']
                                        ).map((badge) => (
                                            <span
                                                key={badge}
                                                className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]"
                                            >
                                                {badge}
                                            </span>
                                        ))}
                                    </div>
                                    <p className="text-xs text-zinc-500 dark:text-[#a1ae9e]">
                                        Link akses produk langsung terbuka
                                        setelah pembayaran terverifikasi.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="rounded-3xl border border-dashed border-zinc-300 bg-white py-24 text-center shadow-sm dark:border-white/15 dark:bg-[#141c13]">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-[#1e281d]">
                            <ShoppingBag className="h-8 w-8 text-zinc-400 dark:text-zinc-500" />
                        </div>
                        <h3 className="mb-2 text-lg font-bold text-zinc-900 dark:text-white">
                            Keranjang Kosong
                        </h3>
                        <p className="mx-auto mb-8 max-w-sm text-zinc-500 dark:text-zinc-400">
                            Anda belum menambahkan produk apa pun ke dalam
                            keranjang belanja.
                        </p>
                        <Link
                            href="/products"
                            className="inline-flex items-center justify-center rounded-full bg-[#ED2144] px-8 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-[0.98]"
                        >
                            Mulai Belanja
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </div>
                )}
            </div>

            {/* Sticky Mobile/Tablet Checkout Bar */}
            {hasItems && (
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-xl sm:px-6 lg:hidden dark:border-white/10 dark:bg-[#0a1209]/95 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)]">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
                        <div className="min-w-0">
                            <span className="block text-[11px] font-medium text-zinc-500 dark:text-[#a1ae9e]">
                                Total Pembayaran
                            </span>
                            <div className="flex items-baseline gap-1.5">
                                <span className="truncate text-base font-extrabold text-zinc-900 sm:text-lg dark:text-white">
                                    Rp{' '}
                                    {new Intl.NumberFormat('id-ID').format(
                                        finalTotal,
                                    )}
                                </span>
                                {discount > 0 && (
                                    <span className="shrink-0 text-[10px] font-semibold text-green-600 dark:text-emerald-400">
                                        Hemat Rp{' '}
                                        {new Intl.NumberFormat('id-ID').format(
                                            discount,
                                        )}
                                    </span>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            form="checkout-form"
                            disabled={checkoutProcessing || hasUnavailableItems}
                            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ED2144] px-5 py-3 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:bg-[#d4193b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-6 sm:text-sm"
                        >
                            {checkoutProcessing ? (
                                <>
                                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin text-white" />
                                    Memproses...
                                </>
                            ) : (
                                <>
                                    <span>Lanjutkan Pembayaran</span>
                                    <ArrowRight className="ml-1.5 h-4 w-4 shrink-0" />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </GuestLayout>
    );
}
