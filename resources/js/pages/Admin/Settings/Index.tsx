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
    MessageCircle,
    Save,
    Send,
    Store,
    Tag,
} from 'lucide-react';
import { useState } from 'react';
import { AdminTabBar, type AdminTabItem } from '@/components/admin-tab-bar';
import { FilePreviewImage } from '@/components/file-preview-image';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import AdminLayout from '@/layouts/AdminLayout';
import { cn } from '@/lib/utils';
import admin from '@/routes/admin';

type SettingsTabKey = 'identity' | 'promo' | 'whatsapp' | 'seo_analytics';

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
    ],
    promo: [
        'flash_sale_active',
        'flash_sale_title',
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
        'cookie_banner_title',
        'cookie_banner_description',
        'cookie_banner_accept_label',
        'cookie_banner_decline_label',
        'cookie_footer_button_label',
    ],
};

const WHATSAPP_TEMPLATE_VARIABLES = [
    { token: '{customer_name}', label: 'Nama Pembeli' },
    { token: '{order_number}', label: 'Nomor Pesanan' },
    { token: '{total_amount}', label: 'Total Nominal' },
    { token: '{product_names}', label: 'Daftar Produk' },
    { token: '{download_url}', label: 'Tautan Unduh Berkas' },
    { token: '{invoice_url}', label: 'Tautan Faktur PDF' },
    { token: '{license_keys}', label: 'Daftar Kunci Lisensi' },
    { token: '{site_name}', label: 'Nama Toko' },
];

const RELATED_SHORTCUTS = [
    {
        label: 'Konten Beranda & Footer',
        description: 'Hero, FAQ, tautan footer, dan SEO beranda',
        href: '/admin/home-content',
    },
    {
        label: 'Halaman Legal',
        description: 'Syarat, privasi, dan pengembalian dana',
        href: '/admin/legal-pages',
    },
    {
        label: 'Kupon Diskon',
        description: 'Kode kupon aktif untuk potongan checkout',
        href: '/admin/coupons',
    },
    {
        label: 'Produk',
        description: 'Katalog produk dan meta title produk',
        href: '/admin/products',
    },
    {
        label: 'Artikel',
        description: 'Daftar artikel dan metadata SEO artikel',
        href: '/admin/articles',
    },
];

