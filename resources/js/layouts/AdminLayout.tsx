import { setLayoutProps } from '@inertiajs/react';
import { useEffect } from 'react';
import { toUrl } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

export default function AdminLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    const breadcrumbKey = breadcrumbs
        .map((item) => `${item.title}:${toUrl(item.href)}`)
        .join('|');

    useEffect(() => {
        setLayoutProps({ breadcrumbs });
    }, [breadcrumbKey]);

    // The global persistent layout in app.tsx wraps Admin/* pages in AdminSidebarLayout.
    // Returning children here avoids remounting the sidebar on navigation.
    return <>{children}</>;
}
