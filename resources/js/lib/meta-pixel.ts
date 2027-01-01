import { isSensitiveTelemetryPath } from '@/lib/analytics';

export const COOKIE_CONSENT_STORAGE_KEY = 'cookie_consent';

declare global {
    interface Window {
        fbq?: ((...args: unknown[]) => void) & {
            callMethod?: (...args: unknown[]) => void;
            queue?: unknown[];
            loaded?: boolean;
            version?: string;
            push?: (...args: unknown[]) => void;
        };
        _fbq?: unknown;
        __MIGUNA_META_PIXEL_ID__?: string;
        dataLayer?: Array<Record<string, unknown>>;
        gtag?: (...args: unknown[]) => void;
    }
}

let initializedPixelId: string | null = null;
let lastTrackedUrl: string | null = null;

export function hasCookieConsent(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    try {
        return (
            window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) ===
            'accepted'
        );
    } catch {
        return false;
    }
}

export function getConfiguredMetaPixelId(explicitId?: string | null): string {
    const candidate =
        explicitId ??
        (typeof window !== 'undefined' ? window.__MIGUNA_META_PIXEL_ID__ : '');

    return typeof candidate === 'string' ? candidate.trim() : '';
}

function ensureFbqStub(): void {
    if (typeof window === 'undefined' || window.fbq) {
        return;
    }

    const fbqFn: NonNullable<Window['fbq']> = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
            fbqFn.callMethod(...args);
        } else {
            fbqFn.queue?.push(args);
        }
    };

    if (!window._fbq) {
        window._fbq = fbqFn;
    }

    fbqFn.push = fbqFn;
    fbqFn.loaded = true;
    fbqFn.version = '2.0';
    fbqFn.queue = [];
    window.fbq = fbqFn;
}

function loadMetaPixelScript(): void {
    if (typeof document === 'undefined') {
        return;
    }

    if (document.getElementById('miguna-meta-pixel-script')) {
        return;
    }

    const script = document.createElement('script');
    script.id = 'miguna-meta-pixel-script';
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript?.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
    } else {
        document.head.appendChild(script);
    }
}

export function initMetaPixel(pixelId?: string | null): void {
    if (
        typeof window === 'undefined' ||
        !hasCookieConsent() ||
        isSensitiveTelemetryPath(window.location.pathname)
    ) {
        return;
    }

    const cleanId = getConfiguredMetaPixelId(pixelId);
    if (!cleanId) {
        return;
    }

    if (initializedPixelId === cleanId) {
        return;
    }

    ensureFbqStub();
    loadMetaPixelScript();

    window.fbq?.('init', cleanId);
    initializedPixelId = cleanId;

    const currentUrl = window.location.href;
    lastTrackedUrl = currentUrl;
    window.fbq?.('track', 'PageView');
}

export function trackMetaPageView(pixelId?: string | null): void {
    if (
        typeof window === 'undefined' ||
        !hasCookieConsent() ||
        isSensitiveTelemetryPath(window.location.pathname)
    ) {
        return;
    }

    const cleanId = getConfiguredMetaPixelId(pixelId);
    if (!cleanId) {
        return;
    }

    if (initializedPixelId !== cleanId) {
        initMetaPixel(cleanId);
        return;
    }

    const currentUrl = window.location.href;
    if (lastTrackedUrl === currentUrl) {
        return;
    }

    lastTrackedUrl = currentUrl;
    window.fbq?.('track', 'PageView');
}

export function grantMetaPixelConsent(): void {
    if (typeof window === 'undefined' || typeof window.fbq !== 'function') {
        return;
    }

    window.fbq('consent', 'grant');
}

export function revokeMetaPixelConsent(): void {
    if (typeof window === 'undefined' || typeof window.fbq !== 'function') {
        return;
    }

    window.fbq('consent', 'revoke');
}

export function trackMetaEvent(
    eventName: string,
    params?: Record<string, unknown>,
    eventId?: string,
    options?: { allowAfterRedirect?: boolean },
): void {
    if (typeof window === 'undefined' || !hasCookieConsent()) {
        return;
    }

    if (options?.allowAfterRedirect) {
        if (!initializedPixelId || typeof window.fbq !== 'function') {
            return;
        }
    } else {
        if (isSensitiveTelemetryPath(window.location.pathname)) {
            return;
        }

        if (!initializedPixelId) {
            initMetaPixel();
        }

        if (typeof window.fbq !== 'function') {
            return;
        }
    }

    if (eventId) {
        window.fbq('track', eventName, params ?? {}, { eventID: eventId });
    } else {
        window.fbq('track', eventName, params ?? {});
    }
}
