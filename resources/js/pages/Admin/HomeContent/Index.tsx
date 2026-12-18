import { useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    ExternalLink,
    Footprints,
    HelpCircle,
    LayoutGrid,
    Monitor,
    Search,
    ShieldCheck,
    Star,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AdminTabBar, type AdminTabItem } from '@/components/admin-tab-bar';
import { Button } from '@/components/ui/button';
import admin from '@/routes/admin';
import type {
    AllHomeSectionsPayload,
    HeroFeaturedProductOption,
    HeroProductOption,
} from '@/types/home-content';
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
    productOptions: HeroProductOption[];
    featuredProductOptions: HeroFeaturedProductOption[];
    selectedProductWarning?: string | null;
    featuredProductsWarning?: string | null;
};

const TABS: AdminTabItem<TabKey>[] = [
    { key: 'hero', label: 'Hero & Mockup', icon: Monitor },
    { key: 'trust_bar', label: 'Trust Bar', icon: ShieldCheck },
    { key: 'bento', label: 'Kelebihan (Bento)', icon: LayoutGrid },
    { key: 'featured_section', label: 'Produk Unggulan', icon: Star },
    { key: 'faq', label: 'FAQ Beranda', icon: HelpCircle },
    { key: 'footer', label: 'Footer & WhatsApp', icon: Footprints },
    { key: 'seo', label: 'SEO Beranda', icon: Search },
];

export default function HomeContentIndex({
    sections,
    defaults,
    iconOptions,
    colorThemes,
    selectionModes,
    featuredProductCount,
    productOptions,
    featuredProductOptions,
    selectedProductWarning,
    featuredProductsWarning,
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
                title="Konten Beranda & Footer"
                description="Kelola teks, ikon, produk unggulan, FAQ, dan tautan footer halaman beranda tanpa mengubah kode."
            >
                <Button variant="outline" asChild>
                    <a href="/" target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-4" />
                        Lihat Beranda
                    </a>
                </Button>
            </PageHeader>

            <AdminTabBar
                tabs={TABS}
                activeTab={activeTab}
                onChange={setActiveTab}
                ariaLabel="Bagian konten beranda"
                className="mb-6"
            />

            {activeTab === 'hero' && (
                <HeroSectionForm
                    value={sections.hero}
                    defaultValue={defaults.hero}
                    iconOptions={iconOptions}
                    productOptions={productOptions}
                    featuredProductOptions={featuredProductOptions}
                    selectedProductWarning={selectedProductWarning}
                    featuredProductsWarning={featuredProductsWarning}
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
        </AdminLayout>
    );
}
