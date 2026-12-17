import { Head } from '@inertiajs/react';
import { ExternalLink, FileText, Lock, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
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

const TABS: Array<{
    key: LegalPageSlug;
    label: string;
    publicHref: string;
    icon: any;
}> = [
    {
        key: 'terms',
        label: 'Syarat & Ketentuan',
        publicHref: '/terms',
        icon: FileText,
    },
    {
        key: 'privacy',
        label: 'Kebijakan Privasi',
        publicHref: '/privacy-policy',
        icon: Lock,
    },
    {
        key: 'refund',
        label: 'Kebijakan Pengembalian Dana',
        publicHref: '/refund-policy',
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

    const currentTabMeta = TABS.find((t) => t.key === activeTab) ?? TABS[0];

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
                <a
                    href={currentTabMeta.publicHref}
                    target="_blank"
                    rel="noreferrer"
                    className="border-border bg-card text-card-foreground text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium shadow-2xs transition-colors"
                >
                    <ExternalLink className="h-4 w-4" />
                    Lihat {currentTabMeta.label}
                </a>
            </PageHeader>

            {/* Tabs Navigation */}
            <div className="mb-6 flex flex-wrap gap-2">
                {TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                                isActive
                                    ? 'border-[#ED2144] bg-[#ED2144] text-white shadow-xs'
                                    : 'border-border bg-card text-card-foreground text-muted-foreground hover:bg-accent '
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
                <LegalPageForm
                    key={activeTab}
                    pageSlug={activeTab}
                    value={pages[activeTab]}
                    defaultValue={defaults[activeTab]}
                    placeholders={placeholders}
                    highlightTones={highlightTones}
                />
            </div>
        </AdminLayout>
    );
}
