declare global {
    interface Window {
        __MIGUNA_GTM_ID__?: string;
        dataLayer?: Array<Record<string, unknown>>;
        gtag?: (...args: unknown[]) => void;
    }
}

let lastGtmTrackedUrl: string | null = null;

const SENSITIVE_TELEMETRY_PREFIXES = [
    '/reset-password',
    '/forgot-password',
    '/two-factor-challenge',
    '/email/verify',
    '/user/confirm-password',
    '/admin',
    '/settings',
    '/member',
];

export function isSensitiveTelemetryPath(
    pathname: string,
    search?: string,
): boolean {
    if (/^\/checkout\/[^/]+\/status\/.+/.test(pathname)) {
        return true;
    }

    if (/^\/checkout\/[^/]+\/status\/?$/.test(pathname)) {
        const queryString =
            search ??
            (typeof window !== 'undefined' ? window.location.search : '');
        if (queryString) {
            const token = new URLSearchParams(queryString).get('token');
            if (token && token.trim() !== '') {
                return true;
            }
        }

        return false;
    }

    return SENSITIVE_TELEMETRY_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
}

export function getConfiguredGtmId(explicitId?: string | null): string {
    const candidate =
        explicitId ??
        (typeof window !== 'undefined' ? window.__MIGUNA_GTM_ID__ : '');

    return typeof candidate === 'string' ? candidate.trim() : '';
}

export function initGtmTracking(gtmId?: string | null): void {
    if (typeof window === 'undefined') {
        return;
    }

    if (isSensitiveTelemetryPath(window.location.pathname)) {
        return;
    }

    const cleanId = getConfiguredGtmId(gtmId);
    if (!cleanId) {
        return;
    }

    lastGtmTrackedUrl = window.location.href;
}

export function pushDataLayerEvent(payload: Record<string, unknown>): void {
    if (typeof window === 'undefined') {
        return;
    }

    if (isSensitiveTelemetryPath(window.location.pathname)) {
        return;
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
}

export function trackGtmPageView(gtmId?: string | null): void {
    if (typeof window === 'undefined') {
        return;
    }

    if (isSensitiveTelemetryPath(window.location.pathname)) {
        return;
    }

    const cleanId = getConfiguredGtmId(gtmId);
    if (!cleanId) {
        return;
    }

    const currentUrl = `${window.location.origin}${window.location.pathname}`;
    if (lastGtmTrackedUrl === null) {
        lastGtmTrackedUrl = currentUrl;
        return;
    }

    if (lastGtmTrackedUrl === currentUrl) {
        return;
    }

    lastGtmTrackedUrl = currentUrl;

    pushDataLayerEvent({
        event: 'page_view',
        page_location: currentUrl,
        page_path: window.location.pathname,
        page_title: typeof document !== 'undefined' ? document.title : '',
    });
}
