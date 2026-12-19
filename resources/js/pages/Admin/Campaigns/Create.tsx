import { FormEvent, useEffect, useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Users } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';

export default function AdminCampaignsCreate({
    categories,
    products,
}: {
    categories: any[];
    products: any[];
}) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        subject: '',
        body: '',
        channel: 'email',
        segment_type: 'all_members',
        segment_target_id: '',
    });

    const [previewCount, setPreviewCount] = useState<number | null>(null);
    const [loadingPreview, setLoadingPreview] = useState(false);

    useEffect(() => {
        if (data.segment_type !== 'all_members' && !data.segment_target_id) {
            setPreviewCount(null);
            return;
        }

        const controller = new AbortController();
        const params = new URLSearchParams({
            segment_type: data.segment_type,
        });
        if (data.segment_target_id) {
            params.set('segment_target_id', data.segment_target_id);
        }

        setLoadingPreview(true);
        fetch(`/admin/campaigns/preview-count?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (json && typeof json.count === 'number') {
                    setPreviewCount(json.count);
                }
            })
            .catch(() => {
                // Ignore aborted requests
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadingPreview(false);
                }
            });

        return () => controller.abort();
    }, [data.segment_type, data.segment_target_id]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/campaigns');
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
        { title: 'Broadcast Promo', href: '/admin/campaigns' },
        { title: 'Buat Campaign', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Broadcast Promo | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Buat Campaign Broadcast"
                    description="Pilih segmen penerima dan saluran pengiriman."
                />

                <form
                    onSubmit={handleSubmit}
                    className="border-border bg-card max-w-2xl space-y-5 rounded-2xl border p-6"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="campaign-title">
                            Nama Campaign (Internal)
                        </Label>
                        <Input
                            id="campaign-title"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            required
                        />
                        <InputError message={errors.title} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="campaign-subject">
                            Subjek Email / Judul Pesan
                        </Label>
                        <Input
                            id="campaign-subject"
                            value={data.subject}
                            onChange={(e) => setData('subject', e.target.value)}
                            required
                        />
                        <InputError message={errors.subject} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="campaign-channel">
                                Saluran Pengiriman
                            </Label>
                            <select
                                id="campaign-channel"
                                value={data.channel}
                                onChange={(e) =>
                                    setData('channel', e.target.value)
                                }
                                className="border-input bg-background h-10 rounded-xl border px-3 text-sm"
                            >
                                <option value="email">Email Saja</option>
                                <option value="whatsapp">WhatsApp Saja</option>
                                <option value="both">
                                    Email &amp; WhatsApp
                                </option>
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="campaign-segment">
                                Segmen Penerima
                            </Label>
                            <select
                                id="campaign-segment"
                                value={data.segment_type}
                                onChange={(e) => {
                                    setData('segment_type', e.target.value);
                                    setData('segment_target_id', '');
                                }}
                                className="border-input bg-background h-10 rounded-xl border px-3 text-sm"
                            >
                                <option value="all_members">
                                    Semua Member
                                </option>
                                <option value="category_buyers">
                                    Pembeli Kategori Tertentu
                                </option>
                                <option value="product_buyers">
                                    Pembeli Produk Tertentu
                                </option>
                                <option value="wishlist_product">
                                    Pemilik Wishlist Produk Tertentu
                                </option>
                            </select>
                        </div>
                    </div>

                    {data.segment_type === 'category_buyers' && (
                        <div className="grid gap-2">
                            <Label htmlFor="segment-target">
                                Pilih Kategori
                            </Label>
                            <select
                                id="segment-target"
                                value={data.segment_target_id}
                                onChange={(e) =>
                                    setData('segment_target_id', e.target.value)
                                }
                                className="border-input bg-background h-10 rounded-xl border px-3 text-sm"
                                required
                            >
                                <option value="">-- Pilih Kategori --</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.segment_target_id} />
                        </div>
                    )}

                    {(data.segment_type === 'product_buyers' ||
                        data.segment_type === 'wishlist_product') && (
                        <div className="grid gap-2">
                            <Label htmlFor="segment-target">Pilih Produk</Label>
                            <select
                                id="segment-target"
                                value={data.segment_target_id}
                                onChange={(e) =>
                                    setData('segment_target_id', e.target.value)
                                }
                                className="border-input bg-background h-10 rounded-xl border px-3 text-sm"
                                required
                            >
                                <option value="">-- Pilih Produk --</option>
                                {products.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.title}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.segment_target_id} />
                        </div>
                    )}

                    <div className="border-border bg-muted/40 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs">
                        <Users className="size-4 shrink-0 text-[#ED2144] dark:text-[#F85A89]" />
                        <span className="text-muted-foreground">
                            {loadingPreview ? (
                                'Menghitung estimasi penerima...'
                            ) : previewCount !== null ? (
                                <>
                                    Estimasi penerima segmen ini:{' '}
                                    <strong className="text-foreground">
                                        {new Intl.NumberFormat('id-ID').format(
                                            previewCount,
                                        )}{' '}
                                        member
                                    </strong>
                                </>
                            ) : (
                                'Pilih target kategori atau produk untuk melihat estimasi jumlah penerima.'
                            )}
                        </span>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="campaign-body">Isi Pesan</Label>
                        <textarea
                            id="campaign-body"
                            rows={6}
                            value={data.body}
                            onChange={(e) => setData('body', e.target.value)}
                            className="border-input bg-background rounded-xl border p-3 text-sm"
                            required
                        />
                        <InputError message={errors.body} />
                    </div>

                    <Button
                        type="submit"
                        variant="primary"
                        disabled={processing}
                        className="rounded-xl"
                    >
                        {processing
                            ? 'Menjadwalkan...'
                            : 'Jadwalkan & Kirim Broadcast'}
                    </Button>
                </form>
            </div>
        </AdminLayout>
    );
}
