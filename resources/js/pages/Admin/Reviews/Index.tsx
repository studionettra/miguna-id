import { useState, FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Star,
    Trash2,
    CheckCircle2,
    XCircle,
    Search,
    MessageSquareReply,
    X,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import StarRating from '@/components/StarRating';
import { AppSelect } from '@/components/ui/app-select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

type Review = {
    id: number;
    customer_name: string;
    rating: number;
    comment: string;
    admin_reply?: string | null;
    admin_replied_at?: string | null;
    is_approved: boolean;
    is_verified_buyer: boolean;
    created_at: string;
    product?: {
        id: number;
        title: string;
        slug: string;
    };
    user?: {
        id: number;
        name: string;
        email: string;
    };
};

type ReviewStats = {
    total: number;
    approved: number;
    pending: number;
    verified: number;
    replied: number;
    average_rating: number;
    distribution: Array<{ rating: number; count: number; pct: number }>;
};

type Props = {
    reviews: {
        data: Review[];
        links: any[];
        total: number;
        from?: number;
        to?: number;
        last_page?: number;
    };
    reviewStats?: ReviewStats;
    filters: {
        search?: string;
        rating?: string;
        status?: string;
    };
};

export default function ReviewsIndex({ reviews, reviewStats, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedRating, setSelectedRating] = useState(filters.rating || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');
    const [replyingReviewId, setReplyingReviewId] = useState<number | null>(
        null,
    );
    const [replyDraft, setReplyDraft] = useState('');
    const [replySubmitting, setReplySubmitting] = useState(false);

    const openReplyEditor = (review: Review) => {
        setReplyingReviewId(review.id);
        setReplyDraft(review.admin_reply || '');
    };

    const submitReply = (reviewId: number) => {
        setReplySubmitting(true);
        router.patch(
            `/admin/reviews/${reviewId}/reply`,
            { admin_reply: replyDraft },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReplyingReviewId(null);
                    setReplyDraft('');
                },
                onFinish: () => setReplySubmitting(false),
            },
        );
    };

    const applyFilters = (
        nextSearch: string,
        nextRating: string,
        nextStatus: string,
    ) => {
        router.get(
            '/admin/reviews',
            {
                search: nextSearch.trim() || undefined,
                rating: nextRating || undefined,
                status: nextStatus || undefined,
            },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        applyFilters(search, selectedRating, selectedStatus);
    };

    const handleFilterRating = (ratingValue: string) => {
        setSelectedRating(ratingValue);
        applyFilters(search, ratingValue, selectedStatus);
    };

    const handleFilterStatus = (statusValue: string) => {
        setSelectedStatus(statusValue);
        applyFilters(search, selectedRating, statusValue);
    };

    const handleReset = () => {
        setSearch('');
        setSelectedRating('');
        setSelectedStatus('');
        applyFilters('', '', '');
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.rating || filters.status,
    );

    const handleToggle = (id: number) => {
        router.patch(
            `/admin/reviews/${id}/toggle`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const executeDelete = () => {
        if (pendingDeleteId === null) return;
        router.delete(`/admin/reviews/${pendingDeleteId}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setPendingDeleteId(null);
            },
        });
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: '/admin/dashboard' },
        { title: 'Ulasan Produk', href: '#' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Ulasan Produk | Admin" />

            <div className="flex h-full flex-1 flex-col gap-6">
                <PageHeader
                    title="Ulasan Produk"
                    description="Moderasi rating dan ulasan yang dikirimkan oleh pembeli terverifikasi."
                />

                {reviewStats && (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="border-border bg-card text-card-foreground grid min-w-0 grid-cols-2 gap-4 rounded-2xl border p-4 shadow-2xs sm:grid-cols-4 lg:col-span-7">
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Rata-rata Rating
                                </p>
                                <p className="text-foreground mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums">
                                    {reviewStats.average_rating.toFixed(1)}
                                    <Star className="size-4 fill-amber-400 text-amber-400" />
                                </p>
                                <p className="text-muted-foreground text-[11px]">
                                    dari {reviewStats.total} ulasan
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Menunggu Persetujuan
                                </p>
                                <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
                                    {reviewStats.pending}
                                </p>
                                <p className="text-muted-foreground text-[11px]">
                                    {reviewStats.approved} disetujui
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Pembeli Terverifikasi
                                </p>
                                <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                    {reviewStats.verified}
                                </p>
                                <p className="text-muted-foreground text-[11px]">
                                    {reviewStats.total > 0
                                        ? `${Math.round((reviewStats.verified / reviewStats.total) * 100)}% terverifikasi`
                                        : '0%'}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Dibalas Admin
                                </p>
                                <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                                    {reviewStats.replied}
                                </p>
                                <p className="text-muted-foreground text-[11px]">
                                    {reviewStats.total > 0
                                        ? `${Math.round((reviewStats.replied / reviewStats.total) * 100)}% terjawab`
                                        : '0%'}
                                </p>
                            </div>
                        </div>

                        <div className="border-border bg-card text-card-foreground min-w-0 space-y-1.5 rounded-2xl border p-4 shadow-2xs lg:col-span-5">
                            <p className="text-muted-foreground mb-2 text-xs font-semibold uppercase">
                                Distribusi Bintang
                            </p>
                            {reviewStats.distribution.map((row) => (
                                <div
                                    key={row.rating}
                                    className="flex items-center gap-2 text-xs"
                                >
                                    <span className="text-foreground flex w-8 shrink-0 items-center gap-0.5 font-medium tabular-nums">
                                        {row.rating}
                                        <Star className="size-3 fill-amber-400 text-amber-400" />
                                    </span>
                                    <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                                        <div
                                            className="h-full rounded-full bg-amber-400"
                                            style={{ width: `${row.pct}%` }}
                                        />
                                    </div>
                                    <span className="text-muted-foreground w-14 shrink-0 text-right tabular-nums">
                                        {row.count} ({row.pct}%)
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Filter & Search Bar */}
                <div className="border-border bg-card text-card-foreground space-y-3 rounded-2xl border p-4 shadow-2xs">
                    <form
                        onSubmit={handleSearch}
                        className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center"
                    >
                        <div className="relative flex-1">
                            <Search className="text-muted-foreground absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari pembeli, komentar, atau produk..."
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border py-2 pr-4 pl-10 text-sm transition-all focus:ring-[3px] focus:outline-hidden"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <AppSelect
                                value={selectedStatus}
                                onChange={handleFilterStatus}
                                aria-label="Filter status ulasan"
                                tone="muted"
                                className="w-full sm:w-52"
                                options={[
                                    { value: '', label: 'Semua Status' },
                                    {
                                        value: 'pending',
                                        label: 'Menunggu Persetujuan',
                                    },
                                    { value: 'approved', label: 'Disetujui' },
                                ]}
                            />

                            <button
                                type="submit"
                                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                            >
                                <Search className="size-3.5" />
                                <span>Cari</span>
                            </button>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="border-border bg-card text-muted-foreground hover:bg-accent inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                                >
                                    <X className="size-3.5" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="no-scrollbar flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto">
                        <button
                            type="button"
                            onClick={() => handleFilterRating('')}
                            className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                !selectedRating
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            Semua Bintang
                        </button>
                        {[5, 4, 3, 2, 1].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => handleFilterRating(String(star))}
                                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    selectedRating === String(star)
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {star}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Table */}
                <div className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs">
                    <div className="flex-1 overflow-x-auto">
                        <table className="text-muted-foreground w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-muted/40 text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                <tr>
                                    <th className="border-border border-b px-6 py-4">
                                        Pembeli
                                    </th>
                                    <th className="border-border border-b px-6 py-4">
                                        Produk
                                    </th>
                                    <th className="border-border border-b px-6 py-4">
                                        Rating
                                    </th>
                                    <th className="border-border border-b px-6 py-4">
                                        Ulasan
                                    </th>
                                    <th className="border-border border-b px-6 py-4 text-center">
                                        Status
                                    </th>
                                    <th className="border-border border-b px-6 py-4 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {reviews.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="text-muted-foreground px-6 py-16 text-center"
                                        >
                                            <p className="text-foreground text-base font-medium">
                                                Tidak ada ulasan ditemukan
                                            </p>
                                            <p className="mt-1 text-xs text-zinc-400">
                                                Ulasan dari pembeli akan muncul
                                                di sini secara otomatis.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    reviews.data.map((review) => (
                                        <tr
                                            key={review.id}
                                            className="hover:bg-accent transition-colors"
                                        >
                                            <td className="text-foreground px-6 py-4 font-medium">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold">
                                                        {review.customer_name}
                                                    </span>
                                                    {review.is_verified_buyer && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] text-green-600 dark:text-green-400">
                                                            <CheckCircle2 className="h-3 w-3" />
                                                            Pembeli
                                                            Terverifikasi
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {review.product ? (
                                                    <Link
                                                        href={`/products/${review.product.slug}`}
                                                        className="text-primary block max-w-xs truncate hover:underline"
                                                    >
                                                        {review.product.title}
                                                    </Link>
                                                ) : (
                                                    <span className="text-zinc-400">
                                                        -
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <StarRating
                                                    rating={review.rating}
                                                    size="sm"
                                                />
                                            </td>
                                            <td className="max-w-sm px-6 py-4 whitespace-normal">
                                                <p className="text-foreground/90 line-clamp-2 text-xs">
                                                    {review.comment}
                                                </p>
                                                {review.admin_reply &&
                                                    replyingReviewId !==
                                                        review.id && (
                                                        <div className="border-border bg-muted/40 text-foreground/90 mt-2 rounded-lg border px-2.5 py-1.5 text-[11px]">
                                                            <span className="text-foreground font-semibold">
                                                                Balasan
                                                                Admin:{' '}
                                                            </span>
                                                            {review.admin_reply}
                                                        </div>
                                                    )}
                                                {replyingReviewId ===
                                                    review.id && (
                                                    <div className="mt-2 space-y-2">
                                                        <textarea
                                                            rows={2}
                                                            value={replyDraft}
                                                            onChange={(e) =>
                                                                setReplyDraft(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Tulis balasan resmi untuk pembeli..."
                                                            className="border-input bg-background text-foreground w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-hidden"
                                                        />
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    replySubmitting
                                                                }
                                                                onClick={() =>
                                                                    submitReply(
                                                                        review.id,
                                                                    )
                                                                }
                                                                className="bg-primary text-primary-foreground rounded-lg px-2.5 py-1 text-[11px] font-semibold disabled:opacity-60"
                                                            >
                                                                Simpan Balasan
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setReplyingReviewId(
                                                                        null,
                                                                    )
                                                                }
                                                                className="border-border text-muted-foreground rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                                                            >
                                                                Batal
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleToggle(review.id)
                                                    }
                                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                                                        review.is_approved
                                                            ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50'
                                                            : 'bg-muted text-muted-foreground dark:hover:bg-accent hover:bg-zinc-200'
                                                    }`}
                                                >
                                                    {review.is_approved ? (
                                                        <>
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            Disetujui
                                                        </>
                                                    ) : (
                                                        <>
                                                            <XCircle className="h-3.5 w-3.5" />
                                                            Disembunyikan
                                                        </>
                                                    )}
                                                </button>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openReplyEditor(
                                                                review,
                                                            )
                                                        }
                                                        className="text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer rounded-lg p-1.5 transition-colors"
                                                        title="Balas Ulasan"
                                                    >
                                                        <MessageSquareReply className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPendingDeleteId(
                                                                review.id,
                                                            )
                                                        }
                                                        className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                                        title="Hapus Ulasan"
                                                        aria-label="Hapus Ulasan"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {reviews.links && reviews.links.length > 3 && (
                        <div className="border-border bg-muted/40 flex flex-col items-center justify-between gap-3 border-t px-4 py-3.5 sm:flex-row sm:px-6">
                            <span className="text-muted-foreground text-xs">
                                Menampilkan{' '}
                                <span className="text-foreground font-medium">
                                    {reviews.from ?? 0}
                                </span>{' '}
                                sampai{' '}
                                <span className="text-foreground font-medium">
                                    {reviews.to ?? 0}
                                </span>{' '}
                                dari{' '}
                                <span className="text-foreground font-medium">
                                    {reviews.total}
                                </span>{' '}
                                ulasan
                            </span>
                            <AdminPagination
                                links={reviews.links}
                                activeClassName="bg-primary text-primary-foreground font-semibold shadow-2xs"
                                linkClassName="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
                                disabledClassName="cursor-not-allowed rounded-lg px-2.5 py-1 text-xs text-zinc-300 dark:text-zinc-600"
                                className="flex flex-wrap items-center justify-center gap-1"
                            />
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={pendingDeleteId !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingDeleteId(null);
                }}
                title="Hapus Ulasan Produk?"
                description="Ulasan ini beserta balasannya akan dihapus permanen."
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={executeDelete}
            />
        </AdminLayout>
    );
}
