import { Head, Link } from '@inertiajs/react';
import GuestLayout from '@/layouts/GuestLayout';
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

    return (
        <GuestLayout>
            <Head>
                <title>{meta?.title || article.title}</title>
                <meta
                    name="description"
                    content={meta?.description || article.excerpt}
                />
            </Head>

            <div className="container mx-auto max-w-4xl px-4 py-12">
                <Link
                    href="/articles"
                    className="text-muted-foreground hover:text-primary mb-8 inline-flex items-center text-sm transition-colors"
                >
                    <svg
                        className="mr-2 h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 19l-7-7 7-7"
                        />
                    </svg>
                    Kembali ke daftar artikel
                </Link>

                <article className="prose prose-lg dark:prose-invert max-w-none">
                    <header className="mb-10 text-center">
                        {article.category && (
                            <div className="mb-4">
                                <Link
                                    href={`/articles?category=${article.category.slug}`}
                                    className="bg-primary/10 text-primary hover:bg-primary/20 inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold no-underline transition-colors"
                                >
                                    {article.category.name}
                                </Link>
                            </div>
                        )}
                        <div className="text-muted-foreground mb-4 flex items-center justify-center space-x-2 text-sm">
                            {article.published_at && (
                                <span>
                                    {formatDateLong(article.published_at)}
                                </span>
                            )}
                            {article.author && (
                                <>
                                    {article.published_at && <span>•</span>}
                                    <span>
                                        Ditulis oleh {article.author.name}
                                    </span>
                                </>
                            )}
                        </div>
                        <h1 className="mb-6 text-4xl leading-tight font-extrabold tracking-tight md:text-5xl">
                            {article.title}
                        </h1>
                        {article.excerpt && (
                            <p className="text-muted-foreground mx-auto max-w-3xl text-xl leading-relaxed">
                                {article.excerpt}
                            </p>
                        )}
                    </header>

                    {article.cover_image && (
                        <div className="bg-muted mb-12 aspect-video w-full overflow-hidden rounded-2xl shadow-md">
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
                                                  (v) => Number(v.price) || 0,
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
                                                        {embedded.category.name}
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

                {/* Recommended Products Conversion Block */}
                {recommendedProducts.length > 0 && (
                    <section className="mt-16 border-t border-zinc-200 pt-10 dark:border-white/10">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                                    Produk Rekomendasi
                                </h2>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Produk digital pilihan untuk mempraktikkan
                                    panduan ini lebih cepat.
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
                    <section className="mt-14 border-t border-zinc-200 pt-10 dark:border-white/10">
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
                .article-content img { border-radius: 0.5rem; max-width: 100%; height: auto; margin-top: 2rem; margin-bottom: 2rem; }
                .article-content h2 { margin-top: 2.5rem; margin-bottom: 1rem; font-weight: 700; font-size: 1.875rem; }
                .article-content h3 { margin-top: 2rem; margin-bottom: 0.75rem; font-weight: 600; font-size: 1.5rem; }
                .article-content p { margin-bottom: 1.25rem; line-height: 1.75; }
                .article-content ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1.25rem; }
                .article-content ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 1.25rem; }
                .article-content a { color: var(--primary); text-decoration: underline; text-underline-offset: 4px; }
                .dark .article-content a { color: #F85A89; }
                .article-content blockquote { border-left: 4px solid var(--border); padding-left: 1rem; font-style: italic; color: var(--muted-foreground); margin: 1.5rem 0; }
                .article-content pre { background: var(--muted); padding: 1rem; border-radius: 0.5rem; overflow-x: auto; font-family: monospace; font-size: 0.875rem; margin-bottom: 1.25rem; }
                .article-content code { background: var(--muted); padding: 0.2rem 0.4rem; border-radius: 0.25rem; font-family: monospace; font-size: 0.875em; }
            `,
                }}
            />
        </GuestLayout>
    );
}
