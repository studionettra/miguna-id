import { setLayoutProps } from '@inertiajs/react';
import { useEffect } from 'react';
import { toUrl } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

export default function MemberLayout({
    breadcrumbs,
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    const breadcrumbKey = breadcrumbs
        ?.map((item) => `${item.title}:${toUrl(item.href)}`)
        .join('|');

    useEffect(() => {
        if (breadcrumbs && breadcrumbs.length > 0) {
            setLayoutProps({ breadcrumbs });
        }
    }, [breadcrumbKey]);

    // Note: The global layout from app.tsx automatically wraps pages in AppLayout.
    // Returning just children here prevents the double-sidebar/double-layout issue.
    return <>{children}</>;
}
