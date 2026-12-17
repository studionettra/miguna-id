declare global {
    interface Window {
        __MIGUNA_GTM_ID__?: string;
        dataLayer?: Array<Record<string, unknown>>;
        gtag?: (...args: unknown[]) => void;
    }
}

let lastGtmTrackedUrl: string | null = null;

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

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
}

export function trackGtmPageView(gtmId?: string | null): void {
    if (typeof window === 'undefined') {
        return;
    }

    const cleanId = getConfiguredGtmId(gtmId);
    if (!cleanId) {
        return;
    }

    const currentUrl = window.location.href;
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
        page_path: window.location.pathname + window.location.search,
        page_title: typeof document !== 'undefined' ? document.title : '',
    });
}
