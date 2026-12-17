import { Head, Link, useForm, usePage } from '@inertiajs/react';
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
    XCircle,
    Package,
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
        category: {
            name: string;
        };
    };
    product_variation: {
        id: number;
        name: string;
        price: number;
        platform_type?: string;
        access_strategy?: string;
    } | null;
};

export default function CartIndex({ cartItems }: { cartItems: CartItem[] }) {
    const total = cartItems.reduce(
        (sum, item) =>
            sum +
            (item.effective_price ?? item.product_variation?.price ?? 0) *
                item.quantity,
        0,
    );

    const hasRestrictedDriveItem = cartItems.some(
        (item) =>
            item.product_variation?.access_strategy === 'gdrive_restricted',
    );

    const { auth } = usePage<any>().props;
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
        google_email: '',
        'cf-turnstile-response': '',
        meta_consent_granted: hasCookieConsent(),
    });
    const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);
    const { delete: removeDelete, processing: removeProcessing } = useForm();
    const [sameGoogleEmail, setSameGoogleEmail] = useState<boolean>(false);
    const [discount, setDiscount] = useState<number>(0);
    const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');
    const [couponMessage, setCouponMessage] = useState<string>('');
    const [couponError, setCouponError] = useState<string>('');
    const [validatingCoupon, setValidatingCoupon] = useState<boolean>(false);

    const clearCoupon = () => {
        setDiscount(0);
        setAppliedCouponCode('');
        setCouponMessage('');
        setCouponError('');
        setData('coupon_code', '');
        if (typeof window !== 'undefined') {
            window.sessionStorage.removeItem('miguna_promo_coupon_v1');
        }
    };

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const syncConsent = () => {
            setData('meta_consent_granted', hasCookieConsent());
        };

        window.addEventListener('cookie_consent_accepted', syncConsent);
        window.addEventListener('cookie_consent_declined', syncConsent);

        return () => {
            window.removeEventListener('cookie_consent_accepted', syncConsent);
            window.removeEventListener('cookie_consent_declined', syncConsent);
        };
    }, [setData]);

    const handleCheckout = (e: FormEvent) => {
        e.preventDefault();
        const checkoutValue = Math.max(0, total - discount);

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
                    item_category: item.product.category?.name || 'Uncategorized',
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
        checkoutPost(checkoutStore.url(), {
            onSuccess: () => {
                if (typeof window !== 'undefined') {
                    window.sessionStorage.removeItem('miguna_promo_coupon_v1');
                }
            },
            onError: () => {
                turnstileRef.current?.reset();
                setData('cf-turnstile-response', '');
            },
        });
    };

    const handleRemove = (id: number) => {
        removeDelete(cartRemove.url(id), {
            preserveScroll: true,
            onSuccess: () => {
                if (appliedCouponCode) {
                    setDiscount(0);
                    setAppliedCouponCode('');
                    setCouponMessage('');
                    setCouponError('');
                }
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

        try {
            const response = await axios.post(validateCoupon.url(), {
                coupon_code: normalizedCode,
                subtotal: total,
                customer_email: data.customer_email.trim() || undefined,
            });

            if (response.data.valid) {
                setData('coupon_code', normalizedCode);
                setDiscount(response.data.discount);
                setAppliedCouponCode(normalizedCode);
                setCouponMessage(response.data.message);
            }
        } catch (error: any) {
            setDiscount(0);
            setAppliedCouponCode('');
            if (error.response && error.response.data) {
                setCouponError(
                    error.response.data.message || 'Kupon tidak valid.',
                );
            } else {
                setCouponError('Terjadi kesalahan.');
            }
        } finally {
            setValidatingCoupon(false);
        }
    };

    const applyCoupon = () => validateCouponCode(data.coupon_code);

    useEffect(() => {
        if (typeof window === 'undefined' || cartItems.length === 0) {
            return;
        }
        const params = new URLSearchParams(window.location.search);
        const queryCoupon =
            params.get('coupon')?.trim().toUpperCase() ||
            window.sessionStorage
                .getItem('miguna_promo_coupon_v1')
                ?.trim()
                .toUpperCase();
        if (queryCoupon) {
            setData('coupon_code', queryCoupon);
            void validateCouponCode(queryCoupon);
        }
        // Only auto-apply coupon from query string or promo banner once on initial mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const finalTotal = Math.max(0, total - discount);

    return (
        <GuestLayout>
            <Head title="Keranjang Belanja" />

            <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
                <div className="mb-8 flex items-center gap-3">
                    <div className="rounded-xl bg-rose-50 p-2.5 text-[#ED2144] dark:bg-rose-950/30 dark:text-[#F85A89]">
                        <ShoppingBag className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                            Keranjang Belanja
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Selesaikan pembayaran Anda untuk mendapatkan akses
                            unduhan otomatis.
                        </p>
                    </div>
                </div>

                {cartItems.length > 0 ? (
                    <form
                        onSubmit={handleCheckout}
                        className="flex flex-col gap-8 lg:flex-row"
                    >
                        {/* Cart Items and Guest Form */}
                        <div className="flex flex-col gap-8 lg:w-2/3">
                            <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#141c13]">
                                <div className="divide-y divide-zinc-100 dark:divide-white/10">
                                    {cartItems.map((item) => (
                                        <div
                                            key={item.id}
                                            className="group flex flex-col items-start gap-6 p-6 sm:flex-row sm:items-center"
                                        >
                                            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-zinc-200/50 bg-zinc-100 dark:border-white/10 dark:bg-[#1e281d]">
                                                {item.product.cover_image ? (
                                                    <img
                                                        src={`/storage/${item.product.cover_image}`}
                                                        alt={item.product.title}
                                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-400 dark:text-zinc-600">
                                                        Tidak ada gambar
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span className="mb-1 block text-[10px] font-semibold tracking-wider text-[#ED2144] uppercase dark:text-[#F85A89]">
                                                    {
                                                        item.product.category
                                                            ?.name
                                                    }
                                                </span>
                                                <Link
                                                    href={`/products/${item.product.slug}`}
                                                    className="line-clamp-1 text-lg font-semibold text-zinc-900 transition-colors hover:text-[#ED2144] dark:text-white dark:hover:text-[#F85A89]"
                                                >
                                                    {item.product.title}
                                                </Link>
                                                {item.product_variation && (
                                                    <div className="mt-1.5 flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                                                        <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-600 ring-1 ring-zinc-500/10 ring-inset dark:bg-[#1e281d] dark:text-[#dce6d4] dark:ring-white/10">
                                                            {
                                                                item
                                                                    .product_variation
                                                                    .name
                                                            }
                                                        </span>
                                                    </div>
                                                )}
                                                {item.bundle_name &&
                                                    item.bundle_discount_percentage && (
                                                        <div className="mt-2 flex items-center gap-1.5">
                                                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/60 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#ED2144] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-[#F85A89]">
                                                                <Package className="h-3 w-3 text-[#ED2144] dark:text-[#F85A89]" />
                                                                Paket:{' '}
                                                                {
                                                                    item.bundle_name
                                                                }{' '}
                                                                (-
                                                                {
                                                                    item.bundle_discount_percentage
                                                                }
                                                                %)
                                                            </span>
                                                        </div>
                                                    )}
                                            </div>
                                            <div className="flex w-full flex-row items-center justify-between gap-4 sm:w-auto sm:flex-col sm:items-end sm:gap-2">
                                                <div className="text-right">
                                                    {item.bundle_discount_percentage &&
                                                        item.bundle_discount_percentage >
                                                            0 && (
                                                            <div className="text-xs text-zinc-400 line-through">
                                                                Rp{' '}
                                                                {new Intl.NumberFormat(
                                                                    'id-ID',
                                                                ).format(
                                                                    (item
                                                                        .product_variation
                                                                        ?.price ||
                                                                        0) *
                                                                        item.quantity,
                                                                )}
                                                            </div>
                                                        )}
                                                    <div className="text-lg font-semibold whitespace-nowrap text-zinc-900 dark:text-white">
                                                        Rp{' '}
                                                        {new Intl.NumberFormat(
                                                            'id-ID',
                                                        ).format(
                                                            ((item.effective_price ??
                                                                item
                                                                    .product_variation
                                                                    ?.price) ||
                                                                0) *
                                                                item.quantity,
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4]">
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
                                                        className="inline-flex items-center text-sm font-medium text-zinc-400 transition-colors hover:text-red-600 disabled:opacity-50 dark:text-zinc-500 dark:hover:text-red-400"
                                                    >
                                                        <Trash2 className="mr-1.5 h-4 w-4" />
                                                        Hapus
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {!auth?.user && (
                                <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                                    <div className="mb-6 flex items-center gap-4">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ED2144] text-white shadow-md">
                                            <span className="text-base font-bold">
                                                1
                                            </span>
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-bold text-zinc-900 dark:text-white">
                                                Data Pembeli
                                            </h4>
                                            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                                                Lengkapi data di bawah ini untuk
                                                menerima pesanan Anda.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Email Safety Alert */}
                                    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-950/20">
                                        <div className="mt-0.5 shrink-0 rounded-lg bg-amber-100 p-1 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                            <Ticket className="h-4 w-4" />
                                        </div>
                                        <p className="text-xs leading-relaxed text-amber-800 sm:text-sm dark:text-amber-300">
                                            <strong>Perhatian:</strong> Pastikan
                                            alamat email Anda aktif dan benar.
                                            Tautan unduhan berkas dan invoice
                                            akan dikirimkan otomatis ke alamat
                                            email ini setelah transaksi
                                            berhasil.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                        <div className="sm:col-span-2">
                                            <label className="mb-2 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
                                                Nama Lengkap
                                            </label>
                                            <input
                                                type="text"
                                                value={data.customer_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'customer_name',
                                                        e.target.value,
                                                    )
                                                }
                                                className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3.5 text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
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
                                            <label className="mb-2 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
                                                Email (Untuk pengiriman produk)
                                            </label>
                                            <input
                                                type="email"
                                                value={data.customer_email}
                                                onChange={(e) => {
                                                    const nextEmail =
                                                        e.target.value;
                                                    setData((prev) => ({
                                                        ...prev,
                                                        customer_email:
                                                            nextEmail,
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
                                                            'Email pembeli berubah. Silakan klik Terapkan ulang untuk memvalidasi kupon.',
                                                        );
                                                    }
                                                }}
                                                className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3.5 text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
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
                                            <label className="mb-2 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
                                                Nomor WhatsApp
                                            </label>
                                            <input
                                                type="text"
                                                value={data.customer_phone}
                                                onChange={(e) =>
                                                    setData(
                                                        'customer_phone',
                                                        e.target.value,
                                                    )
                                                }
                                                className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3.5 text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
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
                                            <div className="md:col-span-2">
                                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                    <label className="block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
                                                        Email Akun Google /
                                                        Gmail untuk Izin Drive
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
                                                    type="email"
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
                                                    className="block w-full rounded-xl border-zinc-200 bg-zinc-50 px-4 py-3.5 text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:placeholder-[#a1ae9e]/60"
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
                                                    terbatas. Pastikan alamat
                                                    terhubung ke akun Google
                                                    aktif Anda.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {auth?.user && (
                                <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#141c13]">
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
                                        <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 dark:border-green-800 dark:bg-green-950/60 dark:text-green-400">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Akun Terverifikasi
                                        </span>
                                    </div>
                                    <div className="border-t border-zinc-100 pt-2 dark:border-white/10">
                                        <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
                                            Nomor WhatsApp untuk Notifikasi &
                                            Tautan Unduhan (Opsional)
                                        </label>
                                        <input
                                            type="text"
                                            value={data.customer_phone}
                                            onChange={(e) =>
                                                setData(
                                                    'customer_phone',
                                                    e.target.value,
                                                )
                                            }
                                            className="block w-full max-w-md rounded-xl border-zinc-200 bg-zinc-50 px-4 py-2.5 text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                            placeholder="Contoh: 081234567890"
                                        />
                                        {errors.customer_phone && (
                                            <p className="mt-1.5 text-xs font-medium text-red-500">
                                                {errors.customer_phone}
                                            </p>
                                        )}
                                        <p className="mt-1 text-xs text-zinc-500">
                                            Konfirmasi pesanan dan tautan akses
                                            produk akan dikirimkan ke WhatsApp
                                            Anda setelah transaksi selesai.
                                        </p>
                                    </div>
                                    {hasRestrictedDriveItem && (
                                        <div className="border-t border-zinc-100 pt-3 dark:border-white/10">
                                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                                <label className="block text-[11px] font-bold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
                                                    Email Akun Google / Gmail
                                                    untuk Izin Drive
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
                                                type="email"
                                                value={data.google_email}
                                                onChange={(e) => {
                                                    setSameGoogleEmail(false);
                                                    setData(
                                                        'google_email',
                                                        e.target.value,
                                                    );
                                                }}
                                                required
                                                className="block w-full max-w-md rounded-xl border-zinc-200 bg-zinc-50 px-4 py-2.5 text-zinc-900 placeholder-zinc-400 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
                                                placeholder="nama@gmail.com"
                                            />
                                            {errors.google_email && (
                                                <p className="mt-1.5 text-xs font-medium text-red-500">
                                                    {errors.google_email}
                                                </p>
                                            )}
                                            <p className="mt-1 text-xs text-zinc-500">
                                                Wajib diisi untuk produk Google
                                                Drive terbatas agar izin Viewer
                                                dibuka ke akun Google Anda.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Order Summary */}
                        <div className="lg:w-1/3">
                            <div className="sticky top-24 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#141c13]">
                                <h3 className="mb-6 text-lg font-bold text-zinc-900 dark:text-white">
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
                                        <span className="text-2xl font-bold text-zinc-900 dark:text-white">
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
                                            value={data.coupon_code}
                                            onChange={(e) => {
                                                const nextVal =
                                                    e.target.value.toUpperCase();
                                                setData('coupon_code', nextVal);
                                                if (
                                                    appliedCouponCode &&
                                                    nextVal.trim() !==
                                                        appliedCouponCode
                                                ) {
                                                    setDiscount(0);
                                                    setAppliedCouponCode('');
                                                    setCouponMessage('');
                                                }
                                                if (couponError)
                                                    setCouponError('');
                                            }}
                                            placeholder="Ketik kode di sini"
                                            className="block w-full rounded-xl border-zinc-200 bg-zinc-50 pl-9 text-zinc-900 shadow-sm transition-colors focus:border-[#ED2144] focus:ring-[#ED2144] sm:text-sm dark:border-white/10 dark:bg-[#1e281d] dark:text-[#f4f7f3]"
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
                                                    !data.coupon_code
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
                                        <p className="mt-2 flex items-center text-xs font-medium text-red-600 dark:text-red-400">
                                            <XCircle className="mr-1 h-3 w-3" />{' '}
                                            {couponError}
                                        </p>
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
                                        Kebijakan Pengembalian Dana
                                    </Link>{' '}
                                    kami.
                                </p>

                                {!auth?.user &&
                                    Boolean(
                                        import.meta.env.VITE_TURNSTILE_SITE_KEY,
                                    ) && (
                                        <div className="mb-4 flex w-full flex-col items-center overflow-hidden rounded-xl">
                                            <Turnstile
                                                ref={turnstileRef}
                                                siteKey={
                                                    import.meta.env
                                                        .VITE_TURNSTILE_SITE_KEY ||
                                                    ''
                                                }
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

                                <button
                                    type="submit"
                                    disabled={checkoutProcessing}
                                    className="flex w-full items-center justify-center rounded-full bg-[#ED2144] px-6 py-4 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#d4193b] focus:ring-2 focus:ring-[#ED2144] focus:ring-offset-2 focus:outline-none active:scale-[0.98] disabled:opacity-70"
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
                                    <span className="block text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                                        Didukung Pembayaran Resmi DOKU
                                    </span>
                                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                                        <span className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]">
                                            BRI VA
                                        </span>
                                        <span className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]">
                                            BNI VA
                                        </span>
                                        <span className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]">
                                            Permata VA
                                        </span>
                                        <span className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]">
                                            QRIS
                                        </span>
                                        <span className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]">
                                            e-Wallet
                                        </span>
                                        <span className="rounded-md border border-zinc-200/60 bg-zinc-100 px-2 py-0.5 dark:border-white/10 dark:bg-[#1e281d]">
                                            Alfamart / Indomaret
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                                        Akses unduhan tersedia otomatis setelah
                                        pembayaran terverifikasi.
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
        </GuestLayout>
    );
}
