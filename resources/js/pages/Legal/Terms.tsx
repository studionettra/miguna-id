import { LegalPageTemplate } from '@/components/legal/LegalPageTemplate';
import type { LegalPageContent, LegalPageMeta } from '@/types/legal-content';

export default function Terms({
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
            activeSlug="terms"
            page={page}
            meta={meta}
            siteName={siteName}
        />
    );
}
