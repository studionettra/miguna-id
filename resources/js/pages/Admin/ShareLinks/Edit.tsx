import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';
import {
    ShareLinkForm,
    type ShareLinkEditable,
    type ShareLinkFormOptions,
    type ShareLinkOptionItem,
} from './partials/ShareLinkForm';

type Props = {
    shareLink: ShareLinkEditable;
    options: ShareLinkFormOptions;
    selectedTarget: ShareLinkOptionItem | null;
    baseGoUrl: string;
};

export default function ShareLinksEdit({
    shareLink,
    options,
    selectedTarget,
    baseGoUrl,
}: Props) {
    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Link Promosi', href: '/admin/share-links' },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Edit Link Promosi | Admin" />

            <PageHeader
                title="Edit Link Promosi"
                description="Perbarui tujuan, tempat dibagikan, atau akhiran link promosi ini."
            >
                <Link
                    href="/admin/share-links"
                    className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
            </PageHeader>

            <ShareLinkForm
                mode="edit"
                shareLink={shareLink}
                options={options}
                selectedTarget={selectedTarget}
                baseGoUrl={baseGoUrl}
            />
        </AdminLayout>
    );
}
