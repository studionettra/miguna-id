import { Head, Link } from '@inertiajs/react';
import { ChevronRight, Package } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { formatDateLong } from '@/lib/date';
import member from '@/routes/member';
import type { Paginator } from '@/types';

type ProductUpdate = {
    id: number;
    product_id: number;
    entitlement_id?: number | null;
    version: string | null;
    html_changelog: string;
    published_at: string;
    product: {
        id: number;
        title: string;
        slug: string;
    };
};

export default function UpdatesIndex({
    updates,
}: {
    updates: Paginator<ProductUpdate>;
}) {
    return (
        <>
            <Head title="Pembaruan Produk" />

            <PageHeader
                title="Pembaruan Produk"
                description="Berita dan rilis versi terbaru dari produk yang Anda miliki."
            />

            <div className="space-y-4">
                {updates.data.length === 0 ? (
                    <div className="border-border bg-card text-card-foreground flex flex-col items-center justify-center rounded-2xl border px-6 py-12 text-center shadow-2xs">
                        <div className="bg-muted mb-4 flex size-14 items-center justify-center rounded-2xl text-zinc-400">
                            <Package className="size-7" />
                        </div>
                        <h2 className="text-foreground text-base font-semibold">
                            Belum Ada Pembaruan
                        </h2>
                        <p className="text-muted-foreground mt-1.5 mb-6 max-w-md text-xs leading-relaxed">
                            Pembaruan produk akan muncul di sini ketika produk
                            yang Anda beli merilis versi baru.
                        </p>
                        <Link
                            href="/products"
                            className="inline-flex items-center justify-center rounded-xl bg-[#ED2144] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-[#d4193b]"
                        >
                            Jelajahi Katalog
                        </Link>
                    </div>
                ) : (
                    updates.data.map((update: ProductUpdate) => (
                        <div
                            key={update.id}
                            className="border-border bg-card text-card-foreground overflow-hidden rounded-2xl border shadow-2xs transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
                        >
                            <div className="p-5 sm:p-6">
                                <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div className="min-w-0">
                                        <div className="mb-2 flex flex-wrap items-center gap-2.5">
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                                {update.version || 'Update'}
                                            </span>
                                            <span className="text-muted-foreground text-xs">
                                                {formatDateLong(
                                                    update.published_at,
                                                )}
                                            </span>
                                        </div>
                                        <h2 className="text-foreground text-lg font-bold">
                                            {update.product.title}
                                        </h2>
                                    </div>
                                    <Link
                                        href={
                                            update.entitlement_id
                                                ? `/member/products/${update.entitlement_id}`
                                                : '/member/products'
                                        }
                                        className="border-border bg-muted/40 text-foreground/90 hover:bg-accent inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors"
                                    >
                                        <span>Lihat Produk</span>
                                        <ChevronRight className="size-3.5" />
                                    </Link>
                                </div>

                                <div
                                    className="prose prose-sm prose-zinc dark:prose-invert text-muted-foreground max-w-none"
                                    dangerouslySetInnerHTML={{
                                        __html: update.html_changelog,
                                    }}
                                />
                            </div>
                        </div>
                    ))
                )}
            </div>

            {updates.last_page > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                    {updates.links.map((link: any, idx: number) => (
                        <Link
                            key={idx}
                            href={link.url || '#'}
                            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                                link.active
                                    ? 'bg-[#ED2144] text-white'
                                    : link.url
                                      ? 'border-border bg-card text-card-foreground text-foreground/90 hover:bg-muted/50 border dark:border-zinc-700 dark:hover:bg-zinc-800'
                                      : 'pointer-events-none border border-zinc-200 bg-zinc-50 text-zinc-400 opacity-60 '
                            }`}
                            dangerouslySetInnerHTML={{
                                __html: link.label,
                            }}
                        />
                    ))}
                </div>
            )}
        </>
    );
}

UpdatesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dasbor Member',
            href: member.dashboard(),
        },
        {
            title: 'Pembaruan Produk',
            href: member.updates.index(),
        },
    ],
};
