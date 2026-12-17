import { LegalPageTemplate } from '@/components/legal/LegalPageTemplate';
import type { LegalPageContent, LegalPageMeta } from '@/types/legal-content';

export default function PrivacyPolicy({
    page,
    meta,
    siteName = 'Miguna',
}: {
    page: LegalPageContent;
    meta?: LegalPageMeta;
    siteName?: string;
}) {
    return (
        <LegalPageTemplate
            activeSlug="privacy"
            page={page}
            meta={meta}
            siteName={siteName}
        />
    );
}
