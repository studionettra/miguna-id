export type LegalPageSlug = 'terms' | 'privacy' | 'refund';

export type LegalHighlightTone = 'neutral' | 'info' | 'warning';

export type LegalSectionItem = {
    title: string;
    body: string;
    highlight_title: string;
    highlight_body: string;
    highlight_tone: LegalHighlightTone;
};

export type LegalPageContent = {
    badge_text: string;
    title: string;
    intro: string;
    updated_at: string;
    meta_title: string;
    meta_description: string;
    sections: LegalSectionItem[];
};

export type AllLegalPagesPayload = Record<LegalPageSlug, LegalPageContent>;

export type LegalPageMeta = {
    title?: string;
    description?: string;
};
