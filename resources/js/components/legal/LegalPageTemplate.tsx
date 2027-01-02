import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    FileText,
    HelpCircle,
    Info,
    Lock,
    Mail,
    MapPin,
    MessageCircle,
    RefreshCw,
} from 'lucide-react';
import GuestLayout from '@/layouts/GuestLayout';
import type {
    LegalHighlightTone,
    LegalPageContent,
    LegalPageMeta,
    LegalPageSlug,
} from '@/types/legal-content';

const LEGAL_NAV_ITEMS: Array<{
    slug: LegalPageSlug;
    label: string;
    href: string;
}> = [
    { slug: 'terms', label: 'Syarat & Ketentuan', href: '/terms' },
    { slug: 'privacy', label: 'Kebijakan Privasi', href: '/privacy-policy' },
    {
        slug: 'refund',
        label: 'Kebijakan Refund',
        href: '/refund-policy',
    },
];

function BadgeIcon({ slug }: { slug: LegalPageSlug }) {
    if (slug === 'privacy') {
        return <Lock className="h-3.5 w-3.5" />;
    }
    if (slug === 'refund') {
        return <RefreshCw className="h-3.5 w-3.5" />;
    }
    return <FileText className="h-3.5 w-3.5" />;
}

function getHighlightToneClasses(tone: LegalHighlightTone): {
    container: string;
    icon: React.ReactNode;
} {
    if (tone === 'info') {
        return {
            container:
                'border-rose-200/70 bg-rose-50/60 dark:border-rose-900/40 dark:bg-rose-950/20',
            icon: (
                <Info className="h-4 w-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
            ),
        };
    }

    if (tone === 'warning') {
        return {
            container:
                'border-amber-200/80 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/20',
            icon: (
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            ),
        };
    }

    return {
        container:
            'border-zinc-200/70 bg-zinc-50 dark:border-zinc-700/60 dark:bg-zinc-800/60',
        icon: (
            <FileText className="h-4 w-4 shrink-0 text-zinc-600 dark:text-zinc-300" />
        ),
    };
}

function normalizeWhatsAppPhone(raw: string): string {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }
    return digits;
}

