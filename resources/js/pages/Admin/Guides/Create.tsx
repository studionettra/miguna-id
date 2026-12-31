import { Head } from '@inertiajs/react';
import { GuideBuilderForm } from '@/components/admin/guide-builder-form';
import AdminLayout from '@/layouts/AdminLayout';
import admin from '@/routes/admin';

export default function GuidesCreate({
    placeholders,
}: {
    placeholders: Record<string, string>;
}) {
    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Panduan Produk', href: admin.guides.index() },
        { title: 'Buat Baru', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Panduan Produk | Admin" />
            <GuideBuilderForm
                mode="create"
                placeholders={placeholders}
                initialData={{
                    title: '',
                    slug: '',
                    subtitle: '',
                    scope: 'global',
                    estimated_minutes: 5,
                    version_label: 'v1.0',
                    footer_note: 'Data tersimpan 100% di Google Drive Anda.',
                    is_published: true,
                    intro_html: '',
                    requirements: ['Akun Google aktif', 'Koneksi internet'],
                    comparison_blocks: [],
                    steps: [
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
                    faqs: [],
                }}
            />
        </AdminLayout>
    );
}
