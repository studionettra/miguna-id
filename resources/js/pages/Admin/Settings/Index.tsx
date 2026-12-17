import { Head, useForm, router, Link } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Separator } from '@/components/ui/separator';
import {
    MessageCircle,
    Send,
    CheckCircle2,
    AlertCircle,
    Copy,
    Check,
    ExternalLink,
    BarChart3,
} from 'lucide-react';
import admin from '@/routes/admin';

export default function SettingsIndex({ settings }: { settings: any }) {
    const { data, setData, post, processing, errors } = useForm({
        site_name: settings.site_name || '',
        titlebar_brand: settings.titlebar_brand || '',
        titlebar_separator: settings.titlebar_separator || '|',
        support_email: settings.support_email || '',
        contact_phone: settings.contact_phone || '',
        address: settings.address || '',
        logo: null as File | null,
        flash_sale_active: settings.flash_sale_active ?? true,
        flash_sale_title: settings.flash_sale_title || '',
        flash_sale_ends_at: settings.flash_sale_ends_at || '',
        flash_sale_discount_percentage:
            settings.flash_sale_discount_percentage ?? 30,
        flash_sale_coupon_code: settings.flash_sale_coupon_code || '',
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

            <div className="space-y-6">
                <Heading
                    title="Pengaturan Situs"
                    description="Kelola konfigurasi utama aplikasi dan informasi publik toko digital Anda."
                />

                <form
                    onSubmit={submit}
                    className="mt-8 space-y-10"
                    encType="multipart/form-data"
                >
                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="Identitas & Brand"
                            description="Informasi ini akan muncul di header, footer, dan email yang dikirim ke pelanggan."
                        />

                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="grid max-w-md gap-2 md:col-span-2">
                                <Label htmlFor="logo">Logo Situs</Label>
                                {settings.logo_url && (
                                    <div className="bg-muted/50 mb-2 flex justify-center rounded-md border p-4">
                                        <img
                                            src={settings.logo_url}
                                            alt="Logo"
                                            className="h-12 object-contain"
                                        />
                                    </div>
                                )}
                                <Input
                                    id="logo"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                        setData(
                                            'logo',
                                            e.target.files
                                                ? e.target.files[0]
                                                : null,
                                        )
                                    }
                                />
                                <p className="text-muted-foreground text-xs">
                                    Format PNG/JPG maksimal 2MB. Biarkan kosong
                                    jika tidak ingin mengubah.
                                </p>
                                {errors.logo && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.logo}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="site_name">Nama Toko *</Label>
                                <Input
                                    id="site_name"
                                    value={data.site_name}
                                    onChange={(e) =>
                                        setData('site_name', e.target.value)
                                    }
                                    required
                                />
                                {errors.site_name && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.site_name}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="support_email">
                                    Email Bantuan (Support) *
                                </Label>
                                <Input
                                    id="support_email"
                                    type="email"
                                    value={data.support_email}
                                    onChange={(e) =>
                                        setData('support_email', e.target.value)
                                    }
                                    required
                                />
                                {errors.support_email && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.support_email}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="contact_phone">
                                    No. Telepon / WhatsApp
                                </Label>
                                <Input
                                    id="contact_phone"
                                    type="text"
                                    value={data.contact_phone}
                                    onChange={(e) =>
                                        setData('contact_phone', e.target.value)
                                    }
                                />
                                {errors.contact_phone && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.contact_phone}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label>Halaman Publik Legal</Label>
                                <div className="border-border bg-muted/40 flex h-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs">
                                    <span className="text-muted-foreground">
                                        Isi pasal dan tanggal pembaruan dokumen
                                        legal kini dikelola per halaman.
                                    </span>
                                    <Link
                                        href="/admin/legal-pages"
                                        className="shrink-0 font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                    >
                                        Kelola &rarr;
                                    </Link>
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="titlebar_brand">
                                    Label Titlebar Browser (Opsional)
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
                                        data.site_name.trim() || 'Miguna'
                                    }
                                />
                                <p className="text-muted-foreground text-xs">
                                    Kosongkan untuk memakai Nama Toko secara
                                    otomatis pada suffix tab browser.
                                </p>
                                {errors.titlebar_brand && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.titlebar_brand}
                                    </p>
                                )}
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
                                    {titlebarSeparators.map((sep) => (
                                        <option key={sep} value={sep}>
                                            {sep === '|'
                                                ? '| (Garis Tegak — Bawaan)'
                                                : sep === '-'
                                                  ? '- (Tanda Hubung)'
                                                  : sep === '—'
                                                    ? '— (Em Dash)'
                                                    : '• (Titik Tengah)'}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <p className="text-muted-foreground text-xs">
                                    Pratinjau tab:{' '}
                                    <code className="bg-muted rounded px-1.5 py-0.5 text-[11px]">
                                        Katalog Produk Digital{' '}
                                        {previewTitlebarSeparator}{' '}
                                        {previewTitlebarBrand}
                                    </code>
                                </p>
                                {errors.titlebar_separator && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.titlebar_separator}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2 md:col-span-2">
                                <Label htmlFor="address">Alamat Fisik</Label>
                                <textarea
                                    id="address"
                                    rows={3}
                                    value={data.address}
                                    onChange={(e) =>
                                        setData('address', e.target.value)
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-2xs transition-colors focus:ring-[3px] focus:outline-none dark:bg-[#0b130a]/80"
                                />
                                {errors.address && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.address}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    <Separator />

                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="Banner Promo & Pengingat Kupon Flash Sale"
                            description="Konfigurasi banner pengumuman, hitung mundur, dan kode kupon promo di halaman publik. Potongan harga aktual saat checkout mengikuti kupon aktif pada menu Kupon Diskon."
                        />

                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="grid gap-2 md:col-span-2">
                                <label className="flex cursor-pointer items-center gap-3">
                                    <input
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
                                        className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144] dark:text-[#F85A89]"
                                    />
                                    <span className="text-foreground text-sm font-semibold">
                                        Aktifkan Banner & Timer Flash Sale
                                    </span>
                                </label>
                                <p className="text-muted-foreground text-xs">
                                    Jika dicentang, bar promosi di atas navbar
                                    dan indikator urgensi di halaman produk akan
                                    menyala.
                                </p>
                            </div>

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
                                {errors.flash_sale_title && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.flash_sale_title}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="flash_sale_discount_percentage">
                                    Label Persentase Diskon Banner (%)
                                </Label>
                                <Input
                                    id="flash_sale_discount_percentage"
                                    type="number"
                                    min="1"
                                    max="99"
                                    value={data.flash_sale_discount_percentage}
                                    onChange={(e) =>
                                        setData(
                                            'flash_sale_discount_percentage',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                {errors.flash_sale_discount_percentage && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.flash_sale_discount_percentage}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="flash_sale_coupon_code">
                                    Kode Kupon Promo di Banner (Opsional)
                                </Label>
                                <Input
                                    id="flash_sale_coupon_code"
                                    value={data.flash_sale_coupon_code}
                                    onChange={(e) =>
                                        setData(
                                            'flash_sale_coupon_code',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="Contoh: FLASH30"
                                    className="font-mono uppercase"
                                />
                                <p className="text-muted-foreground text-xs">
                                    Jika diisi, pembeli dapat menyalin kode ini
                                    langsung dari banner promo untuk dipakai di
                                    keranjang.
                                </p>
                                {errors.flash_sale_coupon_code && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.flash_sale_coupon_code}
                                    </p>
                                )}
                            </div>

                            <div className="grid max-w-md gap-2">
                                <Label htmlFor="flash_sale_ends_at">
                                    Waktu Berakhir Flash Sale
                                </Label>
                                <DateTimeInput
                                    id="flash_sale_ends_at"
                                    value={data.flash_sale_ends_at}
                                    onChange={(val) =>
                                        setData('flash_sale_ends_at', val)
                                    }
                                    className="border-input h-10 rounded-md bg-transparent px-3 py-1 md:text-sm"
                                />
                                <p className="text-muted-foreground text-xs">
                                    Jika dibiarkan kosong atau sudah melewati
                                    waktu saat ini, spanduk flash sale tidak
                                    akan aktif di situs.
                                </p>
                                {errors.flash_sale_ends_at && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.flash_sale_ends_at}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    <Separator />

                    {/* WhatsApp Gateway Integration */}
                    <section className="space-y-6">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
                                <MessageCircle className="h-5 w-5" />
                            </div>
                            <div>
                                <Heading
                                    variant="small"
                                    title="Integrasi Notifikasi WhatsApp (Fonnte)"
                                    description="Kirimkan notifikasi konfirmasi lunas, tautan unduhan otomatis, dan faktur resmi langsung ke WhatsApp pembeli."
                                />
                            </div>
                        </div>

                        <div className="space-y-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/20 p-5 sm:p-6 dark:border-emerald-950/60 dark:bg-emerald-950/10">
                            {/* Toggle WhatsApp Active */}
                            <div className="grid gap-2">
                                <label className="flex cursor-pointer items-center gap-3">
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
                                        className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                    <span className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                        Aktifkan Pengiriman Notifikasi WhatsApp
                                        Otomatis
                                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase dark:bg-emerald-900/60 dark:text-emerald-300">
                                            Fonnte Supported
                                        </span>
                                    </span>
                                </label>
                                <p className="text-muted-foreground text-xs">
                                    Jika dicentang, setiap kali webhook
                                    pembayaran DOKU sukses diverifikasi,
                                    background queue job akan otomatis mengirim
                                    pesan konfirmasi ke nomor WhatsApp pembeli.
                                </p>
                            </div>

                            <div className="grid gap-6 md:grid-cols-2">
                                {/* Provider Gateway */}
                                <div className="grid gap-2">
                                    <Label htmlFor="whatsapp_provider">
                                        Gateway Provider
                                    </Label>
                                    <select
                                        id="whatsapp_provider"
                                        value={data.whatsapp_provider}
                                        onChange={(e) =>
                                            setData(
                                                'whatsapp_provider',
                                                e.target.value,
                                            )
                                        }
                                        className="border-input focus-visible:ring-ring bg-card text-card-foreground flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs transition-colors focus-visible:ring-1 focus-visible:outline-none"
                                    >
                                        <option value="fonnte">
                                            Fonnte (Disarankan — fonnte.com)
                                        </option>
                                        <option value="wablas">
                                            Wablas (wablas.com)
                                        </option>
                                        <option value="custom">
                                            Custom Webhook / Log Only
                                        </option>
                                    </select>
                                    <p className="text-muted-foreground text-xs">
                                        Pilih provider WhatsApp yang Anda
                                        gunakan.
                                    </p>
                                    {errors.whatsapp_provider && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {errors.whatsapp_provider}
                                        </p>
                                    )}
                                </div>

                                {/* API Token */}
                                <div className="grid gap-2">
                                    <Label htmlFor="whatsapp_api_token">
                                        Token API Gateway
                                    </Label>
                                    <Input
                                        id="whatsapp_api_token"
                                        type="password"
                                        value={data.whatsapp_api_token}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setData((prev) => ({
                                                ...prev,
                                                whatsapp_api_token: value,
                                                clear_whatsapp_api_token: value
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
                                    <p className="text-muted-foreground text-xs">
                                        Kosongkan jika tidak ingin mengubah
                                        token yang sudah tersimpan. Dapatkan
                                        token pada menu{' '}
                                        <strong>API / Device</strong> di dasbor{' '}
                                        <a
                                            href="https://dashboard.fonnte.com"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                                        >
                                            Fonnte
                                        </a>
                                        .
                                        {settings.has_env_whatsapp_api_token &&
                                            !settings.has_whatsapp_api_token && (
                                                <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                    Saat ini WhatsApp
                                                    menggunakan token dari
                                                    variabel lingkungan (.env).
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
                                                        e.target.checked,
                                                    )
                                                }
                                                className="h-3.5 w-3.5 rounded border-zinc-300"
                                            />
                                            <span>
                                                Hapus token WhatsApp yang
                                                tersimpan di database
                                            </span>
                                        </label>
                                    )}
                                    {errors.whatsapp_api_token && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {errors.whatsapp_api_token}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Template Pesan */}
                            <div className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="whatsapp_message_template">
                                        Template Pesan WhatsApp
                                    </Label>
                                    <span className="text-xs text-zinc-400">
                                        Mendukung format teks WhatsApp (*tebal*,
                                        _miring_)
                                    </span>
                                </div>
                                <textarea
                                    id="whatsapp_message_template"
                                    rows={8}
                                    value={data.whatsapp_message_template}
                                    onChange={(e) =>
                                        setData(
                                            'whatsapp_message_template',
                                            e.target.value,
                                        )
                                    }
                                    className="border-input bg-background text-foreground placeholder:text-muted-foreground block w-full rounded-xl border p-3 font-mono text-xs leading-relaxed shadow-2xs focus:border-emerald-500 focus:ring-emerald-500 dark:bg-[#0b130a]/80"
                                    placeholder="Format pesan..."
                                />
                                <div className="border-border bg-muted/50 space-y-2 rounded-xl border p-3.5">
                                    <span className="text-muted-foreground block text-[11px] font-bold tracking-wider uppercase">
                                        Variabel Dinamis yang Tersedia (Klik
                                        untuk Menambahkan ke Pesan):
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {[
                                            {
                                                token: '{customer_name}',
                                                label: 'Nama Pembeli',
                                            },
                                            {
                                                token: '{order_number}',
                                                label: 'Nomor Pesanan',
                                            },
                                            {
                                                token: '{total_amount}',
                                                label: 'Total Nominal',
                                            },
                                            {
                                                token: '{product_names}',
                                                label: 'Daftar Produk',
                                            },
                                            {
                                                token: '{download_url}',
                                                label: 'Tautan Unduh Berkas',
                                            },
                                            {
                                                token: '{invoice_url}',
                                                label: 'Tautan Faktur PDF',
                                            },
                                            {
                                                token: '{site_name}',
                                                label: 'Nama Toko',
                                            },
                                        ].map((v) => (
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
                                                className="text-foreground/90 inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium shadow-2xs transition-colors hover:border-emerald-500 hover:text-emerald-600 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:text-emerald-400"
                                                title={`Klik untuk menambahkan ${v.token}`}
                                            >
                                                <span>{v.token}</span>
                                                <span className="text-[10px] text-zinc-400">
                                                    ({v.label})
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {errors.whatsapp_message_template && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.whatsapp_message_template}
                                    </p>
                                )}
                            </div>

                            {/* Uji Coba Pengiriman Pesan */}
                            <div className="border-t border-emerald-200/60 pt-4 dark:border-emerald-900/40">
                                <Label className="mb-2 block text-xs font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-400">
                                    Uji Coba Pengiriman WhatsApp (Sandbox)
                                </Label>
                                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                                    <Input
                                        type="text"
                                        value={testPhone}
                                        onChange={(e) =>
                                            setTestPhone(e.target.value)
                                        }
                                        placeholder="Nomor WA tujuan uji coba (0812...)"
                                        className="bg-card text-card-foreground max-w-xs"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleSendTest}
                                        disabled={isSendingTest || !testPhone}
                                        className="cursor-pointer border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                    >
                                        <Send className="mr-1.5 h-3.5 w-3.5" />
                                        {isSendingTest
                                            ? 'Mengirim...'
                                            : 'Kirim Pesan Uji Coba'}
                                    </Button>
                                </div>
                                {testResult && (
                                    <div
                                        className={`mt-3 flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${
                                            testResult.success
                                                ? 'border border-emerald-300 bg-emerald-100/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                                                : 'border border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
                                        }`}
                                    >
                                        {testResult.success ? (
                                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                        ) : (
                                            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                                        )}
                                        <span>{testResult.message}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    <Separator />

                    <section className="space-y-6">
                        <Heading
                            variant="small"
                            title="SEO & Verifikasi Mesin Pencari"
                            description="Tempelkan kode verifikasi HTML tag dari Google Search Console agar situs dapat diverifikasi dan dipantau status pengindeksannya."
                        />

                        <div className="grid gap-4">
                            <div className="grid max-w-2xl gap-2">
                                <Label htmlFor="google_site_verification">
                                    Kode Verifikasi Google Search Console
                                </Label>
                                <Input
                                    id="google_site_verification"
                                    type="text"
                                    value={data.google_site_verification}
                                    onChange={(e) =>
                                        setData(
                                            'google_site_verification',
                                            e.target.value,
                                        )
                                    }
                                    placeholder='Contoh: xYz123... atau <meta name="google-site-verification" content="..." />'
                                />
                                <p className="text-muted-foreground text-xs">
                                    Anda dapat menempelkan token verifikasi atau
                                    seluruh tag meta HTML dari Google Search
                                    Console. Nilai ini akan menimpa konfigurasi{' '}
                                    <code>GOOGLE_SITE_VERIFICATION</code> di{' '}
                                    <code>.env</code> jika diisi.
                                    {settings.has_env_google_site_verification &&
                                        !data.google_site_verification && (
                                            <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                Saat ini aplikasi menggunakan
                                                kode verifikasi bawaan dari
                                                variabel lingkungan (.env).
                                            </span>
                                        )}
                                </p>
                                {errors.google_site_verification && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {errors.google_site_verification}
                                    </p>
                                )}
                            </div>

                            <div className="border-border bg-muted/40 grid max-w-2xl gap-2 rounded-xl border p-4 text-xs">
                                <span className="text-foreground font-semibold">
                                    Pengaturan Judul Tab &amp; Meta Title Per
                                    Halaman
                                </span>
                                <p className="text-muted-foreground">
                                    Suffix dan pemisah global diatur melalui
                                    Label Titlebar &amp; Pemisah Titlebar di
                                    atas. Untuk mengubah judul khusus pada
                                    halaman tertentu, gunakan editor berikut:
                                </p>
                                <div className="flex flex-wrap gap-3 pt-1">
                                    <Link
                                        href="/admin/home-content"
                                        className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                    >
                                        SEO Beranda &rarr;
                                    </Link>
                                    <Link
                                        href="/admin/products"
                                        className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                    >
                                        Meta Title Produk &rarr;
                                    </Link>
                                    <Link
                                        href="/admin/articles"
                                        className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                    >
                                        Meta Title Artikel &rarr;
                                    </Link>
                                    <Link
                                        href="/admin/legal-pages"
                                        className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                                    >
                                        Meta Title Halaman Legal &rarr;
                                    </Link>
                                </div>
                            </div>

                            <div className="border-border bg-muted/40 grid max-w-2xl gap-3 rounded-xl border p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-foreground text-xs font-semibold">
                                        Tautan Pendukung Google Search Console
                                    </span>
                                    <span className="text-foreground/90 rounded-full bg-zinc-200/80 px-2.5 py-0.5 text-[11px] font-medium dark:bg-zinc-800">
                                        {data.google_site_verification
                                            ? 'Aktif (Database)'
                                            : settings.has_env_google_site_verification
                                              ? 'Aktif (.env)'
                                              : 'Belum Diverifikasi'}
                                    </span>
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="border-border bg-background flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs dark:bg-[#0b130a]/80">
                                        <div className="min-w-0">
                                            <span className="text-foreground/90 block font-medium">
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
                                                className="text-muted-foreground hover:bg-accent cursor-pointer rounded p-1 hover:text-zinc-800 dark:hover:text-zinc-200"
                                                title="Salin URL Sitemap"
                                            >
                                                {copiedSeoUrl === 'sitemap' ? (
                                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                ) : (
                                                    <Copy className="h-3.5 w-3.5" />
                                                )}
                                            </button>
                                            <a
                                                href={settings.sitemap_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-muted-foreground hover:bg-accent rounded p-1 hover:text-zinc-800 dark:hover:text-zinc-200"
                                                title="Buka Sitemap XML"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                            </a>
                                        </div>
                                    </div>

                                    <div className="border-border bg-background flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs dark:bg-[#0b130a]/80">
                                        <div className="min-w-0">
                                            <span className="text-foreground/90 block font-medium">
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
                                                className="text-muted-foreground hover:bg-accent cursor-pointer rounded p-1 hover:text-zinc-800 dark:hover:text-zinc-200"
                                                title="Salin URL Robots.txt"
                                            >
                                                {copiedSeoUrl === 'robots' ? (
                                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                ) : (
                                                    <Copy className="h-3.5 w-3.5" />
                                                )}
                                            </button>
                                            <a
                                                href={settings.robots_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-muted-foreground hover:bg-accent rounded p-1 hover:text-zinc-800 dark:hover:text-zinc-200"
                                                title="Buka Robots.txt"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <Separator />

                    <section className="space-y-6">
                        <div className="flex items-center gap-3">
                            <div className="text-foreground/90 rounded-xl bg-zinc-900/5 p-2.5 dark:bg-white/10">
                                <BarChart3 className="h-5 w-5" />
                            </div>
                            <div>
                                <Heading
                                    variant="small"
                                    title="Analitik, Tag Manager & Meta Pixel"
                                    description="Kelola container Google Tag Manager (GTM), Meta Pixel browser-side, dan Meta Conversions API (CAPI) server-side."
                                />
                            </div>
                        </div>

                        <div className="grid max-w-2xl gap-6">
                            {/* Sub-kartu Google Tag Manager */}
                            <div className="border-border bg-muted/40 space-y-4 rounded-2xl border p-5">
                                <div>
                                    <h3 className="text-foreground text-sm font-semibold">
                                        Google Tag Manager (GTM)
                                    </h3>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Mengaktifkan container GTM beserta
                                        Google Consent Mode v2 dan event{' '}
                                        <code>dataLayer</code> (navigasi SPA dan
                                        funnel e-commerce).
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
                                        className="bg-background font-mono uppercase dark:bg-[#0b130a]/80"
                                    />
                                    <p className="text-muted-foreground text-xs">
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
                                    {errors.gtm_id && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {errors.gtm_id}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Sub-kartu Meta Pixel & Conversions API */}
                            <div className="border-border bg-muted/40 space-y-5 rounded-2xl border p-5">
                                <div>
                                    <h3 className="text-foreground text-sm font-semibold">
                                        Meta (Facebook) Pixel &amp; Conversions
                                        API (CAPI)
                                    </h3>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Pelacakan hanya aktif apabila pengunjung
                                        menyetujui cookie pada pemberitahuan
                                        cookie.
                                    </p>
                                </div>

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
                                        className="bg-background dark:bg-[#0b130a]/80"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Masukkan ID numerik Meta Pixel dari Meta
                                        Events Manager. Nilai ini akan menimpa{' '}
                                        <code>META_PIXEL_ID</code> di{' '}
                                        <code>.env</code> jika diisi.
                                        {settings.has_env_meta_pixel_id &&
                                            !data.meta_pixel_id && (
                                                <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                    Saat ini aplikasi
                                                    menggunakan Meta Pixel ID
                                                    dari variabel lingkungan
                                                    (.env).
                                                </span>
                                            )}
                                    </p>
                                    {errors.meta_pixel_id && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {errors.meta_pixel_id}
                                        </p>
                                    )}
                                </div>

                                <div className="border-border bg-background space-y-2 rounded-xl border p-4 dark:bg-[#0b130a]/80">
                                    <label className="flex cursor-pointer items-center gap-2.5">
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
                                            className="h-4 w-4 rounded border-zinc-300 text-[#ED2144] focus:ring-[#ED2144] dark:text-[#F85A89]"
                                        />
                                        <span className="text-foreground text-sm font-semibold">
                                            Aktifkan Meta Conversions API (CAPI)
                                            Server-Side
                                        </span>
                                    </label>
                                    <p className="text-muted-foreground text-xs">
                                        Mengirim event konversi (Purchase untuk
                                        transaksi berbayar dan Lead untuk klaim
                                        gratis) langsung dari server setelah
                                        pembayaran lunas, khusus bagi pengunjung
                                        yang menyetujui cookie.
                                        {settings.has_env_meta_capi_fallback && (
                                            <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                Status saat ini aktif otomatis
                                                mengikuti kredensial pada
                                                variabel lingkungan (.env).
                                            </span>
                                        )}
                                    </p>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="meta_capi_access_token">
                                        Meta CAPI Access Token
                                    </Label>
                                    <Input
                                        id="meta_capi_access_token"
                                        type="password"
                                        value={data.meta_capi_access_token}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setData((prev) => ({
                                                ...prev,
                                                meta_capi_access_token: value,
                                                clear_meta_capi_access_token:
                                                    value
                                                        ? false
                                                        : prev.clear_meta_capi_access_token,
                                            }));
                                        }}
                                        placeholder={
                                            settings.has_meta_capi_token
                                                ? 'Token sudah tersimpan (isi untuk mengganti)'
                                                : 'Masukkan System User Access Token dari Meta Events Manager'
                                        }
                                        className="bg-background dark:bg-[#0b130a]/80"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Kosongkan jika tidak ingin mengubah
                                        token yang sudah tersimpan. Menimpa{' '}
                                        <code>META_CAPI_ACCESS_TOKEN</code> di{' '}
                                        <code>.env</code> jika diisi.
                                        {settings.has_env_meta_capi_token &&
                                            !settings.has_meta_capi_token && (
                                                <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                    Saat ini CAPI menggunakan
                                                    access token dari variabel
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
                                                        e.target.checked,
                                                    )
                                                }
                                                className="h-3.5 w-3.5 rounded border-zinc-300"
                                            />
                                            <span>
                                                Hapus token CAPI yang tersimpan
                                                di database
                                            </span>
                                        </label>
                                    )}
                                    {errors.meta_capi_access_token && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {errors.meta_capi_access_token}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="meta_test_event_code">
                                        Meta Test Event Code (Opsional)
                                    </Label>
                                    <Input
                                        id="meta_test_event_code"
                                        type="text"
                                        value={data.meta_test_event_code}
                                        onChange={(e) =>
                                            setData(
                                                'meta_test_event_code',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: TEST12345"
                                        className="bg-background dark:bg-[#0b130a]/80"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Gunakan saat menguji event CAPI di tab
                                        Test Events Meta Events Manager.
                                        Kosongkan pada lingkungan produksi.
                                        {settings.has_env_meta_test_event_code &&
                                            !data.meta_test_event_code && (
                                                <span className="mt-1 block text-emerald-700 dark:text-emerald-400">
                                                    Saat ini menggunakan Test
                                                    Event Code dari variabel
                                                    lingkungan (.env).
                                                </span>
                                            )}
                                    </p>
                                    {errors.meta_test_event_code && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {errors.meta_test_event_code}
                                        </p>
                                    )}
                                </div>

                                <div className="border-border border-t pt-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <span className="text-muted-foreground text-xs">
                                            Kirim event uji coba{' '}
                                            <code>PageView</code> ke Meta Events
                                            Manager (wajib mengisi Test Event
                                            Code).
                                        </span>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleSendCapiTest}
                                            disabled={isSendingCapiTest}
                                            className="cursor-pointer"
                                        >
                                            <Send className="mr-1.5 h-3.5 w-3.5" />
                                            {isSendingCapiTest
                                                ? 'Mengirim...'
                                                : 'Kirim Event Uji Coba CAPI'}
                                        </Button>
                                    </div>
                                    {capiTestResult && (
                                        <div
                                            className={`mt-3 flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${
                                                capiTestResult.success
                                                    ? 'border border-emerald-300 bg-emerald-100/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                                                    : 'border border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
                                            }`}
                                        >
                                            {capiTestResult.success ? (
                                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                            ) : (
                                                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                                            )}
                                            <span>
                                                {capiTestResult.message}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    <Separator />

                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <Link
                            href="/admin/home-content"
                            className="text-sm font-medium text-[#ED2144] hover:underline dark:text-[#F85A89]"
                        >
                            Kelola Teks Beranda, FAQ &amp; Tautan Footer &rarr;
                        </Link>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={processing}
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