export function LegalPageTemplate({
    activeSlug,
    page,
    meta,
    siteName = 'Miguna',
}: {
    activeSlug: LegalPageSlug;
    page: LegalPageContent;
    meta?: LegalPageMeta;
    siteName?: string;
}) {
    const { site_settings } = usePage<any>().props;
    const brandName = site_settings?.site_name || siteName;
    const supportEmail = site_settings?.support_email as string | undefined;
    const contactPhone = site_settings?.contact_phone as string | undefined;
    const storeAddress = site_settings?.address as string | undefined;
    const waDigits = contactPhone ? normalizeWhatsAppPhone(contactPhone) : '';

    return (
        <GuestLayout>
            <Head>
                <title>{meta?.title || page.title}</title>
                <meta
                    name="description"
                    content={meta?.description || page.intro}
                />
            </Head>

            <div className="pt-8 pb-16 sm:pt-10 md:pt-12 md:pb-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-4xl">
                        {/* Navigation Back & Cross-Links */}
                        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <Link
                                href="/"
                                className="inline-flex items-center text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Kembali ke Beranda
                            </Link>

                            <nav
                                aria-label="Navigasi dokumen legal"
                                className="flex flex-wrap gap-1.5"
                            >
                                {LEGAL_NAV_ITEMS.map((item) => {
                                    const isActive = item.slug === activeSlug;
                                    return (
                                        <Link
                                            key={item.slug}
                                            href={item.href}
                                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                                isActive
                                                    ? 'border-[#ED2144] bg-[#ED2144] text-white'
                                                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4] dark:hover:border-white/20 dark:hover:text-[#f4f7f3]'
                                            }`}
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>

                        {/* Header */}
                        <div className="mb-10">
                            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-rose-200/60 bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-[#F85A89]">
                                <BadgeIcon slug={activeSlug} />
                                <span>{page.badge_text}</span>
                            </div>
                            <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl dark:text-zinc-50">
                                {page.title}
                            </h1>
                            <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#a1ae9e]">
                                Terakhir diperbarui: {page.updated_at}.{' '}
                                {page.intro}
                            </p>
                        </div>

                        {/* Quick Table of Contents */}
                        {page.sections.length > 2 && (
                            <div className="mb-6 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-white/10 dark:bg-[#141c13]/80">
                                <p className="mb-2.5 text-xs font-bold tracking-wider text-zinc-500 uppercase dark:text-[#a1ae9e]">
                                    Daftar Isi
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {page.sections.map((section, idx) => (
                                        <a
                                            key={idx}
                                            href={`#pasal-${idx + 1}`}
                                            className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-[#ED2144]/40 hover:text-[#ED2144] dark:border-white/10 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:border-[#F85A89]/40 dark:hover:text-[#F85A89]"
                                        >
                                            {idx + 1}. {section.title}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Content */}
                        <div className="space-y-8 rounded-3xl border border-zinc-200/80 bg-white p-6 leading-relaxed text-zinc-600 shadow-sm sm:p-10 dark:border-white/10 dark:bg-[#141c13] dark:text-[#dce6d4]">
                            {page.sections.map((section, idx) => {
                                const hasHighlight =
                                    Boolean(section.highlight_title?.trim()) ||
                                    Boolean(section.highlight_body?.trim());
                                const toneStyles = getHighlightToneClasses(
                                    section.highlight_tone,
                                );

                                return (
                                    <section
                                        key={idx}
                                        id={`pasal-${idx + 1}`}
                                        className="scroll-mt-24 space-y-3"
                                    >
                                        <h2 className="flex items-center gap-2.5 text-xl font-bold text-zinc-900 dark:text-zinc-100">
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ED2144]/10 text-sm font-bold text-[#ED2144] dark:bg-[#ED2144]/20 dark:text-[#F85A89]">
                                                {idx + 1}
                                            </span>
                                            <span>{section.title}</span>
                                        </h2>

                                        <div
                                            className="legal-content text-sm sm:text-base"
                                            dangerouslySetInnerHTML={{
                                                __html: section.body,
                                            }}
                                        />

                                        {hasHighlight && (
                                            <div
                                                className={`space-y-2 rounded-2xl border p-4 text-sm ${toneStyles.container}`}
                                            >
                                                {section.highlight_title && (
                                                    <p className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
                                                        {toneStyles.icon}
                                                        <span>
                                                            {
                                                                section.highlight_title
                                                            }
                                                        </span>
                                                    </p>
                                                )}
                                                {section.highlight_body && (
                                                    <div
                                                        className="legal-content text-xs text-zinc-600 sm:text-sm dark:text-zinc-300"
                                                        dangerouslySetInnerHTML={{
                                                            __html: section.highlight_body,
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        )}
                                    </section>
                                );
                            })}

                            {/* Official Contact & Action Footer */}
                            <div className="space-y-5 border-t border-zinc-200 pt-6 dark:border-white/10">
                                <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50/70 p-4 dark:border-white/10 dark:bg-[#1e281d]">
                                    <p className="mb-2 text-xs font-bold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                                        Kontak Resmi {brandName}
                                    </p>
                                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-zinc-600 sm:text-sm dark:text-zinc-300">
                                        {supportEmail && (
                                            <a
                                                href={`mailto:${supportEmail}`}
                                                className="inline-flex items-center gap-1.5 font-medium text-zinc-800 hover:text-[#ED2144] dark:text-zinc-200 dark:hover:text-[#F85A89]"
                                            >
                                                <Mail className="h-4 w-4 text-[#ED2144] dark:text-[#F85A89]" />
                                                <span>{supportEmail}</span>
                                            </a>
                                        )}
                                        {contactPhone && waDigits && (
                                            <a
                                                href={`https://wa.me/${waDigits}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 font-medium text-zinc-800 hover:text-[#ED2144] dark:text-zinc-200 dark:hover:text-[#F85A89]"
                                            >
                                                <MessageCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                                <span>
                                                    WhatsApp: {contactPhone}
                                                </span>
                                            </a>
                                        )}
                                        {storeAddress && (
                                            <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                                <MapPin className="h-4 w-4 shrink-0 text-zinc-400" />
                                                <span>{storeAddress}</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                                    <div className="flex items-center gap-2.5">
                                        <HelpCircle className="h-5 w-5 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                                        <span className="text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
                                            Ingin cek status pesanan atau lanjut
                                            belanja?
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <Link
                                            href="/track-order"
                                            className="inline-flex items-center justify-center rounded-full border border-zinc-300 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 sm:text-sm dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]"
                                        >
                                            Lacak Pesanan
                                        </Link>
                                        <Link
                                            href="/products"
                                            className="inline-flex items-center justify-center rounded-full bg-zinc-900 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 sm:text-sm dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                                        >
                                            Lihat Katalog Produk
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style
                dangerouslySetInnerHTML={{
                    __html: `
                .legal-content { overflow-wrap: break-word; }
                .legal-content p + p { margin-top: 0.75rem; }
                .legal-content ul { list-style-type: disc; padding-left: 1.35rem; margin-top: 0.65rem; margin-bottom: 0.65rem; }
                .legal-content ol { list-style-type: decimal; padding-left: 1.35rem; margin-top: 0.65rem; margin-bottom: 0.65rem; }
                .legal-content li + li { margin-top: 0.4rem; }
                .legal-content a { color: #ED2144; text-decoration: underline; text-underline-offset: 3px; overflow-wrap: anywhere; }
                .dark .legal-content a { color: #F85A89; }
                .legal-content pre { overflow-x: auto; }
                .legal-content table { display: block; width: 100%; overflow-x: auto; }
                .legal-content code { background: rgba(113, 113, 122, 0.14); padding: 0.12rem 0.38rem; border-radius: 0.3rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.875em; }
                .legal-content strong { font-weight: 600; color: #18181b; }
                .dark .legal-content strong { color: #f4f4f5; }
                .legal-content blockquote { border-left: 3px solid #e4e4e7; padding-left: 0.9rem; margin: 0.75rem 0; color: #71717a; }
                .dark .legal-content blockquote { border-left-color: #3f3f46; color: #a1a1aa; }
            `,
                }}
            />
        </GuestLayout>
    );
}
