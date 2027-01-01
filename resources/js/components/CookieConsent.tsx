import { Link, usePage } from '@inertiajs/react';
import { Cookie } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    COOKIE_CONSENT_STORAGE_KEY,
    grantMetaPixelConsent,
    revokeMetaPixelConsent,
} from '@/lib/meta-pixel';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

const DEFAULT_COOKIE_CONSENT = {
    title: 'Pemberitahuan Cookie',
    description:
        'Kami menggunakan cookie agar keranjang belanja dan akun Anda berjalan lancar. Cookie analitik dan iklan hanya aktif jika Anda menyetujuinya.',
    accept_label: 'Terima Semua',
    decline_label: 'Tolak',
};

type CookieConsentProps = {
    hideMobileBottomNav?: boolean;
    hasCustomMobileBottomBar?: boolean;
    onVisibilityChange?: (visible: boolean) => void;
};

export function CookieConsent({
    hideMobileBottomNav = false,
    hasCustomMobileBottomBar = false,
    onVisibilityChange,
}: CookieConsentProps) {
    const { props } = usePage<{
        site_settings?: {
            cookie_consent?: Partial<typeof DEFAULT_COOKIE_CONSENT> | null;
        };
    }>();
    const [showConsent, setShowConsent] = useState(false);

    const cookieCopy = {
        title:
            props.site_settings?.cookie_consent?.title?.trim() ||
            DEFAULT_COOKIE_CONSENT.title,
        description:
            props.site_settings?.cookie_consent?.description?.trim() ||
            DEFAULT_COOKIE_CONSENT.description,
        accept_label:
            props.site_settings?.cookie_consent?.accept_label?.trim() ||
            DEFAULT_COOKIE_CONSENT.accept_label,
        decline_label:
            props.site_settings?.cookie_consent?.decline_label?.trim() ||
            DEFAULT_COOKIE_CONSENT.decline_label,
    };

    useEffect(() => {
        const consent = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
        if (!consent) {
            setShowConsent(true);
        } else if (consent === 'accepted') {
            window.dispatchEvent(new Event('cookie_consent_accepted'));
        }

        const handleOpenConsent = () => {
            setShowConsent(true);
        };

        window.addEventListener('open_cookie_consent', handleOpenConsent);

        return () => {
            window.removeEventListener(
                'open_cookie_consent',
                handleOpenConsent,
            );
        };
    }, []);

    useEffect(() => {
        onVisibilityChange?.(showConsent);
    }, [showConsent, onVisibilityChange]);

    useEffect(() => {
        return () => {
            onVisibilityChange?.(false);
        };
    }, [onVisibilityChange]);

    const handleAccept = () => {
        localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'accepted');
        setShowConsent(false);

        if (typeof window !== 'undefined') {
            grantMetaPixelConsent();

            if (typeof window.gtag === 'function') {
                window.gtag('consent', 'update', {
                    ad_storage: 'granted',
                    ad_user_data: 'granted',
                    ad_personalization: 'granted',
                    analytics_storage: 'granted',
                });
            }

            if (Array.isArray(window.dataLayer)) {
                window.dataLayer.push({
                    event: 'cookie_consent_update',
                    consent: 'granted',
                });
            }

            window.dispatchEvent(new Event('cookie_consent_accepted'));
        }
    };

    const handleDecline = () => {
        localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'declined');
        setShowConsent(false);

        if (typeof window !== 'undefined') {
            revokeMetaPixelConsent();

            if (typeof window.gtag === 'function') {
                window.gtag('consent', 'update', {
                    ad_storage: 'denied',
                    ad_user_data: 'denied',
                    ad_personalization: 'denied',
                    analytics_storage: 'denied',
                });
            }

            if (Array.isArray(window.dataLayer)) {
                window.dataLayer.push({
                    event: 'cookie_consent_update',
                    consent: 'denied',
                });
            }

            window.dispatchEvent(new Event('cookie_consent_declined'));
        }
    };

    if (!showConsent) return null;

    const bottomPositionClass = hasCustomMobileBottomBar
        ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6'
        : !hideMobileBottomNav
          ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom))] md:bottom-6';

    return (
        <aside
            aria-label={cookieCopy.title}
            className={cn(
                'animate-in fade-in slide-in-from-bottom-4 fixed inset-x-3 z-50 mx-auto max-w-[460px] duration-300 motion-reduce:animate-none sm:inset-x-4 md:inset-x-auto md:left-6 md:mx-0 md:w-[400px] lg:w-[424px]',
                bottomPositionClass,
            )}
        >
            <div className="rounded-2xl border border-zinc-200/90 bg-white/95 p-4 text-zinc-900 shadow-[0_20px_50px_-12px_rgba(49,58,46,0.16),0_2px_10px_-2px_rgba(49,58,46,0.06)] ring-1 ring-black/[0.03] backdrop-blur-xl sm:p-5 dark:border-[#253023] dark:bg-[#141c13]/95 dark:text-[#f4f7f3] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] dark:ring-white/[0.06]">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-rose-200/80 bg-rose-50 text-[#ED2144] dark:border-[#F85A89]/25 dark:bg-[#ED2144]/15 dark:text-[#F85A89]"
                        >
                            <Cookie className="h-4 w-4" strokeWidth={1.85} />
                        </span>
                        <h2 className="truncate text-sm font-bold tracking-tight text-[#313A2E] dark:text-[#f4f7f3]">
                            {cookieCopy.title}
                        </h2>
                    </div>

                    <Link
                        href="/privacy-policy"
                        className="shrink-0 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-[#313A2E] dark:border-[#253023] dark:bg-[#1e281d] dark:text-[#a1ae9e] dark:hover:border-[#344531] dark:hover:text-[#f4f7f3]"
                    >
                        Kebijakan Privasi
                    </Link>
                </div>

                <p className="no-scrollbar mt-3 max-h-[30dvh] overflow-y-auto text-[13px] leading-[1.6] whitespace-pre-line text-zinc-600 dark:text-[#a1ae9e]">
                    {cookieCopy.description}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-zinc-100 pt-3.5 min-[360px]:grid-cols-2 dark:border-[#253023]/80">
                    <Button
                        type="button"
                        variant="outline"
                        className="h-10 w-full rounded-xl border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 shadow-none transition-all hover:border-zinc-300 hover:bg-zinc-50 hover:text-[#313A2E] active:scale-[0.98] sm:h-9 sm:text-[13px] dark:border-[#253023] dark:bg-[#1e281d] dark:text-[#f4f7f3] dark:hover:border-[#344531] dark:hover:bg-[#273425] dark:hover:text-white"
                        onClick={handleDecline}
                    >
                        {cookieCopy.decline_label}
                    </Button>
                    <Button
                        type="button"
                        variant="default"
                        className="h-10 w-full rounded-xl bg-[#ED2144] px-3.5 text-xs font-semibold text-white shadow-sm shadow-[#ED2144]/20 transition-all hover:bg-[#d4193b] focus-visible:ring-[#ED2144] active:scale-[0.98] sm:h-9 sm:text-[13px] dark:bg-[#ED2144] dark:text-white dark:hover:bg-[#d4193b]"
                        onClick={handleAccept}
                    >
                        {cookieCopy.accept_label}
                    </Button>
                </div>
            </div>
        </aside>
    );
}
