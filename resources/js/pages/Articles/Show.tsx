import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import GuestLayout from '@/layouts/GuestLayout';
import { SocialShareButtons } from '@/components/social-share-buttons';
import { formatDateLong } from '@/lib/date';

interface Author {
    id: number;
    name: string;
}

interface Category {
    id: number;
    name: string;
    slug: string;
}

interface Article {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    cover_image: string | null;
    published_at: string;
    author: Author | null;
    category?: Category | null;
}

interface RecommendedProduct {
    id: number;
    title: string;
    slug: string;
    cover_image: string | null;
    category?: Category | null;
    variations?: Array<{ id: number; price: number }>;
}

export default function ArticleShow({
    article,
    relatedArticles = [],
    recommendedProducts = [],
    embeddedProducts = {},
    meta,
}: {
    article: Article;
    relatedArticles?: Article[];
    recommendedProducts?: RecommendedProduct[];
    embeddedProducts?: Record<string, RecommendedProduct>;
    meta?: any;
}) {
    const formatPrice = (price: number) =>
        `Rp ${new Intl.NumberFormat('id-ID').format(price)}`;

    const articleShareUrl = (() => {
        if (meta?.canonical) {
            const refParam =
                typeof window !== 'undefined'
                    ? new URLSearchParams(window.location.search).get('ref')
                    : null;
            if (refParam) {
                try {
                    const parsed = new URL(meta.canonical);
                    parsed.searchParams.set('ref', refParam);
                    return parsed.toString();
                } catch {
                    return String(meta.canonical);
                }
            }
            return String(meta.canonical);
        }

        return typeof window !== 'undefined'
            ? `${window.location.origin}/articles/${article.slug}`
            : '';
    })();

    return (
        <GuestLayout>
            <Head>
                <title>{meta?.title || article.title}</title>
                <meta
                    name="description"
                    content={meta?.description || article.excerpt}
                />
            </Head>

            <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 md:pt-12 md:pb-20 lg:px-8">
                <div className="mx-auto max-w-3xl">
                    <Link
                        href="/articles"
                        className="mb-8 inline-flex items-center text-sm font-medium text-zinc-500 transition-colors hover:text-[#ED2144] dark:text-[#a1ae9e] dark:hover:text-[#F85A89]"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Kembali ke daftar artikel
                    </Link>

                    <article className="prose prose-zinc dark:prose-invert max-w-none">
                        <header className="not-prose mb-8 sm:mb-10">
                            {article.category && (
                                <div className="mb-3">
                                    <Link
                                        href={`/articles?category=${article.category.slug}`}
                                        className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-rose-100 dark:bg-rose-950/40 dark:text-[#F85A89]"
                                    >
                                        {article.category.name}
                                    </Link>
                                </div>
                            )}
                            <h1 className="text-3xl leading-[1.18] font-extrabold tracking-tight text-zinc-900 sm:text-4xl dark:text-white">
                                {article.title}
                            </h1>
                            {article.excerpt && (
                                <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-[#a1ae9e]">
                                    {article.excerpt}
                                </p>
                            )}
                            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-200/80 pt-4 text-xs font-medium text-zinc-500 dark:border-white/10 dark:text-[#a1ae9e]">
                                {article.published_at && (
                                    <span>
                                        {formatDateLong(article.published_at)}
                                    </span>
                                )}
                                {article.author && (
                                    <>
                                        {article.published_at && (
                                            <span>&bull;</span>
                                        )}
                                        <span>
                                            Ditulis oleh {article.author.name}
                                        </span>
                                    </>
                                )}
                            </div>
                        </header>

                        {article.cover_image && (
                            <div className="not-prose mb-10 aspect-video w-full overflow-hidden rounded-3xl border border-zinc-200/80 bg-zinc-100 shadow-xs dark:border-white/10 dark:bg-[#1e281d]">
                                <img
                                    src={`/storage/${article.cover_image}`}
                                    alt={article.title}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        )}

                        <div className="article-content">
                            {article.content
                                .split(/(\[\[product:[a-z0-9-]+\]\])/gi)
                                .map((segment, index) => {
                                    const match = segment.match(
                                        /^\[\[product:([a-z0-9-]+)\]\]$/i,
                                    );
                                    if (!match) {
                                        return (
                                            <div
                                                key={index}
                                                dangerouslySetInnerHTML={{
                                                    __html: segment,
                                                }}
                                            />
                                        );
                                    }
                                    const slug = match[1].toLowerCase();
                                    const embedded = embeddedProducts[slug];
                                    if (!embedded) {
                                        return null;
                                    }
                                    const minPrice =
                                        embedded.variations &&
                                        embedded.variations.length > 0
                                            ? Math.min(
                                                  ...embedded.variations.map(
                                                      (v) =>
                                                          Number(v.price) || 0,
                                                  ),
                                              )
                                            : null;
                                    return (
                                        <div
                                            key={`${slug}-${index}`}
                                            className="not-prose my-6 flex flex-col justify-between gap-4 rounded-2xl border border-rose-200/70 bg-rose-50/40 p-4 sm:flex-row sm:items-center dark:border-rose-900/40 dark:bg-rose-950/20"
                                        >
                                            <div className="flex items-center gap-4">
                                                {embedded.cover_image && (
                                                    <img
                                                        src={`/storage/${embedded.cover_image}`}
                                                        alt={embedded.title}
                                                        className="h-16 w-24 shrink-0 rounded-xl object-cover"
                                                    />
                                                )}
                                                <div>
                                                    {embedded.category && (
                                                        <span className="text-[11px] font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                                            {
                                                                embedded
                                                                    .category
                                                                    .name
                                                            }
                                                        </span>
                                                    )}
                                                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                                                        {embedded.title}
                                                    </h4>
                                                    {minPrice !== null && (
                                                        <p className="mt-0.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                                                            {minPrice === 0
                                                                ? 'Gratis'
                                                                : `Mulai ${formatPrice(minPrice)}`}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <Link
                                                href={`/products/${embedded.slug}`}
                                                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#ED2144] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#d61a3b]"
                                            >
                                                Lihat Produk
                                            </Link>
                                        </div>
                                    );
                                })}
                        </div>
                    </article>

                    <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#141c13]">
                        <span className="text-xs font-bold tracking-wider text-zinc-600 uppercase dark:text-[#a1ae9e]">
                            Bagikan Artikel
                        </span>
                        <SocialShareButtons
                            title={article.title}
                            url={articleShareUrl}
                            contentType="article"
                            contentSlug={article.slug}
                            includeThreads
                        />
                    </div>
                </div>

                {/* Recommended Products Conversion Block */}
                {recommendedProducts.length > 0 && (
                    <section className="mx-auto mt-14 max-w-5xl border-t border-zinc-200 pt-10 dark:border-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                                    Produk Rekomendasi
                                </h2>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Produk digital terkait untuk langsung
                                    mempraktikkan panduan ini.
                                </p>
                            </div>
                            <Link
                                href="/products"
                                className="text-sm font-medium text-[#ED2144] hover:underline dark:text-[#F85A89]"
                            >
                                Lihat Katalog &rarr;
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {recommendedProducts.map((product) => {
                                const minPrice =
                                    product.variations &&
                                    product.variations.length > 0
                                        ? Math.min(
                                              ...product.variations.map(
                                                  (v) => Number(v.price) || 0,
                                              ),
                                          )
                                        : null;

                                return (
                                    <Link
                                        key={product.id}
                                        href={`/products/${product.slug}`}
                                        className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-[#141c13]"
                                    >
                                        <div className="aspect-video w-full overflow-hidden bg-zinc-100 dark:bg-[#1e281d]">
                                            {product.cover_image ? (
                                                <img
                                                    src={`/storage/${product.cover_image}`}
                                                    alt={product.title}
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                                                    Tidak ada gambar
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-1 flex-col p-4">
                                            {product.category && (
                                                <span className="mb-1 text-xs font-medium text-[#ED2144] dark:text-[#F85A89]">
                                                    {product.category.name}
                                                </span>
                                            )}
                                            <h3 className="line-clamp-2 text-base font-semibold text-zinc-900 dark:text-white">
                                                {product.title}
                                            </h3>
                                            <div className="mt-auto pt-3 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                                                {minPrice !== null
                                                    ? minPrice === 0
                                                        ? 'Gratis'
                                                        : `Mulai ${formatPrice(minPrice)}`
                                                    : 'Lihat Detail'}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Related Articles Block */}
                {relatedArticles.length > 0 && (
                    <section className="mx-auto mt-14 max-w-5xl border-t border-zinc-200 pt-10 dark:border-white/10">
                        <h2 className="mb-6 text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                            Artikel Lainnya
                        </h2>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {relatedArticles.map((related) => (
                                <Link
                                    key={related.id}
                                    href={`/articles/${related.slug}`}
                                    className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-white/10 dark:bg-[#141c13]"
                                >
                                    {related.category && (
                                        <span className="mb-2 inline-block text-xs font-semibold text-[#ED2144] dark:text-[#F85A89]">
                                            {related.category.name}
                                        </span>
                                    )}
                                    <h3 className="line-clamp-2 text-base font-semibold text-zinc-900 group-hover:text-[#ED2144] dark:text-white dark:group-hover:text-[#F85A89]">
                                        {related.title}
                                    </h3>
                                    {related.excerpt && (
                                        <p className="text-muted-foreground mt-2 line-clamp-2 text-xs">
                                            {related.excerpt}
                                        </p>
                                    )}
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {/* Trix Editor CSS adjustments if needed */}
            <style
                dangerouslySetInnerHTML={{
                    __html: `
                .article-content { overflow-wrap: break-word; }
                .article-content img { border-radius: 1rem; max-width: 100%; height: auto; margin-top: 1.75rem; margin-bottom: 1.75rem; }
                .article-content h2 { margin-top: 2.25rem; margin-bottom: 0.75rem; font-weight: 700; font-size: 1.5rem; line-height: 1.3; }
                .article-content h3 { margin-top: 1.75rem; margin-bottom: 0.5rem; font-weight: 600; font-size: 1.25rem; line-height: 1.35; }
                .article-content p { margin-bottom: 1.15rem; font-size: 1rem; line-height: 1.8; }
                .article-content ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1.15rem; }
                .article-content ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 1.15rem; }
                .article-content a { color: var(--primary); text-decoration: underline; text-underline-offset: 4px; overflow-wrap: anywhere; }
                .dark .article-content a { color: #F85A89; }
                .article-content table { display: block; width: 100%; overflow-x: auto; }
                .article-content blockquote { border-left: 4px solid var(--border); padding-left: 1rem; font-style: italic; color: var(--muted-foreground); margin: 1.5rem 0; }
                .article-content pre { background: var(--muted); padding: 1rem; border-radius: 0.75rem; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.875rem; margin-bottom: 1.25rem; }
                .article-content code { background: var(--muted); padding: 0.2rem 0.4rem; border-radius: 0.25rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.875em; }
            `,
                }}
            />
        </GuestLayout>
    );
}
