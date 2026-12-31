import { Head } from '@inertiajs/react';
import { GuideBuilderForm } from '@/components/admin/guide-builder-form';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';

export default function GuidesEdit({
    guide,
    placeholders,
}: {
    guide: any;
    placeholders: Record<string, string>;
}) {
    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Panduan Produk', href: admin.guides.index() },
        { title: 'Edit', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit Panduan: ${guide.title} | Admin`} />
            <GuideBuilderForm
                mode="edit"
                guideId={guide.id}
                usageCount={guide.deliverables_count ?? 0}
                placeholders={placeholders}
                initialData={{
                    title: guide.title || '',
                    slug: guide.slug || '',
                    subtitle: guide.subtitle || '',
                    scope: guide.scope === 'global' ? 'global' : 'product',
                    estimated_minutes: guide.estimated_minutes ?? '',
                    version_label: guide.version_label || '',
                    footer_note: guide.footer_note || '',
                    is_published: Boolean(guide.is_published),
                    intro_html: guide.intro_html || '',
                    requirements: Array.isArray(guide.requirements)
                        ? guide.requirements
                        : [],
                    comparison_blocks: Array.isArray(guide.comparison_blocks)
                        ? guide.comparison_blocks.map((c: any) => ({
                              label: c.label || '',
                              url: c.url || '',
                              note: c.note || '',
                              is_recommended: Boolean(c.is_recommended),
                          }))
                        : [],
                    steps:
                        Array.isArray(guide.steps) && guide.steps.length > 0
                            ? guide.steps.map((s: any, idx: number) => ({
                                  id: s.id || `step-${idx + 1}`,
                                  title: s.title || '',
                                  body_html: s.body_html || '',
                                  image_path: s.image_path || '',
                                  image_alt: s.image_alt || '',
                                  code_blocks: Array.isArray(s.code_blocks)
                                      ? s.code_blocks
                                      : [],
                                  key_values: Array.isArray(s.key_values)
                                      ? s.key_values
                                      : [],
                                  callouts: Array.isArray(s.callouts)
                                      ? s.callouts.map((c: any) => ({
                                            variant: c.variant || 'info',
                                            title: c.title || '',
                                            body_html: c.body_html || '',
                                            dialog_steps: Array.isArray(
                                                c.dialog_steps,
                                            )
                                                ? c.dialog_steps
                                                : [],
                                        }))
                                      : [],
                              }))
                            : [
                                  {
                                      id: 'step-1',
                                      title: '',
                                      body_html: '',
                                      image_path: '',
                                      image_alt: '',
                                      code_blocks: [],
                                      key_values: [],
                                      callouts: [],
                                  },
                              ],
                    faqs: Array.isArray(guide.faqs) ? guide.faqs : [],
                }}
            />
        </AdminLayout>
    );
}
