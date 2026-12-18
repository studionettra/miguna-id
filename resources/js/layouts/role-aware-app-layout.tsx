import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import AppLayout from '@/layouts/app-layout';
import admin from '@/routes/admin';
import type { Auth, BreadcrumbItem } from '@/types';

export default function RoleAwareAppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    const { auth } = usePage<{ auth?: Auth }>().props;
    const isAdmin = auth?.user?.role === 'admin';

    if (isAdmin) {
        const adminBreadcrumbs = breadcrumbs.map((crumb, index) =>
            index === 0 && crumb.title === 'Dasbor Member'
                ? { title: 'Dasbor Admin', href: admin.dashboard() }
                : crumb,
        );

        return (
            <AdminLayout breadcrumbs={adminBreadcrumbs}>{children}</AdminLayout>
        );
    }

    return <AppLayout breadcrumbs={breadcrumbs}>{children}</AppLayout>;
}
