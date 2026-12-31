import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Eye, Plus } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime } from '@/lib/date';

const SEGMENT_LABELS: Record<string, string> = {
    all_members: 'Semua Member',
    category_buyers: 'Pembeli Kategori',
    product_buyers: 'Pembeli Produk',
    wishlist_product: 'Penyimpan Produk',
};

const CHANNEL_LABELS: Record<string, string> = {
    email: 'Email',
    whatsapp: 'WhatsApp',
    both: 'Email & WhatsApp',
};

const CAMPAIGN_STATUS_MAP: Record<
    string,
    { label: string; badgeClass: string; dotClass?: string }
> = {
    draft: {
        label: 'Draf',
        badgeClass: 'border-border bg-muted text-muted-foreground',
    },
    queued: {
        label: 'Dalam Antrean',
        badgeClass:
            'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400',
        dotClass: 'bg-amber-500',
    },
    sending: {
        label: 'Mengirim',
        badgeClass:
            'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400',
        dotClass: 'bg-blue-500',
    },
    sent: {
        label: 'Terkirim',
        badgeClass:
            'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
    },
    completed: {
        label: 'Terkirim',
        badgeClass:
            'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
    },
    failed: {
        label: 'Gagal',
        badgeClass:
            'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400',
        dotClass: 'bg-rose-500',
    },
};

type CampaignStats = {
    total_campaigns: number;
    total_targeted: number;
    total_sent: number;
    delivery_rate: number;
};

export default function AdminCampaignsIndex({
    campaigns,
    campaignStats,
}: {
    campaigns: any;
    campaignStats?: CampaignStats;
}) {
    const [selectedCampaign, setSelectedCampaign] = useState<any>(null);

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Pesan Promo', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Pesan Promo | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Pesan Promo"
                    description="Kirim informasi rilis atau promo ke target member melalui Email dan WhatsApp."
                >
                    <Button variant="primary" asChild className="rounded-xl">
                        <Link
                            href="/admin/campaigns/create"
                            className="inline-flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Buat Pesan Promo
                        </Link>
                    </Button>
                </PageHeader>

                {campaignStats && (
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Total Pesan Promo
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {campaignStats.total_campaigns}
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Target Penerima
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {new Intl.NumberFormat('id-ID').format(
                                    campaignStats.total_targeted,
                                )}
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Pesan Terkirim
                            </p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {new Intl.NumberFormat('id-ID').format(
                                    campaignStats.total_sent,
                                )}
                            </p>
                        </div>
                        <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                            <p className="text-muted-foreground text-xs font-medium">
                                Persentase Terkirim
                            </p>
                            <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                {campaignStats.delivery_rate}%
                            </p>
                        </div>
                    </div>
                )}

                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-muted/40 text-muted-foreground text-xs font-semibold uppercase">
                                <tr>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Judul
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Target Penerima
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Kirim Melalui
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Penerima
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5">
                                        Status
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5 text-right">
                                        Waktu &amp; Pembuat
                                    </th>
                                    <th className="border-border border-b px-6 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {campaigns.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="text-muted-foreground px-6 py-12 text-center"
                                        >
                                            Belum ada pesan promo.
                                        </td>
                                    </tr>
                                ) : (
                                    campaigns.data.map((c: any) => {
                                        const statusInfo = CAMPAIGN_STATUS_MAP[
                                            c.status
                                        ] ?? {
                                            label: c.status,
                                            badgeClass:
                                                'border-border bg-muted text-muted-foreground',
                                        };

                                        return (
                                            <tr
                                                key={c.id}
                                                className="hover:bg-accent/50 transition-colors"
                                            >
                                                <td className="px-6 py-4 whitespace-normal">
                                                    <div className="font-semibold">
                                                        {c.title}
                                                    </div>
                                                    <div className="text-muted-foreground text-xs">
                                                        {c.subject}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-xs">
                                                    <div className="font-medium">
                                                        {SEGMENT_LABELS[
                                                            c.segment_type
                                                        ] ?? c.segment_type}
                                                    </div>
                                                    {c.segment_target_label && (
                                                        <div className="text-muted-foreground text-[11px]">
                                                            {
                                                                c.segment_target_label
                                                            }
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-xs font-medium">
                                                    {CHANNEL_LABELS[
                                                        c.channel
                                                    ] ?? c.channel}
                                                </td>
                                                <td className="px-6 py-4 text-xs">
                                                    {c.sent_count} /{' '}
                                                    {c.recipients_count}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusInfo.badgeClass}`}
                                                    >
                                                        {statusInfo.dotClass && (
                                                            <span
                                                                className={`size-1.5 rounded-full ${statusInfo.dotClass}`}
                                                            />
                                                        )}
                                                        {statusInfo.label}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right text-xs">
                                                    <div className="text-foreground font-medium">
                                                        {formatDateTime(
                                                            c.sent_at ||
                                                                c.created_at,
                                                        )}
                                                    </div>
                                                    {c.creator?.name && (
                                                        <div className="text-muted-foreground text-[11px]">
                                                            oleh{' '}
                                                            {c.creator.name}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedCampaign(
                                                                c,
                                                            )
                                                        }
                                                        className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                                                    >
                                                        <Eye className="size-3.5" />
                                                        Detail
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    {campaigns.links && campaigns.links.length > 3 && (
                        <div className="border-border border-t px-6 py-3">
                            <AdminPagination links={campaigns.links} />
                        </div>
                    )}
                </div>
            </div>

            <Dialog
                open={selectedCampaign !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedCampaign(null);
                }}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{selectedCampaign?.title}</DialogTitle>
                        <DialogDescription>
                            Subjek: {selectedCampaign?.subject}
                        </DialogDescription>
                    </DialogHeader>
                    {selectedCampaign && (
                        <div className="space-y-4 text-xs">
                            <div className="border-border bg-muted/40 grid grid-cols-2 gap-3 rounded-xl border p-3">
                                <div>
                                    <p className="text-muted-foreground">
                                        Target Penerima
                                    </p>
                                    <p className="text-foreground mt-0.5 font-semibold">
                                        {SEGMENT_LABELS[
                                            selectedCampaign.segment_type
                                        ] ?? selectedCampaign.segment_type}
                                        {selectedCampaign.segment_target_label
                                            ? ` — ${selectedCampaign.segment_target_label}`
                                            : ''}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">
                                        Kirim Melalui &amp; Progres
                                    </p>
                                    <p className="text-foreground mt-0.5 font-semibold">
                                        {CHANNEL_LABELS[
                                            selectedCampaign.channel
                                        ] ?? selectedCampaign.channel}{' '}
                                        ({selectedCampaign.sent_count} /{' '}
                                        {selectedCampaign.recipients_count})
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-muted-foreground mb-1.5 font-semibold">
                                    Isi Pesan
                                </p>
                                <div className="border-border bg-background text-foreground max-h-64 overflow-y-auto rounded-xl border p-3.5 text-sm leading-relaxed whitespace-pre-line">
                                    {selectedCampaign.body}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}
