import { createInertiaApp, router } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { WishlistProvider } from '@/components/wishlist-provider';
import { initializeTheme } from '@/hooks/use-appearance';
import { initGtmTracking, trackGtmPageView } from '@/lib/analytics';
import { initMetaPixel, trackMetaPageView } from '@/lib/meta-pixel';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import React from 'react';

class ErrorBoundary extends React.Component<any, any> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }
    static getDerivedStateFromError(error: any) {
        return { hasError: true };
    }
    componentDidCatch(error: any, errorInfo: any) {
        this.setState({ error, errorInfo });
    }
    render() {
        if (this.state.hasError) {
            return (
                <div
                    style={{
                        padding: '20px',
                        color: 'red',
                        background: 'white',
                        zIndex: 9999,
                        position: 'relative',
                    }}
                >
                    <h1>React Error Boundary:</h1>
                    <pre style={{ whiteSpace: 'pre-wrap' }}>
                        {this.state.error && this.state.error.toString()}
                    </pre>
                    <pre style={{ whiteSpace: 'pre-wrap' }}>
                        {this.state.errorInfo &&
                            this.state.errorInfo.componentStack}
                    </pre>
                </div>
            );
        }
        return this.props.children;
    }
}

const defaultAppName = import.meta.env.VITE_APP_NAME || 'Miguna';
const TITLEBAR_SEPARATORS = ['|', '-', '—', '•'];

void createInertiaApp({
    title: (title, page) => {
        const siteSettings = (
            page?.props as
                | {
                      site_settings?: {
                          site_name?: string | null;
                          titlebar_brand?: string | null;
                          titlebar_separator?: string | null;
                      };
                  }
                | undefined
        )?.site_settings;

        const siteName = siteSettings?.site_name?.trim() || '';
        const brand =
            siteSettings?.titlebar_brand?.trim() || siteName || defaultAppName;
        const separator = siteSettings?.titlebar_separator?.trim() || '|';
        const cleanTitle = title?.trim() || '';

        if (!cleanTitle || cleanTitle === brand) {
            return brand;
        }

        const knownBrands = [brand, siteName].filter(Boolean);
        const alreadyHasSuffix = knownBrands.some((candidateBrand) =>
            TITLEBAR_SEPARATORS.some((candidateSep) =>
                cleanTitle.endsWith(` ${candidateSep} ${candidateBrand}`),
            ),
        );

        if (alreadyHasSuffix) {
            return cleanTitle;
        }

        return `${cleanTitle} ${separator} ${brand}`;
    },
    layout: (name) => {
        if (name.startsWith('auth/')) {
            return AuthLayout;
        }
        if (name.startsWith('settings/')) {
            return [AppLayout, SettingsLayout];
        }
        if (name === 'dashboard' || name.startsWith('Member/')) {
            return AppLayout;
        }
        return undefined;
    },
    strictMode: true,
    withApp(app, { page }) {
        const initialUserId =
            (
                page?.props as
                    | { auth?: { user?: { id?: number | null } | null } }
                    | undefined
            )?.auth?.user?.id ?? null;

        return (
            <ErrorBoundary>
                <TooltipProvider delayDuration={0}>
                    <WishlistProvider initialUserId={initialUserId}>
                        {app}
                        <Toaster />
                    </WishlistProvider>
                </TooltipProvider>
            </ErrorBoundary>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();

if (typeof window !== 'undefined') {
    initMetaPixel();
    initGtmTracking();

    window.addEventListener('cookie_consent_accepted', () => {
        initMetaPixel();
    });

    router.on('navigate', (event) => {
        const siteSettings = (
            event.detail.page?.props as
                | {
                      site_settings?: {
                          meta_pixel_id?: string | null;
                          gtm_id?: string | null;
                      };
                  }
                | undefined
        )?.site_settings;

        const pixelId = siteSettings?.meta_pixel_id;
        const gtmId = siteSettings?.gtm_id;

        if (pixelId !== undefined) {
            window.__MIGUNA_META_PIXEL_ID__ = pixelId || '';
        }

        if (gtmId !== undefined) {
            window.__MIGUNA_GTM_ID__ = gtmId || '';
        }

        trackMetaPageView(pixelId);
        trackGtmPageView(gtmId);
    });
}
