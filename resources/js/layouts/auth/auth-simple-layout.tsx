import { Link } from '@inertiajs/react';
import BrandLogo from '@/components/brand-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-[100dvh] flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-zinc-50 dark:bg-zinc-950 selection:bg-[#ED2144]/15 selection:text-[#ED2144] dark:selection:bg-[#ED2144]/30 dark:selection:text-rose-200 overflow-hidden">
            
            {/* Ambient Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[#ED2144]/15 dark:bg-[#ED2144]/20 blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#F85A89]/15 dark:bg-[#F85A89]/20 blur-[120px] pointer-events-none" />

            <div className="relative w-full max-w-[440px] z-10">
                <div className="glass-effect rounded-3xl p-8 sm:p-10 border border-zinc-200/60 dark:border-zinc-800/60">
                    <div className="flex flex-col items-center gap-6 mb-8">
                        <Link
                            href={home()}
                            className="flex flex-col items-center gap-4 font-medium group"
                        >
                            <div className="flex items-center justify-center px-4 py-3 rounded-2xl bg-white dark:bg-[#313A2E] shadow-sm border border-zinc-100 dark:border-zinc-800 transition-transform duration-300 group-hover:scale-105">
                                <BrandLogo className="h-8 w-auto" />
                            </div>
                            <span className="sr-only">{title}</span>
                        </Link>

                        <div className="space-y-1.5 text-center">
                            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{title}</h1>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                {description}
                            </p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
            
            {/* Footer Links */}
            <div className="mt-8 text-center text-sm text-zinc-500 z-10">
                &copy; {new Date().getFullYear()} Miguna. All rights reserved.
            </div>
        </div>
    );
}
