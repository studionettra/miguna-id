import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';
import {
    ShareLinkForm,
    type ShareLinkFormOptions,
    type ShareLinkOptionItem,
} from './partials/ShareLinkForm';

type Props = {
    options: ShareLinkFormOptions;
    prefill: {
        target_type: string;
        target_id: number | null;
    } | null;
    selectedTarget: ShareLinkOptionItem | null;
    baseGoUrl: string;
};

export default function ShareLinksCreate({
    options,
    prefill,
    selectedTarget,
    baseGoUrl,
}: Props) {
    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Link Promosi', href: '/admin/share-links' },
        { title: 'Buat Link', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Link Promosi | Admin" />

            <PageHeader
                title="Buat Link Promosi"
                description="Pilih halaman dan tempat membagikannya agar klik dan penjualannya tercatat."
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
                mode="create"
                options={options}
                prefill={prefill}
                selectedTarget={selectedTarget}
                baseGoUrl={baseGoUrl}
            />
        </AdminLayout>
    );
}
