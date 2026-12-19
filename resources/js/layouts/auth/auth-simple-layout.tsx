import { Link, usePage } from '@inertiajs/react';
import BrandLogo from '@/components/brand-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { site_settings } = usePage<{
        site_settings?: {
            site_name?: string | null;
            logo_url?: string | null;
        };
    }>().props;
    const siteName = site_settings?.site_name || 'Miguna';

    return (
        <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-zinc-50 px-4 py-12 selection:bg-[#ED2144]/15 selection:text-[#ED2144] sm:px-6 lg:px-8 dark:bg-gradient-to-br dark:from-[#081007] dark:via-[#141c13] dark:to-[#1e281d] dark:selection:bg-[#ED2144]/30 dark:selection:text-rose-200">
            {/* Ambient Background Glows */}
            <div className="pointer-events-none absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-[#ED2144]/15 blur-[120px] dark:bg-[#ED2144]/20" />
            <div className="pointer-events-none absolute right-[-10%] bottom-[-10%] h-[40%] w-[40%] rounded-full bg-[#F85A89]/15 blur-[120px] dark:bg-[#F85A89]/20" />

            <div className="relative z-10 w-full max-w-[440px]">
                <div className="glass-effect rounded-3xl border border-zinc-200/60 p-8 sm:p-10 dark:border-white/10">
                    <div className="mb-8 flex flex-col items-center gap-6">
                        <Link
                            href={home()}
                            className="group flex flex-col items-center gap-4 font-medium"
                        >
                            <div className="flex items-center justify-center rounded-2xl border border-zinc-100 bg-white px-4 py-3 shadow-sm transition-transform duration-300 group-hover:scale-105 dark:border-zinc-800 dark:bg-[#313A2E]">
                                <BrandLogo
                                    logoUrl={site_settings?.logo_url}
                                    siteName={siteName}
                                    className="h-8 w-auto"
                                />
                            </div>
                            <span className="sr-only">{title}</span>
                        </Link>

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
