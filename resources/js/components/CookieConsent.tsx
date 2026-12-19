import { usePage } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { COOKIE_CONSENT_STORAGE_KEY } from '@/lib/meta-pixel';

const DEFAULT_COOKIE_CONSENT = {
    title: 'Pemberitahuan Cookie',
    description:
        'Kami menggunakan cookie esensial untuk fungsi keranjang belanja, keamanan, dan sesi akun. Cookie analitik (Google Tag Manager) serta cookie pemasaran pihak ketiga (termasuk _fbp/_fbc dari Meta Pixel) hanya diaktifkan apabila Anda menyetujuinya.',
    accept_label: 'Terima Semua',
    decline_label: 'Tolak',
};

export function CookieConsent() {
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

    const handleAccept = () => {
        localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'accepted');
        setShowConsent(false);

        if (typeof window !== 'undefined') {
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

    return (
        <div className="pb-safe fixed right-0 bottom-0 left-0 z-50 p-4 sm:p-6">
            <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-white shadow-2xl md:flex-row dark:border-white/15 dark:bg-[#141c13]">
                <div className="flex-1 text-sm text-zinc-300 md:text-base">
                    <h3 className="mb-2 text-lg font-semibold text-white">
                        {cookieCopy.title}
                    </h3>
                    <p className="whitespace-pre-line">
                        {cookieCopy.description}
                    </p>
                </div>
                <div className="mt-4 flex w-full shrink-0 flex-row gap-3 md:mt-0 md:w-auto md:flex-col lg:flex-row">
                    <Button
                        variant="outline"
                        className="flex-1 border-zinc-600 bg-transparent text-zinc-100 hover:bg-zinc-800 hover:text-white md:flex-none"
                        onClick={handleDecline}
                    >
                        {cookieCopy.decline_label}
                    </Button>
                    <Button
                        variant="default"
                        className="flex-1 bg-[#ED2144] text-white hover:bg-[#d4193b] md:flex-none"
                        onClick={handleAccept}
                    >
                        {cookieCopy.accept_label}
                    </Button>
                </div>
            </div>
        </div>
    );
}
