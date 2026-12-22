import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '@/components/brand-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { site_settings, is_maintenance_mode } = usePage<{
        site_settings?: {
            site_name?: string | null;
            logo_url?: string | null;
        };
        is_maintenance_mode?: boolean;
    }>().props;
    const siteName = site_settings?.site_name || 'Miguna';
    const isMaintenanceMode = Boolean(is_maintenance_mode);
    const backToHomeClassName =
        'group inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/80 px-3.5 py-2 text-sm font-medium text-zinc-600 shadow-2xs backdrop-blur-sm transition-colors hover:border-zinc-300 hover:bg-white hover:text-zinc-900 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/10 dark:hover:text-zinc-50';
    const logoLinkClassName =
        'group flex flex-col items-center gap-4 font-medium';
    const logoContent = (
        <>
            <div className="flex items-center justify-center rounded-2xl border border-zinc-100 bg-white px-4 py-3 shadow-sm transition-transform duration-300 group-hover:scale-105 dark:border-zinc-800 dark:bg-[#313A2E]">
                <BrandLogo
                    logoUrl={site_settings?.logo_url}
                    siteName={siteName}
                    className="h-8 w-auto"
                />
            </div>
            <span className="sr-only">{title}</span>
        </>
    );

    return (
        <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-zinc-50 px-4 py-12 selection:bg-[#ED2144]/15 selection:text-[#ED2144] sm:px-6 lg:px-8 dark:bg-gradient-to-br dark:from-[#081007] dark:via-[#141c13] dark:to-[#1e281d] dark:selection:bg-[#ED2144]/30 dark:selection:text-rose-200">
            {/* Ambient Background Glows */}
            <div className="pointer-events-none absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-[#ED2144]/15 blur-[120px] dark:bg-[#ED2144]/20" />
            <div className="pointer-events-none absolute right-[-10%] bottom-[-10%] h-[40%] w-[40%] rounded-full bg-[#F85A89]/15 blur-[120px] dark:bg-[#F85A89]/20" />

            <div className="relative z-10 w-full max-w-[440px]">
                <div className="mb-4 flex items-center justify-start">
                    {isMaintenanceMode ? (
                        <a
                            href={home.url()}
                            className={backToHomeClassName}
                            data-test="back-to-home-link"
                        >
                            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                            <span>Kembali ke Beranda</span>
                        </a>
                    ) : (
                        <Link
                            href={home()}
                            className={backToHomeClassName}
                            data-test="back-to-home-link"
                        >
                            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                            <span>Kembali ke Beranda</span>
                        </Link>
                    )}
                </div>

                <div className="glass-effect rounded-3xl border border-zinc-200/60 p-8 sm:p-10 dark:border-white/10">
                    <div className="mb-8 flex flex-col items-center gap-6">
                        {isMaintenanceMode ? (
                            <a href={home.url()} className={logoLinkClassName}>
                                {logoContent}
                            </a>
                        ) : (
                            <Link href={home()} className={logoLinkClassName}>
                                {logoContent}
                            </Link>
                        )}

                        <div className="space-y-1.5 text-center">
                            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                                {title}
                            </h1>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                {description}
                            </p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>

            {/* Footer Links */}
            <div className="z-10 mt-8 text-center text-sm text-zinc-500">
                &copy; {new Date().getFullYear()} {siteName}. Hak cipta
                dilindungi undang-undang.
            </div>
        </div>
    );
}
