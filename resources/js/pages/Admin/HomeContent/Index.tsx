import { useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    ExternalLink,
    FolderOpen,
    Footprints,
    HelpCircle,
    LayoutGrid,
    MessageSquareQuote,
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
import { HeaderNavSectionForm } from './partials/HeaderNavSectionForm';
import {
    BundlesSectionForm,
    CategoriesSectionForm,
} from './partials/CategoriesAndBundlesForm';
import {
    ArticlesSectionForm,
    ReviewsSectionForm,
} from './partials/ReviewsAndArticlesForm';

type TabKey =
    | 'hero'
    | 'categories_bundles'
    | 'featured_section'
    | 'trust_bar'
    | 'bento'
    | 'reviews_articles'
    | 'faq'
    | 'navigation_footer'
    | 'seo';

type Props = {
    sections: AllHomeSectionsPayload;
    defaults: AllHomeSectionsPayload;
    iconOptions: string[];
    colorThemes: string[];
    selectionModes: string[];
    categorySortModes: string[];
    bentoLayoutModes: string[];
    heroSearchVisibilityModes: string[];
    heroChipSources: string[];
    featuredProductCount: number;
    freeProductCount: number;
    activeTagCount: number;
    activeProductCategoryCount: number;
    availableBundleCount: number;
    approvedReviewCount: number;
    publishedArticleCount: number;
    productOptions: HeroProductOption[];
    featuredProductOptions: HeroFeaturedProductOption[];
    selectedProductWarning?: string | null;
    featuredProductsWarning?: string | null;
    heroBundleCtaWarning?: string | null;
    bentoBundleCtaWarning?: string | null;
};

const TABS: AdminTabItem<TabKey>[] = [
    { key: 'hero', label: 'Banner Utama', icon: Monitor },
    { key: 'categories_bundles', label: 'Kategori & Bundle', icon: FolderOpen },
    { key: 'featured_section', label: 'Produk Unggulan', icon: Star },
    { key: 'trust_bar', label: 'Keunggulan Toko', icon: ShieldCheck },
    { key: 'bento', label: 'Cara Membeli', icon: LayoutGrid },
    {
        key: 'reviews_articles',
        label: 'Ulasan & Artikel',
        icon: MessageSquareQuote,
    },
    { key: 'faq', label: 'FAQ Beranda', icon: HelpCircle },
    {
        key: 'navigation_footer',
        label: 'Navigasi & Bagian Bawah',
        icon: Footprints,
    },
    { key: 'seo', label: 'SEO Beranda', icon: Search },
];

export default function HomeContentIndex({
    sections,
    defaults,
    iconOptions,
    colorThemes,
    selectionModes,
    categorySortModes,
    bentoLayoutModes,
    heroSearchVisibilityModes,
    heroChipSources,
    featuredProductCount,
    freeProductCount,
    activeTagCount,
    activeProductCategoryCount,
    availableBundleCount,
    approvedReviewCount,
    publishedArticleCount,
    productOptions,
    featuredProductOptions,
    selectedProductWarning,
    featuredProductsWarning,
    heroBundleCtaWarning,
    bentoBundleCtaWarning,
}: Props) {
    const [activeTab, setActiveTab] = useState<TabKey>('hero');

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Konten Beranda', href: '/admin/home-content' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Konten Beranda & Navigasi | Admin" />

            <PageHeader
                title="Konten Beranda & Navigasi"
                description="Kelola banner utama, kategori, produk unggulan, bundle, ulasan, artikel, FAQ, menu navigasi, dan bagian bawah halaman beranda."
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
                    heroSearchVisibilityModes={heroSearchVisibilityModes}
                    heroChipSources={heroChipSources}
                    activeTagCount={activeTagCount}
                    selectedProductWarning={selectedProductWarning}
                    featuredProductsWarning={featuredProductsWarning}
                    heroBundleCtaWarning={heroBundleCtaWarning}
                />
            )}

            {activeTab === 'categories_bundles' && (
                <div className="space-y-10">
                    <CategoriesSectionForm
                        value={sections.categories_section}
                        defaultValue={defaults.categories_section}
                        categorySortModes={categorySortModes}
                        activeProductCategoryCount={activeProductCategoryCount}
                    />
                    <div className="border-border border-t pt-10">
                        <BundlesSectionForm
                            value={sections.bundles_section}
                            defaultValue={defaults.bundles_section}
                            availableBundleCount={availableBundleCount}
                        />
                    </div>
                </div>
            )}

            {activeTab === 'featured_section' && (
                <FeaturedSectionForm
                    value={sections.featured_section}
                    defaultValue={defaults.featured_section}
                    selectionModes={selectionModes}
                    featuredProductCount={featuredProductCount}
                    freeProductCount={freeProductCount}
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
                    layoutModes={bentoLayoutModes}
                    bentoBundleCtaWarning={bentoBundleCtaWarning}
                />
            )}

            {activeTab === 'reviews_articles' && (
                <div className="space-y-10">
                    <ReviewsSectionForm
                        value={sections.reviews_section}
                        defaultValue={defaults.reviews_section}
                        approvedReviewCount={approvedReviewCount}
                    />
                    <div className="border-border border-t pt-10">
                        <ArticlesSectionForm
                            value={sections.articles_section}
                            defaultValue={defaults.articles_section}
                            publishedArticleCount={publishedArticleCount}
                        />
                    </div>
                </div>
            )}

            {activeTab === 'faq' && (
                <FaqSectionForm
                    value={sections.faq}
                    defaultValue={defaults.faq}
                />
            )}

            {activeTab === 'navigation_footer' && (
                <div className="space-y-10">
                    <HeaderNavSectionForm
                        value={sections.header_nav}
                        defaultValue={defaults.header_nav}
                        activeProductCategoryCount={activeProductCategoryCount}
                    />
                    <div className="border-border border-t pt-10">
                        <FooterSectionForm
                            value={sections.footer}
                            defaultValue={defaults.footer}
                        />
                    </div>
                </div>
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
