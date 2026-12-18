import { Head, Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

export default function AdminCampaignsIndex({ campaigns }: { campaigns: any }) {
    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Broadcast Promo', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Broadcast Promo | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <div className="flex items-center justify-between gap-4">
                    <PageHeader
                        title="Broadcast Promo Terarah"
                        description="Kirim informasi rilis atau promo ke segmen member melalui Email dan WhatsApp."
                    />
                    <Button asChild>
                        <Link
                            href="/admin/campaigns/create"
                            className="inline-flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Buat Campaign
                        </Link>
                    </Button>
                </div>

                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/40 text-muted-foreground text-xs font-semibold uppercase">
                            <tr>
                                <th className="border-border border-b px-6 py-3.5">
                                    Judul
                                </th>
                                <th className="border-border border-b px-6 py-3.5">
                                    Segmen
                                </th>
                                <th className="border-border border-b px-6 py-3.5">
                                    Saluran
                                </th>
                                <th className="border-border border-b px-6 py-3.5">
                                    Penerima
                                </th>
                                <th className="border-border border-b px-6 py-3.5">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border divide-y">
                            {campaigns.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="text-muted-foreground px-6 py-12 text-center"
                                    >
                                        Belum ada campaign broadcast.
                                    </td>
                                </tr>
                            ) : (
                                campaigns.data.map((c: any) => (
                                    <tr key={c.id}>
                                        <td className="px-6 py-4">
                                            <div className="font-semibold">
                                                {c.title}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {c.subject}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs">
                                            {c.segment_type}
                                        </td>
                                        <td className="px-6 py-4 text-xs uppercase">
                                            {c.channel}
                                        </td>
                                        <td className="px-6 py-4 text-xs">
                                            {c.sent_count} /{' '}
                                            {c.recipients_count}
                                        </td>
                                        <td className="px-6 py-4 text-xs font-semibold capitalize">
                                            {c.status}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
