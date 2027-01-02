import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    BarChart3,
    Check,
    CheckCircle2,
    ChevronRight,
    Cookie,
    Copy,
    ExternalLink,
    Eye,
    KeyRound,
    MessageCircle,
    RefreshCw,
    Save,
    Send,
    ShieldAlert,
    Store,
    Tag,
    Wrench,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { AdminTabBar, type AdminTabItem } from '@/components/admin-tab-bar';
import { FilePreviewImage } from '@/components/file-preview-image';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppSelect } from '@/components/ui/app-select';
import { Textarea } from '@/components/ui/textarea';
import AdminLayout from '@/layouts/AdminLayout';
import { localDateTimeInputToIso, toLocalDateTimeInputValue } from '@/lib/date';
import { cn } from '@/lib/utils';
import admin from '@/routes/admin';

type SettingsTabKey =
    | 'identity'
    | 'promo'
    | 'whatsapp'
    | 'seo_analytics'
    | 'maintenance';

const VALID_SETTINGS_TABS: SettingsTabKey[] = [
    'identity',
    'promo',
    'whatsapp',
    'seo_analytics',
    'maintenance',
];

const TAB_ERROR_KEYS: Record<SettingsTabKey, string[]> = {
    identity: [
        'logo',
        'remove_logo',
        'site_name',
        'support_email',
        'contact_phone',
        'address',
        'titlebar_brand',
        'titlebar_separator',
        'checkout_payment_badges',
    ],
    promo: [
        'flash_sale_active',
        'flash_sale_title',
        'flash_sale_badge_text',
        'flash_sale_discount_percentage',
        'flash_sale_coupon_code',
        'flash_sale_auto_apply',
        'flash_sale_ends_at',
        'reviews_require_moderation',
        'review_reminder_days',
        'referral_enabled',
        'referral_friend_discount_percentage',
        'referral_referrer_discount_percentage',
        'referral_min_purchase',
        'referral_reward_expiry_days',
        'referral_cookie_days',
        'abandoned_cart_reminder_enabled',
        'abandoned_cart_delay_hours',
    ],
    whatsapp: [
        'whatsapp_notification_active',
        'whatsapp_provider',
        'whatsapp_api_token',
        'clear_whatsapp_api_token',
        'whatsapp_message_template',
    ],
    seo_analytics: [
        'google_site_verification',
        'gtm_id',
        'meta_pixel_id',
        'meta_capi_enabled',
        'meta_capi_access_token',
        'clear_meta_capi_access_token',
        'meta_test_event_code',
        'ga4_measurement_id',
        'ga4_mp_enabled',
        'ga4_api_secret',
        'clear_ga4_api_secret',
        'ga4_property_id',
        'gsc_site_url',
        'cookie_banner_title',
        'cookie_banner_description',
        'cookie_banner_accept_label',
        'cookie_banner_decline_label',
        'cookie_footer_button_label',
    ],
    maintenance: [
        'maintenance_enabled',
        'maintenance_title',
        'maintenance_message',
        'maintenance_eta',
    ],
};

const WHATSAPP_TEMPLATE_VARIABLES = [
    { token: '{customer_name}', label: 'Nama Pembeli' },
    { token: '{order_number}', label: 'Nomor Pesanan' },
    { token: '{total_amount}', label: 'Total Nominal' },
    { token: '{product_names}', label: 'Daftar Produk' },
    { token: '{download_url}', label: 'Link Unduh File' },
    { token: '{invoice_url}', label: 'Link Invoice PDF' },
    { token: '{license_keys}', label: 'Daftar Kunci Lisensi' },
    { token: '{site_name}', label: 'Nama Toko' },
];

const RELATED_SHORTCUTS = [
    {
        label: 'Konten Beranda & Footer',
        description: 'Banner utama, FAQ, bagian bawah, dan SEO beranda',
        href: '/admin/home-content',
    },
    {
        label: 'Halaman Legal',
        description: 'Syarat, privasi, dan kebijakan refund',
        href: '/admin/legal-pages',
    },
    {
        label: 'Kupon Diskon',
        description: 'Kode kupon aktif untuk potongan checkout',
        href: '/admin/coupons',
    },
    {
        label: 'Produk',
        description: 'Katalog produk dan pengaturan SEO produk',
        href: '/admin/products',
    },
    {
        label: 'Artikel',
        description: 'Daftar artikel dan pengaturan SEO artikel',
        href: '/admin/articles',
    },
];

