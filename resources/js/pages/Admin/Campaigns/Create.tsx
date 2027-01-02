import { FormEvent, useEffect, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Users } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import {
    AsyncCombobox,
    type AsyncComboboxOption,
} from '@/components/ui/async-combobox';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { fetchAdminProductOptions } from '@/lib/catalog-lookup';

export default function AdminCampaignsCreate({
    categories,
}: {
    categories: any[];
}) {
    const [selectedProductOption, setSelectedProductOption] =
        useState<AsyncComboboxOption | null>(null);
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
    const [confirmSendOpen, setConfirmSendOpen] = useState(false);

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
        setConfirmSendOpen(true);
    };

    const executeSend = () => {
        post('/admin/campaigns', {
            onFinish: () => setConfirmSendOpen(false),
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Pesan Promo', href: '/admin/campaigns' },
        { title: 'Buat Pesan Promo', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Pesan Promo | Admin" />
            <div className="flex flex-1 flex-col gap-6">
                <PageHeader
                    title="Buat Pesan Promo"
                    description="Pilih target penerima dan cara pengiriman."
                >
                    <Link
                        href="/admin/campaigns"
                        className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-2xs transition-colors"
                    >
                        <ArrowLeft className="size-4" />
                        Kembali
                    </Link>
                </PageHeader>

                <form
                    onSubmit={handleSubmit}
                    className="border-border bg-card max-w-2xl space-y-5 rounded-2xl border p-6"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="campaign-title">
                            Judul Pesan Promo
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
                        <div className="grid min-w-0 grid-cols-1 gap-2">
                            <Label htmlFor="campaign-channel">
                                Kirim Melalui
                            </Label>
                            <AppSelect
                                id="campaign-channel"
                                value={data.channel}
                                onChange={(val) => setData('channel', val)}
                                options={[
                                    { value: 'email', label: 'Email Saja' },
                                    {
                                        value: 'whatsapp',
                                        label: 'WhatsApp Saja',
                                    },
                                    {
                                        value: 'both',
                                        label: 'Email & WhatsApp',
                                    },
                                ]}
                            />
                        </div>
                        <div className="grid min-w-0 grid-cols-1 gap-2">
                            <Label htmlFor="campaign-segment">
                                Target Penerima
                            </Label>
                            <AppSelect
                                id="campaign-segment"
                                value={data.segment_type}
                                onChange={(val) => {
                                    setSelectedProductOption(null);
                                    setData('segment_type', val);
                                    setData('segment_target_id', '');
                                }}
                                options={[
                                    {
                                        value: 'all_members',
                                        label: 'Semua Member',
                                    },
                                    {
                                        value: 'category_buyers',
                                        label: 'Pembeli Kategori Tertentu',
                                    },
                                    {
                                        value: 'product_buyers',
                                        label: 'Pembeli Produk Tertentu',
                                    },
                                    {
                                        value: 'wishlist_product',
                                        label: 'Penyimpan Produk Tertentu',
                                    },
                                ]}
                            />
                        </div>
                    </div>

                    {data.segment_type === 'category_buyers' && (
                        <div className="grid min-w-0 grid-cols-1 gap-2">
                            <Label htmlFor="segment-target">
                                Pilih Kategori
                            </Label>
                            <AppSelect
                                id="segment-target"
                                value={String(data.segment_target_id ?? '')}
                                onChange={(val) =>
                                    setData('segment_target_id', val)
                                }
                                searchable="auto"
                                searchPlaceholder="Cari kategori..."
                                placeholder="Pilih kategori"
                                invalid={Boolean(errors.segment_target_id)}
                                options={[
                                    { value: '', label: 'Pilih kategori' },
                                    ...categories.map((c) => ({
                                        value: String(c.id),
                                        label: c.name,
                                    })),
                                ]}
                            />
                            <InputError message={errors.segment_target_id} />
                        </div>
                    )}

                    {(data.segment_type === 'product_buyers' ||
                        data.segment_type === 'wishlist_product') && (
                        <div className="grid min-w-0 grid-cols-1 gap-2">
                            <Label htmlFor="segment-target">Pilih Produk</Label>
                            <AsyncCombobox
                                id="segment-target"
                                cacheKey="campaign-product"
                                value={data.segment_target_id}
                                selectedOption={selectedProductOption}
                                onChange={(opt) => {
                                    setSelectedProductOption(opt);
                                    setData(
                                        'segment_target_id',
                                        opt ? String(opt.id) : '',
                                    );
                                }}
                                fetchOptions={(query, signal) =>
                                    fetchAdminProductOptions({
                                        query,
                                        signal,
                                        limit: 10,
                                    })
                                }
                                placeholder="Pilih produk"
                                searchPlaceholder="Cari judul produk..."
                                emptyInitialMessage="Belum ada produk."
                                emptySearchMessage="Produk tidak ditemukan."
                                itemUnit="produk"
                                invalid={Boolean(errors.segment_target_id)}
                            />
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
                                    Estimasi penerima target ini:{' '}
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
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 rounded-xl border p-3 text-base transition-all focus:ring-[3px] focus:outline-hidden sm:text-sm dark:bg-[#0b130a]/80"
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
                        {processing ? 'Mengirim...' : 'Kirim Pesan Promo'}
                    </Button>
                </form>
            </div>

            <ConfirmDialog
                open={confirmSendOpen}
                onOpenChange={setConfirmSendOpen}
                title="Kirim Pesan Promo Sekarang?"
                description={
                    previewCount !== null
                        ? `Pesan "${data.title || data.subject}" akan dikirim ke sekitar ${new Intl.NumberFormat('id-ID').format(previewCount)} member sesuai target yang dipilih.`
                        : `Pesan "${data.title || data.subject}" akan langsung dikirim ke seluruh member pada target yang dipilih.`
                }
                confirmLabel="Ya, Kirim Sekarang"
                variant="primary"
                processing={processing}
                onConfirm={executeSend}
            />
        </AdminLayout>
    );
}
