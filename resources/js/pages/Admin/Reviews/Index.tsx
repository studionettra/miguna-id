import { useState, FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Star,
    Trash2,
    CheckCircle2,
    XCircle,
    Search,
    MessageSquareReply,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { AdminPagination } from '@/components/admin-pagination';
import { PageHeader } from '@/components/page-header';
import StarRating from '@/components/StarRating';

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

type Props = {
    reviews: {
        data: Review[];
        links: any[];
        total: number;
        from?: number;
        to?: number;
        last_page?: number;
    };
    filters: {
        search?: string;
        rating?: string;
    };
};

export default function ReviewsIndex({ reviews, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedRating, setSelectedRating] = useState(filters.rating || '');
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

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/reviews',
            {
                search: search.trim() || undefined,
                rating: selectedRating || undefined,
            },
            {
                preserveState: true,
            },
        );
    };

    const handleFilterRating = (ratingValue: string) => {
        setSelectedRating(ratingValue);
        router.get(
            '/admin/reviews',
            {
                search: search.trim() || undefined,
                rating: ratingValue || undefined,
            },
            {
                preserveState: true,
            },
        );
    };

    const handleToggle = (id: number) => {
        router.patch(
            `/admin/reviews/${id}/toggle`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleDelete = (id: number) => {
        if (
            confirm(
                'Apakah Anda yakin ingin menghapus ulasan ini secara permanen?',
            )
        ) {
            router.delete(`/admin/reviews/${id}`, {
                preserveScroll: true,
            });
        }
    };

    const breadcrumbs = [
        { title: 'Dasbor Admin', href: '/admin/dashboard' },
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

                {/* Filter & Search Bar */}
                <div className="border-border bg-card text-card-foreground rounded-2xl border p-4 shadow-2xs">
                    <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                        <form
                            onSubmit={handleSearch}
                            className="relative w-full sm:w-96"
                        >
                            <Search className="text-muted-foreground absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari pembeli, komentar, atau produk..."
                                className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-ring focus:ring-ring/30 w-full rounded-xl border py-2 pr-4 pl-10 text-sm transition-all focus:ring-[3px] focus:outline-hidden"
                            />
                        </form>

                        <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 sm:w-auto sm:pb-0">
                            <button
                                type="button"
                                onClick={() => handleFilterRating('')}
                                className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                                    onClick={() =>
                                        handleFilterRating(String(star))
                                    }
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                                                        <div className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[11px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300">
                                                            <span className="font-semibold text-zinc-900 dark:text-white">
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
                                                            ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400'
                                                            : 'bg-muted text-muted-foreground hover:bg-zinc-200 '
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
                                                            Ditangguhkan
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
                                                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                                        title="Balas Ulasan"
                                                    >
                                                        <MessageSquareReply className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(
                                                                review.id,
                                                            )
                                                        }
                                                        className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                                        title="Hapus Ulasan"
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
                        <div className="border-border bg-muted/40 flex items-center justify-between border-t px-6 py-3.5">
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
                                className="flex items-center gap-1"
                            />
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
