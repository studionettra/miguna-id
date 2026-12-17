import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ExternalLink,
    Footprints,
    HelpCircle,
    LayoutGrid,
    Search,
    ShieldCheck,
    Star,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import admin from '@/routes/admin';
import type { AllHomeSectionsPayload } from '@/types/home-content';
import { HeroSectionForm } from './partials/HeroSectionForm';
import { BentoSectionForm, TrustBarForm } from './partials/TrustAndBentoForm';
import {
    FeaturedSectionForm,
    SeoSectionForm,
} from './partials/FeaturedAndSeoForm';
import { FaqSectionForm } from './partials/FaqSectionForm';
import { FooterSectionForm } from './partials/FooterSectionForm';

type TabKey =
    | 'hero'
    | 'trust_bar'
    | 'bento'
    | 'featured_section'
    | 'faq'
    | 'footer'
    | 'seo';

type Props = {
    sections: AllHomeSectionsPayload;
    defaults: AllHomeSectionsPayload;
    iconOptions: string[];
    colorThemes: string[];
    selectionModes: string[];
    featuredProductCount: number;
};

const TABS: Array<{ key: TabKey; label: string; icon: any }> = [
    { key: 'hero', label: 'Hero & Mockup', icon: LayoutGrid },
    { key: 'trust_bar', label: 'Trust Bar', icon: ShieldCheck },
    { key: 'bento', label: 'Kelebihan (Bento)', icon: LayoutGrid },
    { key: 'featured_section', label: 'Produk Unggulan', icon: Star },
    { key: 'faq', label: 'FAQ Beranda', icon: HelpCircle },
    { key: 'footer', label: 'Fat Footer & WA', icon: Footprints },
    { key: 'seo', label: 'SEO Beranda', icon: Search },
];

export default function HomeContentIndex({
    sections,
    defaults,
    iconOptions,
    colorThemes,
    selectionModes,
    featuredProductCount,
}: Props) {
    const [activeTab, setActiveTab] = useState<TabKey>('hero');

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: admin.dashboard() },
        { title: 'Konten Beranda', href: '/admin/home-content' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Konten Beranda & Footer | Admin" />

            <PageHeader
                title="Konten Beranda & Fat Footer"
                description="Kelola teks, ikon, produk unggulan, FAQ, dan tautan footer halaman depan tanpa mengubah kode."
            >
                <a
                    href="/"
                    target="_blank"
                    rel="noreferrer"
                    className="border-border bg-card text-card-foreground text-foreground/90 hover:bg-accent inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium shadow-2xs transition-colors"
                >
                    <ExternalLink className="h-4 w-4" />
                    Lihat Halaman Depan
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
                {activeTab === 'hero' && (
                    <HeroSectionForm
                        value={sections.hero}
                        defaultValue={defaults.hero}
                        iconOptions={iconOptions}
                    />
                )}
                {activeTab === 'trust_bar' && (
                    <TrustBarForm
                        value={sections.trust_bar}
                        defaultValue={defaults.trust_bar}
                        iconOptions={iconOptions}
                        colorThemes={colorThemes}
                    />
                )}
                {activeTab === 'bento' && (
                    <BentoSectionForm
                        value={sections.bento}
                        defaultValue={defaults.bento}
                        iconOptions={iconOptions}
                    />
                )}
                {activeTab === 'featured_section' && (
                    <FeaturedSectionForm
                        value={sections.featured_section}
                        defaultValue={defaults.featured_section}
                        selectionModes={selectionModes}
                        featuredProductCount={featuredProductCount}
                    />
                )}
                {activeTab === 'faq' && (
                    <FaqSectionForm
                        value={sections.faq}
                        defaultValue={defaults.faq}
                    />
                )}
                {activeTab === 'footer' && (
                    <FooterSectionForm
                        value={sections.footer}
                        defaultValue={defaults.footer}
                    />
                )}
                {activeTab === 'seo' && (
                    <SeoSectionForm
                        value={sections.seo}
                        defaultValue={defaults.seo}
                    />
                )}
            </div>

            <div className="text-muted-foreground mt-4 text-xs">
                Perlu mengganti logo, nama toko, alamat, email, nomor WhatsApp,
                atau banner promo?{' '}
                <Link
                    href={admin.settings.index()}
                    className="font-semibold text-[#ED2144] hover:underline dark:text-[#F85A89]"
                >
                    Buka Pengaturan Toko &rarr;
                </Link>
            </div>
        </AdminLayout>
    );
}
