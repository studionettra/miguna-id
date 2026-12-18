import { Head } from '@inertiajs/react';
import {
    ExternalLink,
    FileText,
    Lock,
    RefreshCw,
    type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { AdminTabBar, type AdminTabItem } from '@/components/admin-tab-bar';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';
import type {
    AllLegalPagesPayload,
    LegalHighlightTone,
    LegalPageSlug,
} from '@/types/legal-content';
import { LegalPageForm } from './partials/LegalPageForm';

type Props = {
    pages: AllLegalPagesPayload;
    defaults: AllLegalPagesPayload;
    placeholders: Record<string, string>;
    highlightTones: LegalHighlightTone[];
};

type LegalTabConfig = AdminTabItem<LegalPageSlug> & {
    publicUrl: string;
    icon: LucideIcon;
};

const TABS: LegalTabConfig[] = [
    {
        key: 'terms',
        label: 'Syarat & Ketentuan',
        publicUrl: '/terms',
        icon: FileText,
    },
    {
        key: 'privacy',
        label: 'Kebijakan Privasi',
        publicUrl: '/privacy-policy',
        icon: Lock,
    },
    {
        key: 'refund',
        label: 'Kebijakan Pengembalian Dana',
        publicUrl: '/refund-policy',
        icon: RefreshCw,
    },
];

export default function LegalPagesIndex({
    pages,
    defaults,
    placeholders,
    highlightTones,
}: Props) {
    const [activeTab, setActiveTab] = useState<LegalPageSlug>('terms');

    const activeTabConfig = TABS.find((t) => t.key === activeTab) ?? TABS[0];

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Halaman Legal', href: '/admin/legal-pages' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Kelola Halaman Legal | Admin" />

            <PageHeader
                title="Halaman Publik Legal"
                description="Kelola isi naskah, tanggal pembaruan, dan metadata SEO untuk Syarat & Ketentuan, Kebijakan Privasi, dan Kebijakan Pengembalian Dana."
            >
                <Button variant="outline" asChild>
                    <a
                        href={activeTabConfig.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <ExternalLink className="size-4" />
                        Lihat {activeTabConfig.label}
                    </a>
                </Button>
            </PageHeader>

            <AdminTabBar
                tabs={TABS}
                activeTab={activeTab}
                onChange={setActiveTab}
                ariaLabel="Dokumen halaman legal"
                className="mb-6"
            />

            <LegalPageForm
                key={activeTab}
                pageSlug={activeTab}
                publicUrl={activeTabConfig.publicUrl}
                value={pages[activeTab]}
                defaultValue={defaults[activeTab]}
                placeholders={placeholders}
                highlightTones={highlightTones}
            />
        </AdminLayout>
    );
}
