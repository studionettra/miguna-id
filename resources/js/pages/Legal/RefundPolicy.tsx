import { LegalPageTemplate } from '@/components/legal/LegalPageTemplate';
import type { LegalPageContent, LegalPageMeta } from '@/types/legal-content';

export default function RefundPolicy({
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
            activeSlug="refund"
            page={page}
            meta={meta}
            siteName={siteName}
        />
    );
}
