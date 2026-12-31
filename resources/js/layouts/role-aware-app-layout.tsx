import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AdminSidebarLayout from '@/layouts/admin/admin-sidebar-layout';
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
    const isStaff = Boolean(auth?.user?.role && auth.user.role !== 'member');

    if (isStaff) {
        const adminBreadcrumbs = breadcrumbs.map((crumb, index) =>
            index === 0 && crumb.title === 'Dashboard Member'
                ? { title: 'Dashboard Admin', href: admin.dashboard() }
                : crumb,
        );

        return (
            <AdminSidebarLayout breadcrumbs={adminBreadcrumbs}>
                {children}
            </AdminSidebarLayout>
        );
    }

    return <AppLayout breadcrumbs={breadcrumbs}>{children}</AppLayout>;
}
