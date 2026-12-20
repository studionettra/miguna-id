export type HomeCtaLink = {
    label: string;
    href: string;
};

export type HeroStatCard = {
    label: string;
    value: string;
    tone: 'neutral' | 'rose' | 'emerald';
};

export type HeroMockupMode = 'interactive' | 'image' | 'featured_products';

export type HeroSearchVisibilityMode = 'mobile_only' | 'always' | 'hidden';

export type HeroChipSource = 'categories' | 'tags';

export type HeroMockupImageSource = 'product' | 'upload';

export type HeroTypingPhrasesByMode = Record<HeroMockupMode, string[]>;

export type HeroFeaturedProductSlot = {
    product_id: number | null;
    tab_title: string;
    tab_subtitle: string;
};

export type HeroMockupFeaturedProductsConfig = {
    card_title: string;
    card_subtitle: string;
    card_badge: string;
    cta_label: string;
    demo_label: string;
    items: HeroFeaturedProductSlot[];
};

export type HeroFeaturedProductOption = {
    id: number;
    title: string;
    slug: string;
    category_name: string | null;
    min_price: number | null;
    has_demo: boolean;
};

export type ResolvedHeroFeaturedProductItem = {
    id: number;
    slug: string;
    title: string;
    category_name: string;
    description: string;
    min_price: number | null;
    variations_count: number;
    demo_url: string | null;
    href: string;
    tab_title: string;
    tab_subtitle: string;
};

export type HeroMockupImageConfig = {
    source_type: HeroMockupImageSource;
    product_id: number | null;
    uploaded_path: string | null;
    alt_text: string;
    show_browser_frame: boolean;
    use_product_link: boolean;
    link_href: string;
};

export type HeroProductOption = {
    id: number;
    title: string;
    slug: string;
    cover_image: string;
    category_name: string | null;
};

export type ResolvedHeroMockupMedia = {
    active_mode: HeroMockupMode;
    image_url: string | null;
    alt: string;
    href: string | null;
    is_external: boolean;
    show_browser_frame: boolean;
    featured_products_items?: ResolvedHeroFeaturedProductItem[];
};

export type HeroMockupContent = {
    enabled: boolean;
    mode: HeroMockupMode;
    browser_url: string;
    live_label: string;
    eyebrow: string;
    title: string;
    status_badge: string;
    stat_cards: HeroStatCard[];
    terminal_title: string;
    terminal_badge: string;
    terminal_lines: string[];
    badge_top: {
        icon: string;
        text: string;
    };
    badge_bottom: {
        icon: string;
        text: string;
    };
    image: HeroMockupImageConfig;
    featured_products: HeroMockupFeaturedProductsConfig;
};

export type HomeHeroContent = {
    badge_text: string;
    title_prefix: string;
    title_highlight: string;
    typing_enabled: boolean;
    typing_phrases_by_mode: HeroTypingPhrasesByMode;
    subtitle: string;
    search_bar_visibility?: HeroSearchVisibilityMode;
    search_placeholder: string;
    show_category_chips: boolean;
    chip_source?: HeroChipSource;
    max_category_chips: number;
    primary_cta: HomeCtaLink;
    secondary_cta: HomeCtaLink;
    mockup: HeroMockupContent;
};

export type TrustBarItem = {
    icon: string;
    color_theme: 'rose' | 'emerald' | 'purple' | 'amber' | 'zinc';
    title: string;
    description: string;
};

export type HomeTrustBarContent = {
    enabled: boolean;
    items: TrustBarItem[];
};

export type BentoLayoutMode = 'steps' | 'bento';

export type BentoCardItem = {
    icon: string;
    title: string;
    description: string;
    col_span: 1 | 2 | 3;
};

export type HomeBentoContent = {
    enabled: boolean;
    layout_mode: BentoLayoutMode;
    eyebrow: string;
    title: string;
    subtitle: string;
    show_payment_methods: boolean;
    payment_methods_label: string;
    member_benefit_note?: string;
    cards: BentoCardItem[];
    cta_banner: {
        enabled: boolean;
        icon: string;
        title: string;
        description: string;
        button_label: string;
        button_href: string;
    };
};

export type HeaderNavContent = {
    show_category_dropdown: boolean;
    category_dropdown_label: string;
    max_dropdown_categories: number;
    show_track_order_link: boolean;
    show_mobile_drawer_categories: boolean;
    show_mobile_bottom_bundle_tab: boolean;
};

export type NavCategoryItem = {
    id: number;
    name: string;
    slug: string;
    icon: string | null;
    products_count: number;
};

export type CategorySortMode = 'products_count_desc' | 'name_asc' | 'latest';

export type HomeCategoriesSectionContent = {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    view_all_label: string;
    limit: number;
    sort_by: CategorySortMode;
    show_description: boolean;
    show_product_count: boolean;
};

export type HomeFeaturedSectionContent = {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    view_all_label: string;
    selection_mode: 'featured_first' | 'featured_only' | 'latest';
    limit: number;
    show_category_tabs: boolean;
    show_free_tab?: boolean;
    max_category_tabs: number;
    show_compare_price: boolean;
    show_free_badge: boolean;
    show_demo_badge: boolean;
};

export type HomeBundlesSectionContent = {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    view_all_label: string;
    limit: number;
};

export type HomeReviewsSectionContent = {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    limit: number;
    min_rating: number;
    verified_only: boolean;
};

export type HomeArticlesSectionContent = {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    view_all_label: string;
    limit: number;
};

export type HomeFaqItem = {
    question: string;
    answer: string;
};

export type HomeFaqContent = {
    enabled: boolean;
    badge_text: string;
    title: string;
    subtitle: string;
    items: HomeFaqItem[];
};

export type HomeSeoContent = {
    meta_title: string;
    meta_description: string;
    page_title: string;
};

export type FooterNavLink = {
    label: string;
    href: string;
    is_external: boolean;
};

export type FooterColumnContent = {
    title: string;
    links: FooterNavLink[];
};

export type FooterContent = {
    description: string;
    trust_badge: string;
    copyright_text: string;
    subfooter_note: string;
    whatsapp_cta_enabled: boolean;
    whatsapp_cta_message: string;
    products_column: FooterColumnContent;
    account_column_title: string;
    legal_column: FooterColumnContent;
};

export type HomeContentPayload = {
    seo: HomeSeoContent;
    hero: HomeHeroContent;
    trust_bar: HomeTrustBarContent;
    categories_section: HomeCategoriesSectionContent;
    bento: HomeBentoContent;
    featured_section: HomeFeaturedSectionContent;
    bundles_section: HomeBundlesSectionContent;
    reviews_section: HomeReviewsSectionContent;
    articles_section: HomeArticlesSectionContent;
    faq: HomeFaqContent;
};

export type AllHomeSectionsPayload = HomeContentPayload & {
    header_nav: HeaderNavContent;
    footer: FooterContent;
};