export default function SettingsIndex({ settings }: { settings: any }) {
    const [activeTab, setActiveTab] = useState<SettingsTabKey>('identity');

    const { data, setData, post, processing, errors } = useForm({
        site_name: settings.site_name || '',
        titlebar_brand: settings.titlebar_brand || '',
        titlebar_separator: settings.titlebar_separator || '|',
        support_email: settings.support_email || '',
        contact_phone: settings.contact_phone || '',
        address: settings.address || '',
        logo: null as File | null,
        remove_logo: false,
        flash_sale_active: settings.flash_sale_active ?? true,
        flash_sale_title: settings.flash_sale_title || '',
        flash_sale_ends_at: settings.flash_sale_ends_at || '',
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
        cookie_banner_title: settings.cookie_banner_title || '',
        cookie_banner_description: settings.cookie_banner_description || '',
        cookie_banner_accept_label: settings.cookie_banner_accept_label || '',
        cookie_banner_decline_label: settings.cookie_banner_decline_label || '',
        cookie_footer_button_label: settings.cookie_footer_button_label || '',
    });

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
            'Kami menggunakan cookie esensial untuk fungsi keranjang belanja, keamanan, dan sesi akun. Cookie analitik (Google Tag Manager) serta cookie pemasaran pihak ketiga (termasuk _fbp/_fbc dari Meta Pixel) hanya diaktifkan apabila Anda menyetujuinya.',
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
    ];

    const isGscVerified = Boolean(
        data.google_site_verification ||
        settings.has_env_google_site_verification,
    );
    const isGtmActive = Boolean(data.gtm_id || settings.has_env_gtm_id);
    const isMetaCapiActive = Boolean(
        data.meta_capi_enabled || settings.has_env_meta_capi_fallback,
    );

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
                            'Gagal mengirim event uji coba Meta CAPI.',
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
                }));
            },
        });
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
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
                <div className="space-y-6 lg:col-span-8">
                    {activeTab === 'identity' && (
                        <>
                            {/* Card 1: Identitas Toko */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Identitas Toko
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Informasi ini tampil di header, footer,
                                        faktur, dan email yang dikirim ke
                                        pembeli.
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
                                                        alt="Pratinjau logo situs"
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
                                                Email Bantuan (Support){' '}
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

                            {/* Card 2: Judul Tab Browser (Titlebar) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Judul Tab Browser (Titlebar)
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Atur label akhiran dan pemisah global
                                        yang tampil pada judul tab peramban di
                                        setiap halaman.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="titlebar_brand">
                                                Label Titlebar Browser
                                                (Opsional)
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
                                                Pemisah Titlebar Browser
                                            </Label>
                                            <NativeSelect
                                                id="titlebar_separator"
                                                value={data.titlebar_separator}
                                                onChange={(e) =>
                                                    setData(
                                                        'titlebar_separator',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                {titlebarSeparators.map(
                                                    (sep) => (
                                                        <option
                                                            key={sep}
                                                            value={sep}
                                                        >
                                                            {sep === '|'
                                                                ? '| (Garis Tegak — Bawaan)'
                                                                : sep === '-'
                                                                  ? '- (Tanda Hubung)'
                                                                  : sep === '—'
                                                                    ? '— (Em Dash)'
                                                                    : '• (Titik Tengah)'}
                                                        </option>
                                                    ),
                                                )}
                                            </NativeSelect>
                                            <InputError
                                                message={
                                                    errors.titlebar_separator
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="border-border bg-muted/25 rounded-xl border px-4 py-3">
                                        <span className="text-muted-foreground block text-[11px] font-semibold tracking-wider uppercase">
                                            Pratinjau Judul Tab Browser
                                        </span>
                                        <p className="text-foreground mt-1 font-mono text-xs font-medium">
                                            Katalog Produk Digital{' '}
                                            {previewTitlebarSeparator}{' '}
                                            {previewTitlebarBrand}
                                        </p>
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
                                                Jika dicentang, bar promosi di
                                                atas bilah navigasi dan penanda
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
                                            <Label htmlFor="flash_sale_discount_percentage">
                                                Label Persentase Diskon Banner
                                                (%)
                                            </Label>
                                            <Input
                                                id="flash_sale_discount_percentage"
                                                type="number"
                                                min="1"
                                                max="99"
                                                value={
                                                    data.flash_sale_discount_percentage
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'flash_sale_discount_percentage',
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={
                                                    errors.flash_sale_discount_percentage
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="flash_sale_coupon_code">
                                                Kode Kupon Promo di Banner
                                                (Opsional)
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
                                                melewati waktu saat ini, spanduk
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

                            {/* Card 3: Program Referral (Diskon Persentase) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Program Referral (Diskon Persentase)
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
                                                Member mendapatkan kode dan
                                                tautan referral unik di Dasbor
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
                                                Masa Simpan Cookie Referral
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

                            {/* Card 4: Pemulihan Keranjang Terbengkalai (Abandoned Cart) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Pemulihan Keranjang Terbengkalai
                                        (Abandoned Cart)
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
                                                Terbengkalai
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
                            {/* Card 1: Konfigurasi Gateway */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Konfigurasi Gateway
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kirim notifikasi konfirmasi lunas,
                                        tautan unduhan otomatis, dan faktur
                                        resmi langsung ke WhatsApp pembeli.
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
                                                webhook pembayaran DOKU berhasil
                                                diverifikasi, antrean latar
                                                belakang otomatis mengirim pesan
                                                konfirmasi ke nomor WhatsApp
                                                pembeli.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="whatsapp_provider">
                                                Penyedia Gateway
                                            </Label>
                                            <NativeSelect
                                                id="whatsapp_provider"
                                                value={data.whatsapp_provider}
                                                onChange={(e) =>
                                                    setData(
                                                        'whatsapp_provider',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                <option value="fonnte">
                                                    Fonnte (Disarankan —
                                                    fonnte.com)
                                                </option>
                                                <option value="wablas">
                                                    Wablas (wablas.com)
                                                </option>
                                                <option value="custom">
                                                    Webhook Kustom / Log Saja
                                                </option>
                                            </NativeSelect>
                                            <p className="text-muted-foreground text-xs">
                                                Pilih penyedia layanan WhatsApp
                                                gateway yang Anda gunakan.
                                            </p>
                                            <InputError
                                                message={
                                                    errors.whatsapp_provider
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="whatsapp_api_token">
                                                Token API Gateway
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
                                                        : 'Masukkan token dari dasbor Fonnte'
                                                }
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Kosongkan jika tidak ingin
                                                mengubah token yang sudah
                                                tersimpan. Dapatkan token pada
                                                menu{' '}
                                                <strong>API / Device</strong> di
                                                dasbor{' '}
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
                                                            menggunakan token
                                                            dari variabel
                                                            lingkungan (.env).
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
                                                        yang tersimpan di
                                                        database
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
                                            Variabel Dinamis (Klik untuk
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

                            {/* Card 3: Uji Coba Pengiriman (Sandbox) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Uji Coba Pengiriman (Sandbox)
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kirim pesan uji coba untuk memastikan
                                        koneksi gateway dan token API berfungsi
                                        dengan baik.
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
                                            ? 'Aktif (Database)'
                                            : settings.has_env_google_site_verification
                                              ? 'Aktif (.env)'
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
                                            Anda dapat menempelkan token
                                            verifikasi atau seluruh tag meta
                                            HTML dari Google Search Console.
                                            Nilai ini akan menimpa konfigurasi{' '}
                                            <code>
                                                GOOGLE_SITE_VERIFICATION
                                            </code>{' '}
                                            di <code>.env</code> jika diisi.
                                            {settings.has_env_google_site_verification &&
                                                !data.google_site_verification && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Saat ini aplikasi
                                                        menggunakan kode
                                                        verifikasi bawaan dari
                                                        variabel lingkungan
                                                        (.env).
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
                                            Tautan Pendukung Pengindeksan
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
                                        Mengaktifkan container GTM beserta
                                        Google Consent Mode v2 dan event{' '}
                                        <code>dataLayer</code> untuk navigasi
                                        SPA serta alur transaksi.
                                    </p>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="gtm_id">
                                        GTM Container ID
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
                                        Masukkan Container ID dari Google Tag
                                        Manager. Nilai ini akan menimpa{' '}
                                        <code>GTM_ID</code> di <code>.env</code>{' '}
                                        jika diisi.
                                        {settings.has_env_gtm_id &&
                                            !data.gtm_id && (
                                                <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                    Saat ini aplikasi
                                                    menggunakan GTM Container ID
                                                    dari variabel lingkungan
                                                    (.env).
                                                </span>
                                            )}
                                    </p>
                                    <InputError message={errors.gtm_id} />
                                </div>
                            </section>

                            {/* Card 3: Meta Pixel & Conversions API (CAPI) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 border-b pb-4">
                                    <h2 className="text-foreground text-base font-semibold">
                                        Meta Pixel &amp; Conversions API (CAPI)
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Kelola Meta Pixel di sisi peramban dan
                                        Meta Conversions API (CAPI) di sisi
                                        server. Pelacakan hanya aktif apabila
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
                                            Masukkan ID numerik Meta Pixel dari
                                            Meta Events Manager. Nilai ini akan
                                            menimpa <code>META_PIXEL_ID</code>{' '}
                                            di <code>.env</code> jika diisi.
                                            {settings.has_env_meta_pixel_id &&
                                                !data.meta_pixel_id && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Saat ini aplikasi
                                                        menggunakan Meta Pixel
                                                        ID dari variabel
                                                        lingkungan (.env).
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
                                                Aktifkan Meta Conversions API
                                                (CAPI) Server-Side
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                                Mengirim event konversi
                                                (Purchase untuk transaksi
                                                berbayar dan Lead untuk klaim
                                                gratis) langsung dari server
                                                setelah pembayaran lunas, khusus
                                                bagi pengunjung yang menyetujui
                                                cookie.
                                                {settings.has_env_meta_capi_fallback && (
                                                    <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                        Status saat ini aktif
                                                        otomatis mengikuti
                                                        kredensial pada variabel
                                                        lingkungan (.env).
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="meta_capi_access_token">
                                                Meta CAPI Access Token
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
                                                        : 'Masukkan System User Access Token'
                                                }
                                            />
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Kosongkan jika tidak ingin
                                                mengubah token yang sudah
                                                tersimpan. Menimpa{' '}
                                                <code>
                                                    META_CAPI_ACCESS_TOKEN
                                                </code>{' '}
                                                di <code>.env</code> jika diisi.
                                                {settings.has_env_meta_capi_token &&
                                                    !settings.has_meta_capi_token && (
                                                        <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                            Saat ini CAPI
                                                            menggunakan access
                                                            token dari variabel
                                                            lingkungan (.env).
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
                                                        Hapus token CAPI yang
                                                        tersimpan di database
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
                                                Meta Test Event Code (Opsional)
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
                                                Gunakan saat menguji event CAPI
                                                di tab Test Events Meta Events
                                                Manager. Kosongkan pada
                                                lingkungan produksi.
                                                {settings.has_env_meta_test_event_code &&
                                                    !data.meta_test_event_code && (
                                                        <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                            Saat ini menggunakan
                                                            Test Event Code dari
                                                            variabel lingkungan
                                                            (.env).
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
                                                Kirim event uji coba{' '}
                                                <code>PageView</code> ke Meta
                                                Events Manager (wajib mengisi
                                                Test Event Code).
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
                                                    : 'Kirim Event Uji Coba CAPI'}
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

                            {/* Card 4: Pemberitahuan Cookie (Consent Banner) */}
                            <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                                <div className="border-border/70 mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                    <div>
                                        <h2 className="text-foreground text-base font-semibold">
                                            Pemberitahuan Cookie (Consent
                                            Banner)
                                        </h2>
                                        <p className="text-muted-foreground mt-0.5 text-xs">
                                            Atur teks dialog persetujuan cookie
                                            dan label tautan pengaturan cookie
                                            di footer situs. Kosongkan input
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
                                            Label Tautan di Footer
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
                                            Pratinjau Banner Cookie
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
                </div>

                {/* Kolom Samping Sticky */}
                <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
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
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Meta CAPI
                                </span>
                                <StatusBadge
                                    active={isMetaCapiActive}
                                    activeLabel="Aktif"
                                    inactiveLabel="Nonaktif"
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
            </form>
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