export default function SettingsIndex({ settings }: { settings: any }) {
    const [activeTab, setActiveTab] = useState<SettingsTabKey>(() => {
        if (typeof window !== 'undefined') {
            const tabParam = new URLSearchParams(window.location.search).get(
                'tab',
            ) as SettingsTabKey | null;
            if (tabParam && VALID_SETTINGS_TABS.includes(tabParam)) {
                return tabParam;
            }
        }
        return 'identity';
    });

    const { data, setData, transform, post, processing, errors } = useForm({
        site_name: settings.site_name || '',
        titlebar_brand: settings.titlebar_brand || '',
        titlebar_separator: settings.titlebar_separator || '|',
        support_email: settings.support_email || '',
        contact_phone: settings.contact_phone || '',
        address: settings.address || '',
        checkout_payment_badges: settings.checkout_payment_badges || 'QRIS',
        logo: null as File | null,
        remove_logo: false,
        flash_sale_active: settings.flash_sale_active ?? true,
        flash_sale_title: settings.flash_sale_title || '',
        flash_sale_ends_at: toLocalDateTimeInputValue(
            settings.flash_sale_ends_at,
        ),
        flash_sale_badge_text: settings.flash_sale_badge_text || '',
        flash_sale_discount_percentage:
            settings.flash_sale_discount_percentage ?? 30,
        flash_sale_coupon_code: settings.flash_sale_coupon_code || '',
        flash_sale_auto_apply: settings.flash_sale_auto_apply ?? false,
        reviews_require_moderation:
            settings.reviews_require_moderation ?? false,
        review_reminder_days: settings.review_reminder_days ?? 3,
        referral_enabled: settings.referral_enabled ?? true,
        referral_friend_discount_percentage:
            settings.referral_friend_discount_percentage ?? 10,
        referral_referrer_discount_percentage:
            settings.referral_referrer_discount_percentage ?? 15,
        referral_min_purchase: settings.referral_min_purchase ?? 50000,
        referral_reward_expiry_days: settings.referral_reward_expiry_days ?? 60,
        referral_cookie_days: settings.referral_cookie_days ?? 30,
        abandoned_cart_reminder_enabled:
            settings.abandoned_cart_reminder_enabled ?? true,
        abandoned_cart_delay_hours: settings.abandoned_cart_delay_hours ?? 2,
        whatsapp_notification_active:
            settings.whatsapp_notification_active ?? false,
        whatsapp_provider: settings.whatsapp_provider || 'fonnte',
        whatsapp_api_token: '',
        clear_whatsapp_api_token: false,
        whatsapp_message_template: settings.whatsapp_message_template || '',
        google_site_verification: settings.google_site_verification || '',
        gtm_id: settings.gtm_id || '',
        meta_pixel_id: settings.meta_pixel_id || '',
        meta_capi_enabled: settings.meta_capi_enabled ?? false,
        meta_capi_access_token: '',
        clear_meta_capi_access_token: false,
        meta_test_event_code: settings.meta_test_event_code || '',
        ga4_measurement_id: settings.ga4_measurement_id || '',
        ga4_mp_enabled: settings.ga4_mp_enabled ?? false,
        ga4_api_secret: '',
        clear_ga4_api_secret: false,
        ga4_property_id: settings.ga4_property_id || '',
        gsc_site_url: settings.gsc_site_url || '',
        cookie_banner_title: settings.cookie_banner_title || '',
        cookie_banner_description: settings.cookie_banner_description || '',
        cookie_banner_accept_label: settings.cookie_banner_accept_label || '',
        cookie_banner_decline_label: settings.cookie_banner_decline_label || '',
        cookie_footer_button_label: settings.cookie_footer_button_label || '',
        maintenance_enabled: settings.maintenance_enabled ?? false,
        maintenance_title: settings.maintenance_title || '',
        maintenance_message: settings.maintenance_message || '',
        maintenance_eta: settings.maintenance_eta || '',
    });

    const [isRotatingPreviewToken, setIsRotatingPreviewToken] = useState(false);
    const [copiedPreviewUrl, setCopiedPreviewUrl] = useState(false);

    const [testPhone, setTestPhone] = useState('');
    const [isSendingTest, setIsSendingTest] = useState(false);
    const [testResult, setTestResult] = useState<{
        success: boolean;
        message: string;
    } | null>(null);
    const [isSendingCapiTest, setIsSendingCapiTest] = useState(false);
    const [capiTestResult, setCapiTestResult] = useState<{
        success: boolean;
        message: string;
    } | null>(null);
    const [isSendingGa4Test, setIsSendingGa4Test] = useState(false);
    const [ga4TestResult, setGa4TestResult] = useState<{
        success: boolean;
        message: string;
    } | null>(null);
    const [isSyncingGoogleInsights, setIsSyncingGoogleInsights] =
        useState(false);
    const [isDisconnectingGoogle, setIsDisconnectingGoogle] = useState(false);
    const [copiedSeoUrl, setCopiedSeoUrl] = useState<string | null>(null);

    const previewTitlebarBrand =
        data.titlebar_brand.trim() || data.site_name.trim() || 'Miguna';
    const previewTitlebarSeparator = data.titlebar_separator || '|';
    const titlebarSeparators: string[] = settings.titlebar_separators || [
        '|',
        '-',
        '—',
        '•',
    ];
    const cookieDefaults = {
        title:
            settings.cookie_consent_defaults?.title || 'Pemberitahuan Cookie',
        description:
            settings.cookie_consent_defaults?.description ||
            'Kami menggunakan cookie esensial untuk fungsi keranjang belanja, keamanan, dan sesi akun. Cookie analitik (Google Tag Manager) serta cookie pemasaran pihak ketiga (dari Meta Pixel) hanya diaktifkan apabila Anda menyetujuinya.',
        accept_label:
            settings.cookie_consent_defaults?.accept_label || 'Terima Semua',
        decline_label:
            settings.cookie_consent_defaults?.decline_label || 'Tolak',
        footer_button_label:
            settings.cookie_consent_defaults?.footer_button_label ||
            'Pengaturan Cookie',
    };
    const hasCustomCookieText = Boolean(
        data.cookie_banner_title.trim() ||
        data.cookie_banner_description.trim() ||
        data.cookie_banner_accept_label.trim() ||
        data.cookie_banner_decline_label.trim() ||
        data.cookie_footer_button_label.trim(),
    );
    const previewCookieTitle =
        data.cookie_banner_title.trim() || cookieDefaults.title;
    const previewCookieDescription =
        data.cookie_banner_description.trim() || cookieDefaults.description;
    const previewCookieAcceptLabel =
        data.cookie_banner_accept_label.trim() || cookieDefaults.accept_label;
    const previewCookieDeclineLabel =
        data.cookie_banner_decline_label.trim() || cookieDefaults.decline_label;

    const resetCookieBannerDefaults = () => {
        setData((prev) => ({
            ...prev,
            cookie_banner_title: '',
            cookie_banner_description: '',
            cookie_banner_accept_label: '',
            cookie_banner_decline_label: '',
            cookie_footer_button_label: '',
        }));
    };

    const errorMap = errors as Record<string, string | undefined>;
    const hasTabError = (tab: SettingsTabKey) =>
        TAB_ERROR_KEYS[tab].some((field) => Boolean(errorMap[field]));
    const hasAnyError = Object.keys(errors).length > 0;

    const tabs: AdminTabItem<SettingsTabKey>[] = [
        {
            key: 'identity',
            label: 'Identitas & Brand',
            icon: Store,
            hasError: hasTabError('identity'),
        },
        {
            key: 'promo',
            label: 'Promo & Flash Sale',
            icon: Tag,
            hasError: hasTabError('promo'),
        },
        {
            key: 'whatsapp',
            label: 'Notifikasi WhatsApp',
            icon: MessageCircle,
            hasError: hasTabError('whatsapp'),
        },
        {
            key: 'seo_analytics',
            label: 'SEO & Analitik',
            icon: BarChart3,
            hasError: hasTabError('seo_analytics'),
        },
        {
            key: 'maintenance',
            label: 'Mode Maintenance',
            icon: Wrench,
            badge: data.maintenance_enabled ? 'Aktif' : undefined,
            hasError: hasTabError('maintenance'),
        },
    ];

    const maintenanceDefaults = {
        title:
            settings.maintenance_defaults?.title ||
            'Sesuatu yang baru, segera hadir.',
        message:
            settings.maintenance_defaults?.message ||
            'Website Miguna sedang dalam tahap persiapan peluncuran dan pemeliharaan sistem. Kami akan segera hadir kembali untuk Anda.',
    };

    const copyPreviewLink = () => {
        const previewUrl: string | null =
            settings.maintenance_preview_url || null;
        if (
            !previewUrl ||
            typeof navigator === 'undefined' ||
            !navigator.clipboard?.writeText
        ) {
            return;
        }
        void navigator.clipboard.writeText(previewUrl).then(() => {
            setCopiedPreviewUrl(true);
            setTimeout(() => setCopiedPreviewUrl(false), 2000);
        });
    };

    const [confirmRotateOpen, setConfirmRotateOpen] = useState(false);
    const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);

    const handleRotatePreviewToken = () => {
        setIsRotatingPreviewToken(true);
        router.post(
            admin.settings.maintenance.rotatePreviewToken.url(),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsRotatingPreviewToken(false);
                    setConfirmRotateOpen(false);
                },
            },
        );
    };

    const resetMaintenanceCopyDefaults = () => {
        setData((prev) => ({
            ...prev,
            maintenance_title: '',
            maintenance_message: '',
        }));
    };

    const isGscVerified = Boolean(
        data.google_site_verification ||
        settings.has_env_google_site_verification,
    );
    const isGtmActive = Boolean(data.gtm_id || settings.has_env_gtm_id);
    const isMetaCapiActive = Boolean(
        data.meta_capi_enabled || settings.has_env_meta_capi_fallback,
    );
    const isGa4MpActive = Boolean(
        data.ga4_mp_enabled || settings.has_env_ga4_mp_fallback,
    );
    const isGoogleInsightsConnected = Boolean(
        settings.google_insights?.connected,
    );

    const handleSendGa4Test = () => {
        setIsSendingGa4Test(true);
        setGa4TestResult(null);

        router.post(
            '/admin/settings/test-ga4',
            {
                ga4_measurement_id: data.ga4_measurement_id,
                ga4_api_secret: data.ga4_api_secret,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    const flash = page.props?.flash;
                    if (flash?.success) {
                        setGa4TestResult({
                            success: true,
                            message: flash.success,
                        });
                    } else if (flash?.error) {
                        setGa4TestResult({
                            success: false,
                            message: flash.error,
                        });
                    }
                },
                onError: () => {
                    setGa4TestResult({
                        success: false,
                        message: 'Gagal menguji koneksi Google Analytics.',
                    });
                },
                onFinish: () => setIsSendingGa4Test(false),
            },
        );
    };

    const handleSyncGoogleInsights = () => {
        setIsSyncingGoogleInsights(true);
        router.post(
            '/admin/settings/google-insights/sync',
            {},
            {
                preserveScroll: true,
                onFinish: () => setIsSyncingGoogleInsights(false),
            },
        );
    };

    const handleDisconnectGoogleInsights = () => {
        setIsDisconnectingGoogle(true);
        router.delete('/admin/settings/google-insights/disconnect', {
            preserveScroll: true,
            onFinish: () => {
                setIsDisconnectingGoogle(false);
                setConfirmDisconnectOpen(false);
            },
        });
    };

    const copySeoLink = (key: string, value: string) => {
        if (
            typeof navigator === 'undefined' ||
            !navigator.clipboard?.writeText
        ) {
            return;
        }
        void navigator.clipboard.writeText(value).then(() => {
            setCopiedSeoUrl(key);
            setTimeout(() => setCopiedSeoUrl(null), 2000);
        });
    };

    const handleSendCapiTest = () => {
        setIsSendingCapiTest(true);
        setCapiTestResult(null);

        router.post(
            '/admin/settings/test-meta-capi',
            {
                meta_pixel_id: data.meta_pixel_id,
                meta_capi_access_token: data.meta_capi_access_token,
                meta_test_event_code: data.meta_test_event_code,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    const flash = page.props?.flash;
                    if (flash?.success) {
                        setCapiTestResult({
                            success: true,
                            message: flash.success,
                        });
                    } else if (flash?.error) {
                        setCapiTestResult({
                            success: false,
                            message: flash.error,
                        });
                    }
                },
                onError: (err) => {
                    setCapiTestResult({
                        success: false,
                        message:
                            (Object.values(err)[0] as string) ||
                            'Gagal mengirim data uji coba ke Meta.',
                    });
                },
                onFinish: () => setIsSendingCapiTest(false),
            },
        );
    };

    const handleSendTest = () => {
        if (!testPhone) return;
        setIsSendingTest(true);
        setTestResult(null);

        router.post(
            '/admin/settings/test-whatsapp',
            {
                phone: testPhone,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    const flash = page.props?.flash;
                    if (flash?.success) {
                        setTestResult({
                            success: true,
                            message: flash.success,
                        });
                    } else if (flash?.error) {
                        setTestResult({ success: false, message: flash.error });
                    }
                },
                onError: (err) => {
                    setTestResult({
                        success: false,
                        message:
                            (Object.values(err)[0] as string) ||
                            'Gagal mengirim pesan uji coba.',
                    });
                },
                onFinish: () => setIsSendingTest(false),
            },
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            flash_sale_ends_at: localDateTimeInputToIso(
                formData.flash_sale_ends_at,
            ),
        }));
        post(admin.settings.update.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setData((prev) => ({
                    ...prev,
                    whatsapp_api_token: '',
                    clear_whatsapp_api_token: false,
                    meta_capi_access_token: '',
                    clear_meta_capi_access_token: false,
                    ga4_api_secret: '',
                    clear_ga4_api_secret: false,
                }));
            },
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Pengaturan', href: admin.settings.index() },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Pengaturan | Admin" />

            <PageHeader
                title="Pengaturan Situs"
                description="Kelola identitas toko, promo flash sale, notifikasi WhatsApp, serta integrasi SEO dan analitik dalam satu halaman."
            />

            <AdminTabBar
                tabs={tabs}
                activeTab={activeTab}
                onChange={setActiveTab}
                ariaLabel="Kategori pengaturan situs"
                className="mb-6"
            />

            <form
                onSubmit={submit}
                encType="multipart/form-data"
                className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
            >
                {/* Kolom Utama */}
                <div className="min-w-0 space-y-6 lg:col-span-8">
                    {activeTab === 'identity' && (
                        <>
                            {/* Card 1: Identitas Toko */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Identitas Toko
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Informasi ini tampil di header, bagian
                                        bawah halaman, invoice, dan email yang
                                        dikirim ke pembeli.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <div className="grid max-w-md gap-2">
                                        <Label htmlFor="logo">Logo Situs</Label>
                                        {(data.logo ||
                                            (settings.logo_url &&
                                                !data.remove_logo)) && (
                                            <div className="border-border bg-muted/30 flex justify-center rounded-xl border p-4">
                                                {data.logo ? (
                                                    <FilePreviewImage
                                                        file={data.logo}
                                                        alt="Preview logo situs"
                                                        className="h-12 object-contain"
                                                    />
                                                ) : (
                                                    <img
                                                        src={settings.logo_url}
                                                        alt="Logo situs"
                                                        className="h-12 object-contain"
                                                    />
                                                )}
                                            </div>
                                        )}
                                        <Input
                                            id="logo"
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const nextFile = e.target.files
                                                    ? e.target.files[0]
                                                    : null;
                                                setData((prev) => ({
                                                    ...prev,
                                                    logo: nextFile,
                                                    remove_logo: nextFile
                                                        ? false
                                                        : prev.remove_logo,
                                                }));
                                            }}
                                        />
                                        {settings.logo_url && (
                                            <label className="text-muted-foreground mt-1 flex cursor-pointer items-center gap-2 text-xs">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(
                                                        data.remove_logo,
                                                    )}
                                                    onChange={(e) => {
                                                        const checked =
                                                            e.target.checked;
                                                        setData((prev) => ({
                                                            ...prev,
                                                            remove_logo:
                                                                checked,
                                                            logo: checked
                                                                ? null
                                                                : prev.logo,
                                                        }));
                                                    }}
                                                    className="border-border text-primary focus:ring-primary h-3.5 w-3.5 rounded"
                                                />
                                                <span>
                                                    Hapus logo kustom (gunakan
                                                    logo bawaan)
                                                </span>
                                            </label>
                                        )}
                                        <p className="text-muted-foreground text-xs">
                                            Format PNG atau JPG maksimal 2MB.
                                            Biarkan kosong jika tidak ingin
                                            mengubah logo saat ini.
                                        </p>
                                        <InputError message={errors.logo} />
                                    </div>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="site_name">
                                                Nama Toko{' '}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="site_name"
                                                value={data.site_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'site_name',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                            <InputError
                                                message={errors.site_name}
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="support_email">
                                                Email Bantuan{' '}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="support_email"
                                                type="email"
                                                value={data.support_email}
                                                onChange={(e) =>
                                                    setData(
                                                        'support_email',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                            <InputError
                                                message={errors.support_email}
                                            />
                                        </div>

                                        <div className="grid gap-2 sm:col-span-2">
                                            <Label htmlFor="contact_phone">
                                                Nomor Telepon &amp; WhatsApp
                                            </Label>
                                            <Input
                                                id="contact_phone"
                                                type="text"
                                                value={data.contact_phone}
                                                onChange={(e) =>
                                                    setData(
                                                        'contact_phone',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: 6281234567890"
                                            />
                                            <InputError
                                                message={errors.contact_phone}
                                            />
                                        </div>

                                        <div className="grid gap-2 sm:col-span-2">
                                            <Label htmlFor="address">
                                                Alamat Fisik
                                            </Label>
                                            <Textarea
                                                id="address"
                                                rows={3}
                                                value={data.address}
                                                onChange={(e) =>
                                                    setData(
                                                        'address',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Masukkan alamat kantor atau domisili usaha"
                                            />
                                            <InputError
                                                message={errors.address}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 2: Judul Tab Browser */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Judul Tab Browser
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Atur nama toko dan tanda pemisah yang
                                        tampil pada judul tab browser di setiap
                                        halaman.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="titlebar_brand">
                                                Nama Toko di Tab Browser
                                            </Label>
                                            <Input
                                                id="titlebar_brand"
                                                value={data.titlebar_brand}
                                                onChange={(e) =>
                                                    setData(
                                                        'titlebar_brand',
                                                        e.target.value,
                                                    )
                                                }
                                                maxLength={80}
                                                placeholder={
                                                    data.site_name.trim() ||
                                                    'Miguna'
                                                }
                                            />
                                            <p className="text-muted-foreground text-xs">
                                                Kosongkan untuk memakai Nama
                                                Toko secara otomatis pada
                                                akhiran tab browser.
                                            </p>
                                            <InputError
                                                message={errors.titlebar_brand}
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="titlebar_separator">
                                                Tanda Pemisah Judul Tab
                                            </Label>
                                            <AppSelect
                                                id="titlebar_separator"
                                                value={data.titlebar_separator}
                                                onChange={(val) =>
                                                    setData(
                                                        'titlebar_separator',
                                                        val,
                                                    )
                                                }
                                                options={titlebarSeparators.map(
                                                    (sep) => ({
                                                        value: sep,
                                                        label:
                                                            sep === '|'
                                                                ? '| (Garis Tegak — Bawaan)'
                                                                : sep === '-'
                                                                  ? '- (Tanda Hubung)'
                                                                  : sep === '—'
                                                                    ? '— (Garis Panjang)'
                                                                    : '• (Titik Tengah)',
                                                    }),
                                                )}
                                            />
                                            <InputError
                                                message={
                                                    errors.titlebar_separator
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="border-border bg-muted/25 rounded-xl border px-4 py-3">
                                        <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                            Preview Judul Tab Browser
                                        </span>
                                        <p className="text-foreground mt-1 font-mono text-xs font-medium">
                                            Katalog Produk Digital{' '}
                                            {previewTitlebarSeparator}{' '}
                                            {previewTitlebarBrand}
                                        </p>
                                    </div>
                                </div>
                            </section>

                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Metode Pembayaran di Keranjang
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Atur label metode pembayaran yang
                                            ditampilkan pada ringkasan pesanan
                                            di halaman keranjang.
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            'inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap',
                                            settings.doku_is_production
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                                                : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
                                        )}
                                    >
                                        {settings.doku_is_production
                                            ? 'DOKU Aktif'
                                            : 'DOKU Mode Uji Coba'}
                                    </span>
                                </div>

                                <div className="space-y-4">
                                    <div
                                        className={cn(
                                            'rounded-xl border px-3.5 py-3 text-xs leading-relaxed',
                                            settings.doku_is_production
                                                ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                                                : 'border-amber-200/80 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200',
                                        )}
                                    >
                                        {settings.doku_is_production
                                            ? 'Mode pembayaran DOKU saat ini aktif untuk transaksi pelanggan. Mode ini hanya bisa diubah oleh tim teknis demi keamanan.'
                                            : 'Mode pembayaran DOKU saat ini masih Mode Uji Coba (tidak memotong saldo pelanggan). Pengalihan ke mode aktif dilakukan oleh tim teknis saat peluncuran.'}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="checkout_payment_badges">
                                            Label Metode Pembayaran
                                        </Label>
                                        <Input
                                            id="checkout_payment_badges"
                                            value={data.checkout_payment_badges}
                                            onChange={(e) =>
                                                setData(
                                                    'checkout_payment_badges',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="QRIS, BRI VA, BNI VA, e-Wallet"
                                        />
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            Pisahkan setiap label dengan koma.
                                            Label ini hanya untuk tampilan di
                                            halaman keranjang; pilihan metode
                                            saat bayar tetap mengikuti
                                            pengaturan di akun DOKU Anda.
                                            Kosongkan untuk menampilkan bawaan{' '}
                                            <strong>QRIS</strong>.
                                        </p>
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            {[
                                                'QRIS',
                                                'BRI VA',
                                                'BNI VA',
                                                'Permata VA',
                                                'Mandiri VA',
                                                'e-Wallet',
                                                'Alfamart / Indomaret',
                                            ].map((preset) => {
                                                const currentList = String(
                                                    data.checkout_payment_badges ||
                                                        '',
                                                )
                                                    .split(',')
                                                    .map((item) => item.trim())
                                                    .filter(Boolean);
                                                const isSelected =
                                                    currentList.some(
                                                        (item) =>
                                                            item.toLowerCase() ===
                                                            preset.toLowerCase(),
                                                    );
                                                return (
                                                    <button
                                                        key={preset}
                                                        type="button"
                                                        onClick={() => {
                                                            const next =
                                                                isSelected
                                                                    ? currentList.filter(
                                                                          (
                                                                              item,
                                                                          ) =>
                                                                              item.toLowerCase() !==
                                                                              preset.toLowerCase(),
                                                                      )
                                                                    : [
                                                                          ...currentList,
                                                                          preset,
                                                                      ];
                                                            setData(
                                                                'checkout_payment_badges',
                                                                next.join(', '),
                                                            );
                                                        }}
                                                        className={cn(
                                                            'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                                                            isSelected
                                                                ? 'border-primary bg-primary/10 text-primary'
                                                                : 'border-border bg-muted/30 text-muted-foreground hover:bg-accent hover:text-foreground',
                                                        )}
                                                    >
                                                        {isSelected
                                                            ? '✓ '
                                                            : '+ '}
                                                        {preset}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <InputError
                                            message={
                                                errors.checkout_payment_badges
                                            }
                                        />
                                    </div>

                                    <div className="border-border bg-muted/25 rounded-xl border px-4 py-3 text-center">
                                        <span className="text-muted-foreground mb-2 block text-[11px] font-semibold tracking-wider uppercase">
                                            Preview di Halaman Keranjang
                                        </span>
                                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium">
                                            {(() => {
                                                const parsed = String(
                                                    data.checkout_payment_badges ||
                                                        '',
                                                )
                                                    .split(',')
                                                    .map((item) => item.trim())
                                                    .filter(Boolean);
                                                const display =
                                                    parsed.length > 0
                                                        ? parsed
                                                        : ['QRIS'];
                                                return display.map((badge) => (
                                                    <span
                                                        key={badge}
                                                        className="border-border bg-background text-foreground rounded-md border px-2.5 py-0.5"
                                                    >
                                                        {badge}
                                                    </span>
                                                ));
                                            })()}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </>
                    )}

                    {activeTab === 'promo' && (
                        <>
                            {/* Card 1: Banner Promo & Pengingat Kupon */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Banner Promo &amp; Pengingat Kupon
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Konfigurasi banner pengumuman, hitung
                                        mundur, dan kode kupon promo di halaman
                                        publik. Potongan harga aktual saat
                                        checkout mengikuti kupon aktif pada menu
                                        Kupon Diskon.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <label
                                        htmlFor="flash_sale_active"
                                        className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors"
                                    >
                                        <input
                                            id="flash_sale_active"
                                            type="checkbox"
                                            checked={Boolean(
                                                data.flash_sale_active,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'flash_sale_active',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-sm font-semibold">
                                                Aktifkan Banner &amp; Timer
                                                Flash Sale
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Jika dicentang, banner promo di
                                                bagian paling atas dan penanda
                                                waktu promo di halaman produk
                                                akan ditampilkan.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="flash_sale_title">
                                                Judul / Teks Promo
                                            </Label>
                                            <Input
                                                id="flash_sale_title"
                                                value={data.flash_sale_title}
                                                onChange={(e) =>
                                                    setData(
                                                        'flash_sale_title',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Promo Diskon Akhir Pekan"
                                            />
                                            <InputError
                                                message={
                                                    errors.flash_sale_title
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="flash_sale_badge_text">
                                                Teks Label Promo di Banner
                                            </Label>
                                            <Input
                                                id="flash_sale_badge_text"
                                                type="text"
                                                maxLength={60}
                                                value={
                                                    data.flash_sale_badge_text
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'flash_sale_badge_text',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    settings.flash_sale_auto_badge_label ||
                                                    'Otomatis mengikuti kupon aktif'
                                                }
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Kosongkan agar label otomatis
                                                menyesuaikan jenis kupon promo
                                                yang dipilih (misalnya{' '}
                                                <strong>Serba Rp27/item</strong>
                                                ,{' '}
                                                <strong>
                                                    Potongan Rp50.000
                                                </strong>
                                                , atau{' '}
                                                <strong>
                                                    Diskon Kilat 30%
                                                </strong>
                                                ).
                                            </p>
                                            <InputError
                                                message={
                                                    errors.flash_sale_badge_text
                                                }
                                            />
                                        </div>

                                        <div className="sm:col-span-2">
                                            <div className="border-border bg-muted/25 rounded-2xl border p-3.5">
                                                <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-wider uppercase">
                                                    Preview Banner Promo
                                                </p>
                                                <div className="overflow-x-auto rounded-xl bg-gradient-to-r from-[#ED2144] to-[#F85A89] px-4 py-2 text-xs text-white shadow-xs">
                                                    <div className="flex flex-wrap items-center justify-center gap-2.5 text-center">
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-950 uppercase shadow-xs">
                                                            <Zap className="h-3 w-3 fill-zinc-950 text-zinc-950" />
                                                            {data.flash_sale_badge_text.trim() ||
                                                                (data.flash_sale_coupon_code
                                                                    .trim()
                                                                    .toUpperCase() ===
                                                                (
                                                                    settings.flash_sale_coupon_code ||
                                                                    ''
                                                                )
                                                                    .trim()
                                                                    .toUpperCase()
                                                                    ? settings.flash_sale_auto_badge_label ||
                                                                      'Promo Terbatas'
                                                                    : 'Otomatis sesuai kupon')}
                                                        </span>
                                                        <span className="text-xs font-medium text-white">
                                                            {data.flash_sale_title.trim() ||
                                                                'Promo Terbatas Miguna!'}
                                                        </span>
                                                        {data.flash_sale_coupon_code.trim() && (
                                                            <span className="rounded-md bg-white/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                                                                Kode:{' '}
                                                                {data.flash_sale_coupon_code
                                                                    .trim()
                                                                    .toUpperCase()}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="flash_sale_coupon_code">
                                                Kode Kupon Promo di Banner
                                            </Label>
                                            <Input
                                                id="flash_sale_coupon_code"
                                                value={
                                                    data.flash_sale_coupon_code
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'flash_sale_coupon_code',
                                                        e.target.value.toUpperCase(),
                                                    )
                                                }
                                                placeholder="Contoh: FLASH30"
                                                className="font-mono uppercase"
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Jika diisi, pembeli dapat
                                                menyalin kode ini langsung dari
                                                banner promo untuk dipakai di
                                                keranjang.
                                            </p>
                                            {settings.flash_sale_coupon_status && (
                                                <div
                                                    className={`rounded-xl border px-3 py-2 text-xs ${
                                                        settings
                                                            .flash_sale_coupon_status
                                                            .is_valid
                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300'
                                                            : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-300'
                                                    }`}
                                                >
                                                    {
                                                        settings
                                                            .flash_sale_coupon_status
                                                            .message
                                                    }
                                                </div>
                                            )}
                                            <InputError
                                                message={
                                                    errors.flash_sale_coupon_code
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="flash_sale_ends_at">
                                                Waktu Berakhir Flash Sale
                                            </Label>
                                            <DateTimeInput
                                                id="flash_sale_ends_at"
                                                value={data.flash_sale_ends_at}
                                                onChange={(val) =>
                                                    setData(
                                                        'flash_sale_ends_at',
                                                        val,
                                                    )
                                                }
                                                className="border-input bg-background text-foreground placeholder:text-muted-foreground hover:bg-background focus:border-ring focus:bg-background focus:ring-ring/30 h-10 rounded-xl px-3.5 py-2 text-sm shadow-2xs focus:ring-[3px]"
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Jika dibiarkan kosong atau sudah
                                                melewati waktu saat ini, banner
                                                flash sale tidak akan aktif di
                                                situs.
                                            </p>
                                            <InputError
                                                message={
                                                    errors.flash_sale_ends_at
                                                }
                                            />
                                        </div>
                                    </div>

                                    <label
                                        htmlFor="flash_sale_auto_apply"
                                        className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors"
                                    >
                                        <input
                                            id="flash_sale_auto_apply"
                                            type="checkbox"
                                            checked={Boolean(
                                                data.flash_sale_auto_apply,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'flash_sale_auto_apply',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-sm font-semibold">
                                                Terapkan kupon otomatis di
                                                keranjang
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Selama Flash Sale aktif dan kode
                                                kupon diisi, keranjang akan
                                                otomatis menerapkan kupon
                                                tersebut tanpa pembeli perlu
                                                menyalin kode secara manual.
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </section>

                            {/* Card 2: Pengaturan Ulasan & Pengingat Pasca-Pembelian */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Pengaturan Ulasan &amp; Pengingat
                                        Pasca-Pembelian
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Atur moderasi ulasan pembeli serta jeda
                                        pengiriman email pengingat ulasan
                                        otomatis.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <label
                                        htmlFor="reviews_require_moderation"
                                        className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors"
                                    >
                                        <input
                                            id="reviews_require_moderation"
                                            type="checkbox"
                                            checked={Boolean(
                                                data.reviews_require_moderation,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'reviews_require_moderation',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-sm font-semibold">
                                                Wajibkan moderasi admin sebelum
                                                ulasan tayang
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Jika aktif, ulasan baru dari
                                                pembeli disimpan sebagai
                                                tertunda hingga disetujui di
                                                menu Ulasan.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="review_reminder_days">
                                                Jeda Pengingat Ulasan (Hari
                                                setelah Lunas)
                                            </Label>
                                            <Input
                                                id="review_reminder_days"
                                                type="number"
                                                min="1"
                                                max="30"
                                                value={
                                                    data.review_reminder_days
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'review_reminder_days',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.review_reminder_days
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 3: Program Referral */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Program Referral
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Atur potongan harga untuk teman yang
                                        diajak dan kupon reward personal untuk
                                        pengajak setelah transaksi teman lunas.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <label
                                        htmlFor="referral_enabled"
                                        className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors"
                                    >
                                        <input
                                            id="referral_enabled"
                                            type="checkbox"
                                            checked={Boolean(
                                                data.referral_enabled,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'referral_enabled',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-sm font-semibold">
                                                Aktifkan Program Referral
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Member mendapatkan kode dan link
                                                referral unik di Dashboard
                                                Member.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="referral_friend_discount_percentage">
                                                Diskon Teman / Pembeli Baru (%)
                                            </Label>
                                            <Input
                                                id="referral_friend_discount_percentage"
                                                type="number"
                                                min="1"
                                                max="90"
                                                value={
                                                    data.referral_friend_discount_percentage
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'referral_friend_discount_percentage',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.referral_friend_discount_percentage
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="referral_referrer_discount_percentage">
                                                Kupon Reward Pengajak (%)
                                            </Label>
                                            <Input
                                                id="referral_referrer_discount_percentage"
                                                type="number"
                                                min="1"
                                                max="90"
                                                value={
                                                    data.referral_referrer_discount_percentage
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'referral_referrer_discount_percentage',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.referral_referrer_discount_percentage
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="referral_min_purchase">
                                                Minimal Belanja (Rp)
                                            </Label>
                                            <Input
                                                id="referral_min_purchase"
                                                type="number"
                                                min="0"
                                                value={
                                                    data.referral_min_purchase
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'referral_min_purchase',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.referral_min_purchase
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="referral_reward_expiry_days">
                                                Masa Berlaku Kupon Reward (Hari)
                                            </Label>
                                            <Input
                                                id="referral_reward_expiry_days"
                                                type="number"
                                                min="1"
                                                max="365"
                                                value={
                                                    data.referral_reward_expiry_days
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'referral_reward_expiry_days',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.referral_reward_expiry_days
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="referral_cookie_days">
                                                Masa Berlaku Link Referral
                                                (Hari)
                                            </Label>
                                            <Input
                                                id="referral_cookie_days"
                                                type="number"
                                                min="1"
                                                max="90"
                                                value={
                                                    data.referral_cookie_days
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'referral_cookie_days',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.referral_cookie_days
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 4: Pengingat Keranjang Belum Dibayar */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Pengingat Keranjang Belum Dibayar
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kirim pengingat otomatis via Email (dan
                                        WhatsApp bila aktif) kepada member yang
                                        belum menyelesaikan keranjangnya.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <label
                                        htmlFor="abandoned_cart_reminder_enabled"
                                        className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors"
                                    >
                                        <input
                                            id="abandoned_cart_reminder_enabled"
                                            type="checkbox"
                                            checked={Boolean(
                                                data.abandoned_cart_reminder_enabled,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'abandoned_cart_reminder_enabled',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-sm font-semibold">
                                                Aktifkan Pengingat Keranjang
                                                Belum Dibayar
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Jika dicentang, pengingat
                                                otomatis akan dikirim kepada
                                                member sesuai jeda waktu di
                                                bawah.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="abandoned_cart_delay_hours">
                                                Jeda Pengiriman Pengingat (Jam)
                                            </Label>
                                            <Input
                                                id="abandoned_cart_delay_hours"
                                                type="number"
                                                min="1"
                                                max="72"
                                                value={
                                                    data.abandoned_cart_delay_hours
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'abandoned_cart_delay_hours',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.abandoned_cart_delay_hours
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </>
                    )}

                    {activeTab === 'whatsapp' && (
                        <>
                            {/* Card 1: Koneksi WhatsApp */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Koneksi WhatsApp
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kirim notifikasi konfirmasi lunas, link
                                        unduhan otomatis, dan invoice resmi
                                        langsung ke WhatsApp pembeli.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <label className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(
                                                data.whatsapp_notification_active,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'whatsapp_notification_active',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground flex flex-wrap items-center gap-2 text-sm font-semibold">
                                                <span>
                                                    Aktifkan Pengiriman
                                                    Notifikasi WhatsApp Otomatis
                                                </span>
                                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                                                    Didukung Fonnte
                                                </span>
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Jika dicentang, setiap kali
                                                konfirmasi pembayaran DOKU
                                                diterima, sistem otomatis
                                                mengirim pesan konfirmasi ke
                                                nomor WhatsApp pembeli.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="whatsapp_provider">
                                                Layanan Pengirim WhatsApp
                                            </Label>
                                            <AppSelect
                                                id="whatsapp_provider"
                                                value={data.whatsapp_provider}
                                                onChange={(val) =>
                                                    setData(
                                                        'whatsapp_provider',
                                                        val,
                                                    )
                                                }
                                                options={[
                                                    {
                                                        value: 'fonnte',
                                                        label: 'Fonnte (Disarankan — fonnte.com)',
                                                    },
                                                    {
                                                        value: 'wablas',
                                                        label: 'Wablas (wablas.com)',
                                                    },
                                                    {
                                                        value: 'custom',
                                                        label: 'Mode Uji Coba (Tanpa Kirim Pesan)',
                                                    },
                                                ]}
                                            />
                                            <p className="text-muted-foreground text-xs">
                                                Pilih layanan pengirim WhatsApp
                                                yang Anda gunakan.
                                            </p>
                                            <InputError
                                                message={
                                                    errors.whatsapp_provider
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="whatsapp_api_token">
                                                Token Akses WhatsApp
                                            </Label>
                                            <Input
                                                id="whatsapp_api_token"
                                                type="password"
                                                value={data.whatsapp_api_token}
                                                onChange={(e) => {
                                                    const value =
                                                        e.target.value;
                                                    setData((prev) => ({
                                                        ...prev,
                                                        whatsapp_api_token:
                                                            value,
                                                        clear_whatsapp_api_token:
                                                            value
                                                                ? false
                                                                : prev.clear_whatsapp_api_token,
                                                    }));
                                                }}
                                                placeholder={
                                                    settings.has_whatsapp_api_token
                                                        ? 'Token sudah tersimpan (isi untuk mengganti)'
                                                        : 'Masukkan token dari Dashboard Fonnte'
                                                }
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Kosongkan jika tidak ingin
                                                mengubah token yang sudah
                                                tersimpan. Dapatkan token pada
                                                menu{' '}
                                                <strong>API / Device</strong> di
                                                Dashboard{' '}
                                                <a
                                                    href="https://dashboard.fonnte.com"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-primary font-medium hover:underline"
                                                >
                                                    Fonnte
                                                </a>
                                                .
                                                {settings.has_env_whatsapp_api_token &&
                                                    !settings.has_whatsapp_api_token && (
                                                        <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                            Saat ini WhatsApp
                                                            menggunakan kode
                                                            akses bawaan server.
                                                        </span>
                                                    )}
                                            </p>
                                            {settings.has_whatsapp_api_token && (
                                                <label className="text-muted-foreground mt-1 flex cursor-pointer items-center gap-2 text-xs">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(
                                                            data.clear_whatsapp_api_token,
                                                        )}
                                                        onChange={(e) =>
                                                            setData(
                                                                'clear_whatsapp_api_token',
                                                                e.target
                                                                    .checked,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary h-3.5 w-3.5 rounded"
                                                    />
                                                    <span>
                                                        Hapus token WhatsApp
                                                        yang tersimpan
                                                    </span>
                                                </label>
                                            )}
                                            <InputError
                                                message={
                                                    errors.whatsapp_api_token
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 2: Template Pesan & Variabel */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Template Pesan &amp; Variabel
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Susun format pesan konfirmasi yang
                                            dikirim ke WhatsApp pembeli setelah
                                            pesanan lunas.
                                        </p>
                                    </div>
                                    <span className="text-muted-foreground text-xs">
                                        Mendukung format WhatsApp (*tebal*,
                                        _miring_)
                                    </span>
                                </div>

                                <div className="space-y-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="whatsapp_message_template">
                                            Isi Template Pesan WhatsApp
                                        </Label>
                                        <Textarea
                                            id="whatsapp_message_template"
                                            rows={8}
                                            value={
                                                data.whatsapp_message_template
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'whatsapp_message_template',
                                                    e.target.value,
                                                )
                                            }
                                            className="font-mono text-xs leading-relaxed"
                                            placeholder="Masukkan format pesan konfirmasi pesanan..."
                                        />
                                        <InputError
                                            message={
                                                errors.whatsapp_message_template
                                            }
                                        />
                                    </div>

                                    <div className="border-border bg-muted/25 space-y-2.5 rounded-xl border p-4">
                                        <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                            Data Otomatis (Klik untuk
                                            Menambahkan ke Pesan)
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {WHATSAPP_TEMPLATE_VARIABLES.map(
                                                (v) => (
                                                    <button
                                                        key={v.token}
                                                        type="button"
                                                        onClick={() =>
                                                            setData(
                                                                'whatsapp_message_template',
                                                                data.whatsapp_message_template +
                                                                    ' ' +
                                                                    v.token,
                                                            )
                                                        }
                                                        className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium shadow-2xs transition-colors"
                                                        title={`Klik untuk menambahkan ${v.token}`}
                                                    >
                                                        <span>{v.token}</span>
                                                        <span className="text-muted-foreground font-sans text-[10px]">
                                                            ({v.label})
                                                        </span>
                                                    </button>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 3: Uji Coba Pengiriman Pesan */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Uji Coba Pengiriman Pesan
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kirim pesan uji coba untuk memastikan
                                        koneksi layanan dan token akses WhatsApp
                                        berfungsi dengan baik.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="test_whatsapp_phone">
                                            Nomor WhatsApp Tujuan Uji Coba
                                        </Label>
                                        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                                            <Input
                                                id="test_whatsapp_phone"
                                                type="text"
                                                value={testPhone}
                                                onChange={(e) =>
                                                    setTestPhone(e.target.value)
                                                }
                                                placeholder="Contoh: 081234567890"
                                                className="sm:max-w-xs"
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleSendTest}
                                                disabled={
                                                    isSendingTest || !testPhone
                                                }
                                                className="shrink-0"
                                            >
                                                <Send className="size-3.5" />
                                                {isSendingTest
                                                    ? 'Mengirim...'
                                                    : 'Kirim Pesan Uji Coba'}
                                            </Button>
                                        </div>
                                    </div>

                                    {testResult && (
                                        <div
                                            className={cn(
                                                'flex items-center gap-2 rounded-xl border p-3 text-xs font-medium',
                                                testResult.success
                                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                                                    : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300',
                                            )}
                                        >
                                            {testResult.success ? (
                                                <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                            ) : (
                                                <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                                            )}
                                            <span>{testResult.message}</span>
                                        </div>
                                    )}
                                </div>
                            </section>
                        </>
                    )}

                    {activeTab === 'seo_analytics' && (
                        <>
                            {/* Card 1: Google Search Console & Sitemap */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Google Search Console &amp; Sitemap
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Tempelkan kode verifikasi tag HTML
                                            dari Google Search Console agar
                                            situs dapat diverifikasi dan
                                            dipantau status pengindeksannya.
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                            isGscVerified
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                                                : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {data.google_site_verification
                                            ? 'Aktif'
                                            : settings.has_env_google_site_verification
                                              ? 'Aktif dari Server'
                                              : 'Belum Diverifikasi'}
                                    </span>
                                </div>

                                <div className="space-y-5">
                                    <div className="grid gap-2">
                                        <Label htmlFor="google_site_verification">
                                            Kode Verifikasi Google Search
                                            Console
                                        </Label>
                                        <Input
                                            id="google_site_verification"
                                            type="text"
                                            value={
                                                data.google_site_verification
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'google_site_verification',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder='Contoh: xYz123... atau <meta name="google-site-verification" content="..." />'
                                        />
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            Anda dapat menempelkan kode
                                            verifikasi atau seluruh tag meta
                                            dari Google Search Console. Jika
                                            diisi, nilai ini akan menggantikan
                                            pengaturan bawaan server.
                                            {settings.has_env_google_site_verification &&
                                                !data.google_site_verification && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Saat ini aplikasi
                                                        menggunakan kode
                                                        verifikasi bawaan
                                                        server.
                                                    </span>
                                                )}
                                        </p>
                                        <InputError
                                            message={
                                                errors.google_site_verification
                                            }
                                        />
                                    </div>

                                    <div className="border-border/70 space-y-3 border-t pt-4">
                                        <span className="text-foreground block text-xs font-semibold">
                                            Link Pendukung Pengindeksan
                                        </span>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div className="border-border bg-muted/25 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs">
                                                <div className="min-w-0">
                                                    <span className="text-foreground block font-medium">
                                                        Sitemap XML
                                                    </span>
                                                    <span className="text-muted-foreground block truncate font-mono text-[11px]">
                                                        {settings.sitemap_url}
                                                    </span>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            copySeoLink(
                                                                'sitemap',
                                                                settings.sitemap_url,
                                                            )
                                                        }
                                                        className="text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer rounded-md p-1.5 transition-colors"
                                                        title="Salin URL Sitemap"
                                                    >
                                                        {copiedSeoUrl ===
                                                        'sitemap' ? (
                                                            <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        ) : (
                                                            <Copy className="size-3.5" />
                                                        )}
                                                    </button>
                                                    <a
                                                        href={
                                                            settings.sitemap_url
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-muted-foreground hover:bg-accent hover:text-foreground rounded-md p-1.5 transition-colors"
                                                        title="Buka Sitemap XML"
                                                    >
                                                        <ExternalLink className="size-3.5" />
                                                    </a>
                                                </div>
                                            </div>

                                            <div className="border-border bg-muted/25 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs">
                                                <div className="min-w-0">
                                                    <span className="text-foreground block font-medium">
                                                        Robots.txt
                                                    </span>
                                                    <span className="text-muted-foreground block truncate font-mono text-[11px]">
                                                        {settings.robots_url}
                                                    </span>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            copySeoLink(
                                                                'robots',
                                                                settings.robots_url,
                                                            )
                                                        }
                                                        className="text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer rounded-md p-1.5 transition-colors"
                                                        title="Salin URL Robots.txt"
                                                    >
                                                        {copiedSeoUrl ===
                                                        'robots' ? (
                                                            <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        ) : (
                                                            <Copy className="size-3.5" />
                                                        )}
                                                    </button>
                                                    <a
                                                        href={
                                                            settings.robots_url
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-muted-foreground hover:bg-accent hover:text-foreground rounded-md p-1.5 transition-colors"
                                                        title="Buka Robots.txt"
                                                    >
                                                        <ExternalLink className="size-3.5" />
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 2: Google Tag Manager (GTM) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Google Tag Manager (GTM)
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Mengaktifkan pelacakan Google Tag
                                        Manager beserta persetujuan cookie
                                        pengunjung untuk kunjungan halaman dan
                                        alur transaksi.
                                    </p>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="gtm_id">
                                        ID Google Tag Manager
                                    </Label>
                                    <Input
                                        id="gtm_id"
                                        type="text"
                                        value={data.gtm_id}
                                        onChange={(e) =>
                                            setData(
                                                'gtm_id',
                                                e.target.value.toUpperCase(),
                                            )
                                        }
                                        placeholder="Contoh: GTM-XXXXXXX"
                                        className="font-mono uppercase"
                                    />
                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                        Masukkan ID Google Tag Manager dari akun
                                        Google Tag Manager Anda. Jika diisi,
                                        nilai ini akan menggantikan pengaturan
                                        bawaan server.
                                        {settings.has_env_gtm_id &&
                                            !data.gtm_id && (
                                                <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                    Saat ini aplikasi
                                                    menggunakan ID Google Tag
                                                    Manager bawaan server.
                                                </span>
                                            )}
                                    </p>
                                    <InputError message={errors.gtm_id} />
                                </div>
                            </section>

                            {/* Card 3: Pelacakan Iklan Meta */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Pelacakan Iklan Meta
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kelola Meta Pixel di browser pengunjung
                                        dan pengiriman laporan iklan Meta dari
                                        server. Pelacakan hanya aktif bila
                                        pengunjung menyetujui cookie.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <div className="grid gap-2">
                                        <Label htmlFor="meta_pixel_id">
                                            Meta Pixel ID
                                        </Label>
                                        <Input
                                            id="meta_pixel_id"
                                            type="text"
                                            inputMode="numeric"
                                            value={data.meta_pixel_id}
                                            onChange={(e) =>
                                                setData(
                                                    'meta_pixel_id',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Contoh: 123456789012345"
                                        />
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            Masukkan ID angka Meta Pixel dari
                                            Meta Events Manager. Jika diisi,
                                            nilai ini akan menggantikan
                                            pengaturan bawaan server.
                                            {settings.has_env_meta_pixel_id &&
                                                !data.meta_pixel_id && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Saat ini aplikasi
                                                        menggunakan Meta Pixel
                                                        ID bawaan server.
                                                    </span>
                                                )}
                                        </p>
                                        <InputError
                                            message={errors.meta_pixel_id}
                                        />
                                    </div>

                                    <label className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(
                                                data.meta_capi_enabled,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'meta_capi_enabled',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span>
                                            <span className="text-foreground block text-sm font-semibold">
                                                Aktifkan Pengiriman Laporan
                                                Iklan Meta dari Server
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Mengirim laporan transaksi
                                                (pembelian berbayar dan klaim
                                                gratis) langsung dari server
                                                setelah pembayaran lunas, khusus
                                                bagi pengunjung yang menyetujui
                                                cookie.
                                                {settings.has_env_meta_capi_fallback && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Status saat ini aktif
                                                        otomatis mengikuti
                                                        pengaturan bawaan
                                                        server.
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="meta_capi_access_token">
                                                Kode Akses Pelacakan Meta
                                            </Label>
                                            <Input
                                                id="meta_capi_access_token"
                                                type="password"
                                                value={
                                                    data.meta_capi_access_token
                                                }
                                                onChange={(e) => {
                                                    const value =
                                                        e.target.value;
                                                    setData((prev) => ({
                                                        ...prev,
                                                        meta_capi_access_token:
                                                            value,
                                                        clear_meta_capi_access_token:
                                                            value
                                                                ? false
                                                                : prev.clear_meta_capi_access_token,
                                                    }));
                                                }}
                                                placeholder={
                                                    settings.has_meta_capi_token
                                                        ? 'Token sudah tersimpan (isi untuk mengganti)'
                                                        : 'Masukkan Kode Akses Meta'
                                                }
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Kosongkan jika tidak ingin
                                                mengubah kode akses yang sudah
                                                tersimpan. Jika diisi, nilai ini
                                                akan menggantikan pengaturan
                                                bawaan server.
                                                {settings.has_env_meta_capi_token &&
                                                    !settings.has_meta_capi_token && (
                                                        <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                            Saat ini pelacakan
                                                            Meta menggunakan
                                                            kode akses bawaan
                                                            server.
                                                        </span>
                                                    )}
                                            </p>
                                            {settings.has_meta_capi_token && (
                                                <label className="text-muted-foreground mt-1 flex cursor-pointer items-center gap-2 text-xs">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(
                                                            data.clear_meta_capi_access_token,
                                                        )}
                                                        onChange={(e) =>
                                                            setData(
                                                                'clear_meta_capi_access_token',
                                                                e.target
                                                                    .checked,
                                                            )
                                                        }
                                                        className="border-border text-primary focus:ring-primary h-3.5 w-3.5 rounded"
                                                    />
                                                    <span>
                                                        Hapus kode akses Meta
                                                        yang tersimpan
                                                    </span>
                                                </label>
                                            )}
                                            <InputError
                                                message={
                                                    errors.meta_capi_access_token
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="meta_test_event_code">
                                                Kode Uji Coba Meta
                                            </Label>
                                            <Input
                                                id="meta_test_event_code"
                                                type="text"
                                                value={
                                                    data.meta_test_event_code
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'meta_test_event_code',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: TEST12345"
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Gunakan saat menguji pengiriman
                                                data di tab Test Events pada
                                                Meta Events Manager. Kosongkan
                                                jika toko sudah aktif untuk
                                                umum.
                                                {settings.has_env_meta_test_event_code &&
                                                    !data.meta_test_event_code && (
                                                        <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                            Saat ini menggunakan
                                                            Kode Uji Coba bawaan
                                                            server.
                                                        </span>
                                                    )}
                                            </p>
                                            <InputError
                                                message={
                                                    errors.meta_test_event_code
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="border-border/70 border-t pt-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <span className="text-muted-foreground text-xs">
                                                Kirim data kunjungan uji coba ke
                                                Meta Events Manager (wajib
                                                mengisi Kode Uji Coba Meta).
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleSendCapiTest}
                                                disabled={isSendingCapiTest}
                                            >
                                                <Send className="size-3.5" />
                                                {isSendingCapiTest
                                                    ? 'Mengirim...'
                                                    : 'Uji Kirim Laporan ke Meta'}
                                            </Button>
                                        </div>
                                        {capiTestResult && (
                                            <div
                                                className={cn(
                                                    'mt-3 flex items-center gap-2 rounded-xl border p-3 text-xs font-medium',
                                                    capiTestResult.success
                                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                                                        : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300',
                                                )}
                                            >
                                                {capiTestResult.success ? (
                                                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                                ) : (
                                                    <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                                                )}
                                                <span>
                                                    {capiTestResult.message}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* Card 3B: Laporan Transaksi Google Analytics */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Laporan Transaksi Google Analytics
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Kirim laporan pesanan lunas ke
                                            Google Analytics bagi pengunjung
                                            yang menyetujui cookie.
                                        </p>
                                    </div>
                                    <StatusBadge
                                        active={isGa4MpActive}
                                        activeLabel="Aktif"
                                        inactiveLabel="Nonaktif"
                                    />
                                </div>

                                <div className="space-y-5">
                                    <label className="border-border bg-muted/25 hover:bg-muted/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(
                                                data.ga4_mp_enabled,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'ga4_mp_enabled',
                                                    e.target.checked,
                                                )
                                            }
                                            className="border-border text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                                        />
                                        <span>
                                            <span className="text-foreground block text-sm font-semibold">
                                                Aktifkan Pengiriman Laporan
                                                Transaksi ke Google Analytics
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Pesanan lunas dikirim langsung
                                                setelah pembayaran diterima.
                                                {settings.has_env_ga4_mp_fallback && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Aktif mengikuti
                                                        pengaturan bawaan
                                                        server.
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="ga4_measurement_id">
                                                ID Pengukuran
                                            </Label>
                                            <Input
                                                id="ga4_measurement_id"
                                                type="text"
                                                value={data.ga4_measurement_id}
                                                onChange={(e) =>
                                                    setData(
                                                        'ga4_measurement_id',
                                                        e.target.value.toUpperCase(),
                                                    )
                                                }
                                                placeholder="G-XXXXXXXXXX"
                                                className="font-mono uppercase"
                                            />
                                            <InputError
                                                message={
                                                    errors.ga4_measurement_id
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="ga4_api_secret">
                                                Kode Akses Google Analytics
                                            </Label>
                                            <Input
                                                id="ga4_api_secret"
                                                type="password"
                                                value={data.ga4_api_secret}
                                                onChange={(e) => {
                                                    const value =
                                                        e.target.value;
                                                    setData((prev) => ({
                                                        ...prev,
                                                        ga4_api_secret: value,
                                                        clear_ga4_api_secret:
                                                            value
                                                                ? false
                                                                : prev.clear_ga4_api_secret,
                                                    }));
                                                }}
                                                placeholder={
                                                    settings.has_ga4_api_secret
                                                        ? 'Kode sudah tersimpan'
                                                        : 'Masukkan kode akses'
                                                }
                                            />
                                            {settings.has_ga4_api_secret && (
                                                <label className="text-muted-foreground mt-1 flex cursor-pointer items-center gap-2 text-xs">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(
                                                            data.clear_ga4_api_secret,
                                                        )}
                                                        onChange={(e) =>
                                                            setData(
                                                                'clear_ga4_api_secret',
                                                                e.target
                                                                    .checked,
                                                            )
                                                        }
                                                        className="border-border text-primary h-3.5 w-3.5 rounded"
                                                    />
                                                    <span>
                                                        Hapus kode akses yang
                                                        tersimpan
                                                    </span>
                                                </label>
                                            )}
                                            <InputError
                                                message={errors.ga4_api_secret}
                                            />
                                        </div>
                                    </div>

                                    <div className="border-border/70 border-t pt-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <span className="text-muted-foreground text-xs">
                                                Periksa apakah ID Pengukuran dan
                                                Kode Akses sudah benar.
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleSendGa4Test}
                                                disabled={isSendingGa4Test}
                                            >
                                                <Send className="size-3.5" />
                                                {isSendingGa4Test
                                                    ? 'Menguji...'
                                                    : 'Uji Kirim Laporan'}
                                            </Button>
                                        </div>
                                        {ga4TestResult && (
                                            <div
                                                className={cn(
                                                    'mt-3 flex items-center gap-2 rounded-xl border p-3 text-xs font-medium',
                                                    ga4TestResult.success
                                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                                                        : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300',
                                                )}
                                            >
                                                {ga4TestResult.success ? (
                                                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                                ) : (
                                                    <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                                                )}
                                                <span>
                                                    {ga4TestResult.message}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* Card 3C: Laporan Pencarian & Pengunjung Google */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Laporan Pencarian &amp; Pengunjung
                                            Google
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Tampilkan kata kunci Google,
                                            perangkat, dan kota pengunjung di
                                            halaman Laporan &amp; Analitik.
                                        </p>
                                    </div>
                                    <StatusBadge
                                        active={isGoogleInsightsConnected}
                                        activeLabel="Terhubung"
                                        inactiveLabel="Belum Terhubung"
                                    />
                                </div>

                                <div className="space-y-5">
                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="ga4_property_id">
                                                ID Properti Google Analytics
                                            </Label>
                                            <Input
                                                id="ga4_property_id"
                                                type="text"
                                                inputMode="numeric"
                                                value={data.ga4_property_id}
                                                onChange={(e) =>
                                                    setData(
                                                        'ga4_property_id',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: 472918234"
                                            />
                                            <InputError
                                                message={errors.ga4_property_id}
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="gsc_site_url">
                                                Alamat Situs Search Console
                                            </Label>
                                            <Input
                                                id="gsc_site_url"
                                                type="text"
                                                value={data.gsc_site_url}
                                                onChange={(e) =>
                                                    setData(
                                                        'gsc_site_url',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="sc-domain:miguna.id"
                                            />
                                            <InputError
                                                message={errors.gsc_site_url}
                                            />
                                        </div>
                                    </div>

                                    {settings.google_insights?.last_error && (
                                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                            <span>
                                                {
                                                    settings.google_insights
                                                        .last_error
                                                }
                                            </span>
                                        </div>
                                    )}

                                    <div className="border-border/70 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                        <span className="text-muted-foreground text-xs">
                                            {settings.google_insights
                                                ?.last_synced_at
                                                ? `Terakhir diperbarui: ${new Date(settings.google_insights.last_synced_at).toLocaleString('id-ID')}`
                                                : 'Data diperbarui otomatis setiap 6 jam setelah terhubung.'}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {isGoogleInsightsConnected ? (
                                                <>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={
                                                            handleSyncGoogleInsights
                                                        }
                                                        disabled={
                                                            isSyncingGoogleInsights
                                                        }
                                                    >
                                                        <RefreshCw
                                                            className={cn(
                                                                'size-3.5',
                                                                isSyncingGoogleInsights &&
                                                                    'animate-spin',
                                                            )}
                                                        />
                                                        {isSyncingGoogleInsights
                                                            ? 'Menyinkronkan...'
                                                            : 'Sinkronkan Sekarang'}
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            setConfirmDisconnectOpen(
                                                                true,
                                                            )
                                                        }
                                                        disabled={
                                                            isDisconnectingGoogle
                                                        }
                                                        className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/30"
                                                    >
                                                        Putuskan Koneksi
                                                    </Button>
                                                </>
                                            ) : (
                                                <a
                                                    href="/admin/settings/google-insights/connect"
                                                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors"
                                                >
                                                    Hubungkan Akun Google
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Card 4: Pemberitahuan Persetujuan Cookie */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Pemberitahuan Persetujuan Cookie
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Atur teks dialog persetujuan cookie
                                            dan label link pengaturan cookie di
                                            bagian bawah situs. Kosongkan input
                                            untuk menggunakan naskah bawaan.
                                        </p>
                                    </div>
                                    {hasCustomCookieText && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={resetCookieBannerDefaults}
                                        >
                                            Gunakan Naskah Bawaan
                                        </Button>
                                    )}
                                </div>

                                <div className="space-y-5">
                                    <div className="grid gap-2">
                                        <Label htmlFor="cookie_banner_title">
                                            Judul Banner Cookie
                                        </Label>
                                        <Input
                                            id="cookie_banner_title"
                                            type="text"
                                            maxLength={120}
                                            value={data.cookie_banner_title}
                                            onChange={(e) =>
                                                setData(
                                                    'cookie_banner_title',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={cookieDefaults.title}
                                        />
                                        <InputError
                                            message={errors.cookie_banner_title}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="cookie_banner_description">
                                            Isi Pesan Peringatan Cookie
                                        </Label>
                                        <Textarea
                                            id="cookie_banner_description"
                                            rows={4}
                                            maxLength={1000}
                                            value={
                                                data.cookie_banner_description
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'cookie_banner_description',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={
                                                cookieDefaults.description
                                            }
                                        />
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            Ditampilkan sebagai teks biasa tanpa
                                            format HTML. Jika Anda mengubah
                                            istilah tombol di bawah, pastikan
                                            tetap selaras dengan naskah pada{' '}
                                            <Link
                                                href="/admin/legal-pages"
                                                className="text-foreground underline underline-offset-4"
                                            >
                                                Halaman Legal (Kebijakan
                                                Privasi)
                                            </Link>
                                            .
                                        </p>
                                        <InputError
                                            message={
                                                errors.cookie_banner_description
                                            }
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="cookie_banner_accept_label">
                                                Label Tombol Terima
                                            </Label>
                                            <Input
                                                id="cookie_banner_accept_label"
                                                type="text"
                                                maxLength={40}
                                                value={
                                                    data.cookie_banner_accept_label
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'cookie_banner_accept_label',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    cookieDefaults.accept_label
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.cookie_banner_accept_label
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="cookie_banner_decline_label">
                                                Label Tombol Tolak
                                            </Label>
                                            <Input
                                                id="cookie_banner_decline_label"
                                                type="text"
                                                maxLength={40}
                                                value={
                                                    data.cookie_banner_decline_label
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'cookie_banner_decline_label',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    cookieDefaults.decline_label
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.cookie_banner_decline_label
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="cookie_footer_button_label">
                                            Label Link di Bagian Bawah
                                        </Label>
                                        <Input
                                            id="cookie_footer_button_label"
                                            type="text"
                                            maxLength={60}
                                            value={
                                                data.cookie_footer_button_label
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'cookie_footer_button_label',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={
                                                cookieDefaults.footer_button_label
                                            }
                                        />
                                        <p className="text-muted-foreground text-xs">
                                            Tampil di kolom menu legal pada
                                            bagian bawah halaman publik untuk
                                            membuka ulang dialog persetujuan
                                            cookie.
                                        </p>
                                        <InputError
                                            message={
                                                errors.cookie_footer_button_label
                                            }
                                        />
                                    </div>

                                    <div className="border-border bg-muted/25 rounded-xl border p-4">
                                        <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                            Preview Banner Cookie
                                        </span>
                                        <div className="mt-2.5 max-w-[424px] rounded-2xl border border-zinc-200/90 bg-white p-4 text-zinc-900 shadow-lg ring-1 ring-black/[0.03] sm:p-5 dark:border-[#253023] dark:bg-[#141c13] dark:text-[#f4f7f3] dark:ring-white/[0.06]">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <span
                                                        aria-hidden="true"
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-rose-200/80 bg-rose-50 text-[#ED2144] dark:border-[#F85A89]/25 dark:bg-[#ED2144]/15 dark:text-[#F85A89]"
                                                    >
                                                        <Cookie
                                                            className="h-4 w-4"
                                                            strokeWidth={1.85}
                                                        />
                                                    </span>
                                                    <p className="truncate text-sm font-bold tracking-tight text-[#313A2E] dark:text-[#f4f7f3]">
                                                        {previewCookieTitle}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:border-[#253023] dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                                                    Kebijakan Privasi
                                                </span>
                                            </div>
                                            <p className="mt-3 text-[13px] leading-[1.6] whitespace-pre-line text-zinc-600 dark:text-[#a1ae9e]">
                                                {previewCookieDescription}
                                            </p>
                                            <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-zinc-100 pt-3.5 min-[360px]:grid-cols-2 dark:border-[#253023]/80">
                                                <span className="inline-flex h-9 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3.5 text-center text-xs font-semibold text-zinc-700 dark:border-[#253023] dark:bg-[#1e281d] dark:text-[#f4f7f3]">
                                                    {previewCookieDeclineLabel}
                                                </span>
                                                <span className="inline-flex h-9 items-center justify-center rounded-xl bg-[#ED2144] px-3.5 text-center text-xs font-semibold text-white shadow-sm shadow-[#ED2144]/20">
                                                    {previewCookieAcceptLabel}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </>
                    )}

                    {/* TAB 5: Mode Maintenance & Pre-Launch */}
                    {activeTab === 'maintenance' && (
                        <>
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                            <ShieldAlert className="text-primary size-4" />
                                            Status Akses Toko
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Tutup sementara halaman toko untuk
                                            pengunjung umum dan tampilkan
                                            halaman Segera Hadir, sementara tim
                                            pengelola tetap bisa bekerja di
                                            panel admin dan meninjau toko.
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                                            data.maintenance_enabled
                                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'size-2 rounded-full',
                                                data.maintenance_enabled
                                                    ? 'bg-amber-500'
                                                    : 'bg-emerald-500',
                                            )}
                                        />
                                        {data.maintenance_enabled
                                            ? 'Mode Maintenance Aktif'
                                            : 'Toko Terbuka untuk Publik'}
                                    </span>
                                </div>

                                {Boolean(settings.maintenance_force_off) && (
                                    <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                        <div>
                                            <p className="font-semibold">
                                                Mode Maintenance Dinonaktifkan
                                                dari Server
                                            </p>
                                            <p className="mt-0.5 leading-relaxed">
                                                Pengaturan server saat ini
                                                memaksa toko tetap terbuka untuk
                                                umum. Hubungi pengelola teknis
                                                bila ingin mengaktifkan kembali
                                                pengaturan dari halaman ini.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-5">
                                    <label className="border-border/80 bg-muted/30 hover:bg-muted/50 flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-colors">
                                        <div className="space-y-1">
                                            <span className="text-foreground block text-sm font-semibold">
                                                Aktifkan Mode Maintenance /
                                                Segera Hadir
                                            </span>
                                            <span className="text-muted-foreground block text-xs leading-relaxed">
                                                Pengunjung umum dan pelanggan
                                                akan melihat halaman Segera
                                                Hadir, pendaftaran akun baru
                                                ditutup sementara, dan mesin
                                                pencari tidak mengindeks halaman
                                                sementara ini. Pembayaran yang
                                                sedang berlangsung dan lisensi
                                                pelanggan tetap berjalan normal.
                                            </span>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(
                                                data.maintenance_enabled,
                                            )}
                                            onChange={(e) =>
                                                setData(
                                                    'maintenance_enabled',
                                                    e.target.checked,
                                                )
                                            }
                                            className="accent-primary mt-1 size-5 shrink-0 cursor-pointer rounded"
                                        />
                                    </label>
                                    <InputError
                                        message={errors.maintenance_enabled}
                                    />

                                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        <p className="font-semibold">
                                            Catatan Penting Saat Membuka Toko
                                        </p>
                                        <p className="mt-1 leading-relaxed">
                                            Jangan lupa klik{' '}
                                            <strong>Simpan Pengaturan</strong>{' '}
                                            setelah mengubah status. Saat
                                            mematikan mode ini di hari
                                            peluncuran, bersihkan cache di panel
                                            hosting agar seluruh pengunjung
                                            langsung melihat tampilan toko yang
                                            baru.
                                        </p>
                                    </div>
                                </div>
                            </section>

                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Konten Halaman Publik
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Kosongkan judul atau pesan untuk
                                            menggunakan teks bawaan Miguna.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={resetMaintenanceCopyDefaults}
                                    >
                                        Reset ke Teks Bawaan
                                    </Button>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="maintenance_title">
                                            Judul Halaman
                                        </Label>
                                        <Input
                                            id="maintenance_title"
                                            value={data.maintenance_title}
                                            onChange={(e) =>
                                                setData(
                                                    'maintenance_title',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={
                                                maintenanceDefaults.title
                                            }
                                            maxLength={160}
                                            className="mt-1.5"
                                        />
                                        <InputError
                                            message={errors.maintenance_title}
                                            className="mt-1"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="maintenance_message">
                                            Pesan untuk Pengunjung
                                        </Label>
                                        <Textarea
                                            id="maintenance_message"
                                            rows={3}
                                            value={data.maintenance_message}
                                            onChange={(e) =>
                                                setData(
                                                    'maintenance_message',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={
                                                maintenanceDefaults.message
                                            }
                                            maxLength={1000}
                                            className="mt-1.5"
                                        />
                                        <InputError
                                            message={errors.maintenance_message}
                                            className="mt-1"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="maintenance_eta">
                                            Perkiraan Waktu Toko Dibuka (WIB)
                                        </Label>
                                        <div className="mt-1.5 max-w-sm">
                                            <DateTimeInput
                                                id="maintenance_eta"
                                                value={data.maintenance_eta}
                                                onChange={(value) =>
                                                    setData(
                                                        'maintenance_eta',
                                                        value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <p className="text-muted-foreground mt-1.5 text-xs">
                                            Jika diisi waktu di masa depan,
                                            halaman pengunjung akan otomatis
                                            menampilkan hitung mundur menuju
                                            jadwal peluncuran.
                                        </p>
                                        <InputError
                                            message={errors.maintenance_eta}
                                            className="mt-1"
                                        />
                                    </div>
                                </div>
                            </section>

                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
                                            <KeyRound className="text-primary size-4" />
                                            Link Preview untuk Pengujian
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Selama Mode Maintenance aktif, link
                                            rahasia ini berfungsi sebagai
                                            <strong>
                                                {' '}
                                                pintu masuk halaman Login Admin
                                            </strong>{' '}
                                            sekaligus untuk preview tampilan
                                            toko sebagai pengunjung tanpa akun
                                            di mode penyamaran. Simpan link ini
                                            dengan aman.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isRotatingPreviewToken}
                                        onClick={() => {
                                            if (
                                                settings.maintenance_preview_url
                                            ) {
                                                setConfirmRotateOpen(true);
                                            } else {
                                                handleRotatePreviewToken();
                                            }
                                        }}
                                    >
                                        <RefreshCw
                                            className={cn(
                                                'size-3.5',
                                                isRotatingPreviewToken &&
                                                    'animate-spin',
                                            )}
                                        />
                                        {settings.maintenance_preview_url
                                            ? 'Ganti Link Baru'
                                            : 'Buat Link Preview'}
                                    </Button>
                                </div>

                                {settings.maintenance_preview_url ? (
                                    <div className="space-y-3">
                                        <div className="flex flex-col gap-2 sm:flex-row">
                                            <Input
                                                readOnly
                                                value={
                                                    settings.maintenance_preview_url
                                                }
                                                className="font-mono text-xs"
                                            />
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                onClick={copyPreviewLink}
                                                className="shrink-0"
                                            >
                                                {copiedPreviewUrl ? (
                                                    <>
                                                        <Check className="size-4 text-emerald-600" />
                                                        Tersalin
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="size-4" />
                                                        Salin Link
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                                            <Eye className="size-3.5 shrink-0" />
                                            Akses berlaku selama 4 jam pada
                                            browser yang membukanya. Jika link
                                            diganti, link lama langsung tidak
                                            berlaku untuk membuka halaman login
                                            maupun preview. Bila link hilang,
                                            hubungi pengelola teknis.
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground text-xs">
                                        Link preview akan dibuat otomatis saat
                                        Mode Maintenance diaktifkan, atau klik
                                        &ldquo;Buat Link Preview&rdquo; di atas.
                                    </p>
                                )}
                            </section>
                        </>
                    )}
                </div>

                {/* Kolom Samping Sticky */}
                <aside className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:col-span-4">
                    {/* Card A: Simpan & Ringkasan Status */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-5 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Simpan &amp; Ringkasan Status
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Perubahan di seluruh tab disimpan sekaligus saat
                                tombol simpan ditekan.
                            </p>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Status Toko
                                </span>
                                <span
                                    className={cn(
                                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                        data.maintenance_enabled
                                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
                                    )}
                                >
                                    {data.maintenance_enabled
                                        ? 'Ditutup Sementara'
                                        : 'Terbuka untuk Umum'}
                                </span>
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Pembayaran DOKU
                                </span>
                                <span
                                    className={cn(
                                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                        settings.doku_is_production
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                                            : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
                                    )}
                                >
                                    {settings.doku_is_production
                                        ? 'Aktif'
                                        : 'Mode Uji Coba'}
                                </span>
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Flash Sale
                                </span>
                                <StatusBadge
                                    active={Boolean(data.flash_sale_active)}
                                    activeLabel="Aktif"
                                    inactiveLabel="Nonaktif"
                                />
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Notifikasi WhatsApp
                                </span>
                                <StatusBadge
                                    active={Boolean(
                                        data.whatsapp_notification_active,
                                    )}
                                    activeLabel="Aktif"
                                    inactiveLabel="Nonaktif"
                                />
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Google Search Console
                                </span>
                                <StatusBadge
                                    active={isGscVerified}
                                    activeLabel="Terverifikasi"
                                    inactiveLabel="Belum"
                                />
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Google Tag Manager
                                </span>
                                <StatusBadge
                                    active={isGtmActive}
                                    activeLabel="Aktif"
                                    inactiveLabel="Nonaktif"
                                />
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Laporan Iklan Meta
                                </span>
                                <StatusBadge
                                    active={isMetaCapiActive}
                                    activeLabel="Aktif"
                                    inactiveLabel="Nonaktif"
                                />
                            </div>
                            <div className="border-border/70 flex items-center justify-between border-b pb-2.5">
                                <span className="text-muted-foreground">
                                    Laporan Transaksi Google
                                </span>
                                <StatusBadge
                                    active={isGa4MpActive}
                                    activeLabel="Aktif"
                                    inactiveLabel="Nonaktif"
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Laporan Pencarian Google
                                </span>
                                <StatusBadge
                                    active={isGoogleInsightsConnected}
                                    activeLabel="Terhubung"
                                    inactiveLabel="Belum"
                                />
                            </div>
                        </div>

                        {hasAnyError && (
                            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
                                <span>
                                    Terdapat kesalahan validasi. Periksa tab
                                    yang ditandai titik merah.
                                </span>
                            </div>
                        )}

                        <div className="border-border/70 mt-5 border-t pt-5">
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                className="w-full"
                            >
                                <Save className="size-4" />
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Pengaturan'}
                            </Button>
                        </div>
                    </section>

                    {/* Card B: Pintasan Pengaturan Terkait */}
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                        <div className="border-border/70 mb-4 border-b pb-4">
                            <h2 className="text-foreground text-base font-semibold">
                                Pintasan Pengaturan Terkait
                            </h2>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Akses cepat ke halaman konten, legalitas, kupon,
                                dan metadata SEO per halaman.
                            </p>
                        </div>

                        <nav
                            aria-label="Pintasan pengaturan terkait"
                            className="space-y-1.5"
                        >
                            {RELATED_SHORTCUTS.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className="border-border/60 hover:bg-muted/50 group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors"
                                >
                                    <span className="min-w-0">
                                        <span className="text-foreground group-hover:text-primary block text-xs font-semibold transition-colors">
                                            {item.label}
                                        </span>
                                        <span className="text-muted-foreground mt-0.5 block truncate text-[11px]">
                                            {item.description}
                                        </span>
                                    </span>
                                    <ChevronRight className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-colors" />
                                </Link>
                            ))}
                        </nav>
                    </section>
                </aside>

                {/* Sticky Mobile/Tablet Save Bar */}
                <div className="border-border bg-card/95 sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 rounded-2xl border p-3 shadow-lg backdrop-blur-md md:bottom-3 lg:hidden">
                    <span className="text-muted-foreground text-xs">
                        Simpan perubahan pengaturan
                    </span>
                    <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={processing}
                        className="shrink-0"
                    >
                        <Save className="size-4" />
                        {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </Button>
                </div>
            </form>

            <ConfirmDialog
                open={confirmRotateOpen}
                onOpenChange={setConfirmRotateOpen}
                title="Ganti Link Preview?"
                description="Link preview lama tidak akan dapat digunakan lagi untuk membuka toko atau halaman login selama Mode Maintenance aktif."
                confirmLabel="Ya, Ganti Link"
                variant="destructive"
                processing={isRotatingPreviewToken}
                onConfirm={handleRotatePreviewToken}
            />

            <ConfirmDialog
                open={confirmDisconnectOpen}
                onOpenChange={setConfirmDisconnectOpen}
                title="Putuskan Koneksi Akun Google?"
                description="Sinkronisasi data Google Search Console dan Google Analytics akan dihentikan sampai Anda menghubungkan akun kembali."
                confirmLabel="Ya, Putuskan"
                variant="destructive"
                processing={isDisconnectingGoogle}
                onConfirm={handleDisconnectGoogleInsights}
            />
        </AdminLayout>
    );
}

function StatusBadge({
    active,
    activeLabel,
    inactiveLabel,
}: {
    active: boolean;
    activeLabel: string;
    inactiveLabel: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                active
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                    : 'bg-muted text-muted-foreground',
            )}
        >
            {active ? activeLabel : inactiveLabel}
        </span>
    );
}
