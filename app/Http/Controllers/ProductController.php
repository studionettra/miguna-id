<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductSlugRedirect;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\Tag;
use App\Services\FunnelAnalyticsService;
use App\Services\OpenGraphImageService;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function welcome(): Response
    {
        $homeContent = HomeContentDefaults::getHomeSections();
        $featuredConfig = $homeContent['featured_section'];
        $selectionMode = (string) ($featuredConfig['selection_mode'] ?? 'featured_first');
        $limit = max(1, min(12, (int) ($featuredConfig['limit'] ?? 6)));

        $baseProductQuery = fn () => Product::with([
            'category:id,name,slug',
            'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
        ])
            ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
            ->where('is_active', true);

        $featuredProducts = $this->selectHomeProducts($baseProductQuery, $selectionMode, $limit);

        $categoriesConfig = $homeContent['categories_section'] ?? [];
        $categorySortBy = (string) ($categoriesConfig['sort_by'] ?? 'products_count_desc');

        $categoriesQuery = Category::query()
            ->where('is_active', true)
            ->whereHas('products', fn ($q) => $q->where('is_active', true))
            ->withCount(['products' => fn ($q) => $q->where('is_active', true)]);

        if ($categorySortBy === 'name_asc') {
            $categoriesQuery->orderBy('name');
        } elseif ($categorySortBy === 'latest') {
            $categoriesQuery->latest('id');
        } else {
            $categoriesQuery->orderByDesc('products_count')->orderBy('name');
        }

        $categories = $categoriesQuery
            ->get(['id', 'name', 'slug', 'description', 'icon'])
            ->map(function (Category $category): array {
                $rawText = html_entity_decode(strip_tags((string) ($category->description ?? '')), ENT_QUOTES | ENT_HTML5, 'UTF-8');
                $cleanText = trim((string) preg_replace('/\s+/', ' ', $rawText));
                $plainDescription = mb_strlen($cleanText) > 140
                    ? rtrim(mb_substr($cleanText, 0, 137)).'...'
                    : $cleanText;

                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'icon' => $category->icon,
                    'plain_description' => $plainDescription,
                    'products_count' => (int) ($category->products_count ?? 0),
                ];
            })
            ->values();

        $featuredProductsByCategory = [];
        $showCategoryTabs = (bool) ($featuredConfig['show_category_tabs'] ?? true);
        if ($showCategoryTabs && $categories->count() > 1) {
            $maxTabs = max(2, min(8, (int) ($featuredConfig['max_category_tabs'] ?? 5)));
            foreach ($categories->take($maxTabs) as $catItem) {
                $catProducts = $this->selectHomeProducts($baseProductQuery, $selectionMode, $limit, $catItem['id']);
                if ($catProducts->isNotEmpty()) {
                    $featuredProductsByCategory[$catItem['slug']] = $catProducts;
                }
            }
        }

        $freeProducts = collect();
        $showFreeTab = (bool) ($featuredConfig['show_free_tab'] ?? true);
        if ($showFreeTab) {
            $freeProductQuery = fn () => $baseProductQuery()->whereHas(
                'variations',
                fn ($q) => $q->where('is_active', true)->where('price', '<=', 0)
            );
            $freeProducts = $this->selectHomeProducts($freeProductQuery, $selectionMode, $limit);
        }

        $heroConfig = $homeContent['hero'] ?? [];
        $heroTags = collect();
        if ((bool) ($heroConfig['show_category_chips'] ?? true) && (string) ($heroConfig['chip_source'] ?? 'categories') === 'tags') {
            $maxHeroChips = max(1, min(8, (int) ($heroConfig['max_category_chips'] ?? 4)));
            $heroTags = Tag::query()
                ->whereHas('products', fn ($q) => $q->where('is_active', true))
                ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
                ->orderByDesc('products_count')
                ->orderBy('name')
                ->take($maxHeroChips)
                ->get(['id', 'name', 'slug'])
                ->map(fn (Tag $tag): array => [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                    'products_count' => (int) ($tag->products_count ?? 0),
                ])
                ->values();
        }

        $availableBundles = ProductBundle::query()
            ->with([
                'products' => fn ($q) => $q->select(['products.id', 'products.title', 'products.slug', 'products.cover_image', 'products.category_id', 'products.is_active']),
                'products.category:id,name',
                'products.variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
            ])
            ->where('is_active', true)
            ->latest()
            ->get()
            ->filter(fn (ProductBundle $bundle): bool => $bundle->isAvailable())
            ->values();

        $hasAvailableBundles = $availableBundles->isNotEmpty();

        $bundlesConfig = $homeContent['bundles_section'] ?? [];
        $homeBundles = collect();
        if ((bool) ($bundlesConfig['enabled'] ?? true)) {
            $bundleLimit = max(1, min(6, (int) ($bundlesConfig['limit'] ?? 3)));
            $homeBundles = $availableBundles->take($bundleLimit)->values();
        }

        $reviewsConfig = $homeContent['reviews_section'] ?? [];
        $homeReviews = collect();
        if ((bool) ($reviewsConfig['enabled'] ?? true)) {
            $reviewLimit = max(3, min(6, (int) ($reviewsConfig['limit'] ?? 3)));
            $minRating = max(1, min(5, (int) ($reviewsConfig['min_rating'] ?? 4)));
            $verifiedOnly = (bool) ($reviewsConfig['verified_only'] ?? true);

            $homeReviews = Review::query()
                ->with(['product:id,title,slug'])
                ->where('is_approved', true)
                ->where('rating', '>=', $minRating)
                ->when($verifiedOnly, fn ($q) => $q->where('is_verified_buyer', true))
                ->whereHas('product', fn ($q) => $q->where('is_active', true))
                ->latest()
                ->take($reviewLimit)
                ->get(['id', 'product_id', 'customer_name', 'rating', 'comment', 'is_verified_buyer', 'created_at']);
        }

        $articlesConfig = $homeContent['articles_section'] ?? [];
        $homeArticles = collect();
        if ((bool) ($articlesConfig['enabled'] ?? true)) {
            $articleLimit = max(3, min(6, (int) ($articlesConfig['limit'] ?? 3)));
            $homeArticles = Article::query()
                ->with(['category:id,name,slug'])
                ->where('is_published', true)
                ->orderByDesc('published_at')
                ->latest('id')
                ->take($articleLimit)
                ->get(['id', 'category_id', 'title', 'slug', 'excerpt', 'cover_image', 'published_at']);
        }

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $rawLogoUrl = trim((string) (SiteSetting::get('logo_url') ?: ''));
        $organizationLogoUrl = $rawLogoUrl !== ''
            ? (str_starts_with($rawLogoUrl, 'http') ? $rawLogoUrl : url($rawLogoUrl))
            : asset('/asset/miguna-logo/miguna-icon.png');

        $organizationSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Organization',
            'name' => $siteName,
            'url' => url('/'),
            'logo' => $organizationLogoUrl,
        ];

        $websiteSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => $siteName,
            'url' => url('/'),
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => url('/products').'?search={search_term_string}',
                'query-input' => 'required name=search_term_string',
            ],
        ];

        $jsonLdSchemas = [$organizationSchema, $websiteSchema];

        $faqSection = $homeContent['faq'] ?? [];
        if ((bool) ($faqSection['enabled'] ?? false) && ! empty($faqSection['items']) && is_array($faqSection['items'])) {
            $faqEntities = [];
            foreach ($faqSection['items'] as $faqItem) {
                $questionText = trim((string) ($faqItem['question'] ?? ''));
                $answerText = trim((string) ($faqItem['answer'] ?? ''));
                if ($questionText !== '' && $answerText !== '') {
                    $faqEntities[] = [
                        '@type' => 'Question',
                        'name' => $questionText,
                        'acceptedAnswer' => [
                            '@type' => 'Answer',
                            'text' => $answerText,
                        ],
                    ];
                }
            }

            if ($faqEntities !== []) {
                $jsonLdSchemas[] = [
                    '@context' => 'https://schema.org',
                    '@type' => 'FAQPage',
                    'mainEntity' => $faqEntities,
                ];
            }
        }

        $seo = $homeContent['seo'];
        $heroMockupMedia = $this->resolveHeroMockupMedia($homeContent['hero']['mockup'] ?? []);

        return Inertia::render('welcome', [
            'featuredProducts' => $featuredProducts,
            'featuredProductsByCategory' => $featuredProductsByCategory,
            'freeProducts' => $freeProducts,
            'categories' => $categories,
            'heroTags' => $heroTags,
            'homeBundles' => $homeBundles,
            'hasAvailableBundles' => $hasAvailableBundles,
            'homeReviews' => $homeReviews,
            'homeArticles' => $homeArticles,
            'homeContent' => $homeContent,
            'heroMockupMedia' => $heroMockupMedia,
        ])
            ->withViewData(['meta' => [
                'title' => (string) ($seo['meta_title'] ?? ''),
                'description' => (string) ($seo['meta_description'] ?? ''),
                'canonical' => url('/'),
                'json_ld' => $jsonLdSchemas,
            ]]);
    }

    /**
     * Select active products for the homepage according to the configured selection mode.
     *
     * @param  callable(): Builder<Product>  $baseProductQuery
     * @return EloquentCollection<int, Product>
     */
    private function selectHomeProducts(callable $baseProductQuery, string $selectionMode, int $limit, ?int $categoryId = null): EloquentCollection
    {
        $scopedQuery = fn () => $baseProductQuery()->when(
            $categoryId !== null,
            fn ($q) => $q->where('category_id', $categoryId)
        );

        if ($selectionMode === 'latest') {
            return $scopedQuery()
                ->latest()
                ->take($limit)
                ->get();
        }

        if ($selectionMode === 'featured_only') {
            return $scopedQuery()
                ->where('is_featured', true)
                ->orderByRaw('CASE WHEN featured_order IS NULL THEN 1 ELSE 0 END ASC')
                ->orderBy('featured_order')
                ->latest()
                ->take($limit)
                ->get();
        }

        // featured_first: prioritize featured products, then fill remaining slots with latest active products
        $featuredProducts = $scopedQuery()
            ->where('is_featured', true)
            ->orderByRaw('CASE WHEN featured_order IS NULL THEN 1 ELSE 0 END ASC')
            ->orderBy('featured_order')
            ->latest()
            ->take($limit)
            ->get();

        $remaining = $limit - $featuredProducts->count();
        if ($remaining > 0) {
            $excludeIds = $featuredProducts->pluck('id')->all();
            $fallbackProducts = $scopedQuery()
                ->when($excludeIds !== [], fn ($q) => $q->whereNotIn('id', $excludeIds))
                ->latest()
                ->take($remaining)
                ->get();

            return $featuredProducts->concat($fallbackProducts);
        }

        return $featuredProducts;
    }

    public function index(Request $request): Response
    {
        $query = Product::with([
            'category',
            'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
            'tags',
        ])
            ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
            ->where('is_active', true);

        $search = mb_substr($this->queryString($request, 'search'), 0, 120);
        if ($search !== '') {
            $terms = $this->extractSearchTerms($search);
            foreach ($terms as $term) {
                $escapedTerm = $this->escapeLike($term);
                $query->where(function ($q) use ($escapedTerm): void {
                    $q->where('title', 'like', "%{$escapedTerm}%")
                        ->orWhere('description', 'like', "%{$escapedTerm}%")
                        ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$escapedTerm}%"))
                        ->orWhereHas('tags', fn ($tq) => $tq->where('name', 'like', "%{$escapedTerm}%"));
                });
            }
        }

        $category = $this->queryString($request, 'category');
        if ($category !== '') {
            $query->whereHas('category', function ($q) use ($category) {
                $q->where('slug', $category)->orWhere('id', $category);
            });
        }

        $tag = $this->queryString($request, 'tag');
        if ($tag !== '') {
            $query->whereHas('tags', function ($q) use ($tag): void {
                $q->where('slug', $tag)->orWhere('name', $tag);
            });
        }

        $minPriceRaw = $this->queryFloat($request, 'min_price');
        $maxPriceRaw = $this->queryFloat($request, 'max_price');
        $minPrice = $minPriceRaw !== null ? max(0.0, $minPriceRaw) : null;
        $maxPrice = $maxPriceRaw !== null ? max(0.0, $maxPriceRaw) : null;

        if ($minPrice !== null || $maxPrice !== null) {
            $query->whereHas('variations', function ($q) use ($minPrice, $maxPrice): void {
                $q->where('is_active', true)
                    ->when($minPrice !== null, fn ($vq) => $vq->where('price', '>=', $minPrice))
                    ->when($maxPrice !== null, fn ($vq) => $vq->where('price', '<=', $maxPrice));
            });
        }

        $minRatingRaw = $this->queryFloat($request, 'min_rating');
        $minRating = $minRatingRaw !== null ? max(0.0, min(5.0, $minRatingRaw)) : null;
        if ($minRating !== null && $minRating > 0) {
            $query->whereRaw(
                '(SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE reviews.product_id = products.id AND reviews.is_approved = 1) >= CAST(? AS DECIMAL(4,2))',
                [$minRating]
            );
        }

        $sort = $this->queryString($request, 'sort', 'latest');
        if ($sort === 'price_asc') {
            $query->withMin(['variations' => fn ($vq) => $vq->where('is_active', true)], 'price')
                ->orderBy('variations_min_price', 'asc');
        } elseif ($sort === 'price_desc') {
            $query->withMax(['variations' => fn ($vq) => $vq->where('is_active', true)], 'price')
                ->orderBy('variations_max_price', 'desc');
        } elseif ($sort === 'rating_desc') {
            $query->orderByDesc('reviews_avg_rating')->latest();
        } elseif ($sort === 'popular') {
            $query->withCount(['orderItems as sales_count' => function ($q): void {
                $q->whereHas('order', fn ($oq) => $oq->where('status', 'paid'));
            }])->orderByDesc('sales_count')->latest();
        } elseif ($sort === 'name_asc') {
            $query->orderBy('title', 'asc');
        } else {
            $query->latest();
        }

        $products = $query->paginate(12)->withQueryString();

        $categories = Category::query()
            ->where('is_active', true)
            ->whereHas('products', fn ($q) => $q->where('is_active', true))
            ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
            ->orderByDesc('products_count')
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $tags = Tag::query()
            ->whereHas('products', fn ($q) => $q->where('is_active', true))
            ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $hasFilters = $search !== ''
            || $category !== ''
            || $tag !== ''
            || $minPrice !== null
            || $maxPrice !== null
            || ($minRating !== null && $minRating > 0)
            || ($sort !== 'latest');

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        $meta = [
            'title' => TitlebarHelper::format('Katalog Produk Digital'),
            'description' => 'Jelajahi koleksi worksheet PDF anak, template Google Sheet UMKM, template desain Canva, dan web app siap pakai dari '.$siteName.'.',
            'canonical' => route('products.index'),
        ];

        if ($hasFilters) {
            $meta['robots'] = 'noindex, follow';
        }

        return Inertia::render('Products/Index', [
            'products' => $products,
            'categories' => $categories,
            'tags' => $tags,
            'filters' => [
                'search' => $search,
                'category' => $category,
                'tag' => $tag,
                'min_price' => $minPrice !== null ? (string) $minPrice : '',
                'max_price' => $maxPrice !== null ? (string) $maxPrice : '',
                'min_rating' => $minRating !== null ? (string) $minRating : '',
                'sort' => $sort,
            ],
        ])
            ->withViewData(['meta' => $meta]);
    }

    public function show(Request $request, string $slug): Response|RedirectResponse
    {
        $canPreviewDraft = auth()->check()
            && auth()->user()->isStaff()
            && auth()->user()->hasPermission('manage-content');

        $product = Product::with([
            'category',
            'tags',
            'images',
            'variations' => function ($q) use ($canPreviewDraft) {
                if (! $canPreviewDraft) {
                    $q->where('is_active', true);
                }
            },
            'updates' => function ($q) {
                $q->with('productVariation:id,name')->published()->orderBy('published_at', 'desc');
            },
            'reviews' => function ($q) {
                $q->where('is_approved', true)->latest();
            },
            'questions' => function ($q): void {
                $q->where('is_published', true)->whereNotNull('answer')->latest('answered_at');
            },
        ])
            ->where('slug', $slug)
            ->when(! $canPreviewDraft, fn ($q) => $q->where('is_active', true))
            ->first();

        if (! $product) {
            $redirect = ProductSlugRedirect::query()
                ->where('old_slug', $slug)
                ->with(['product' => fn ($q) => $q->when(! $canPreviewDraft, fn ($pq) => $pq->where('is_active', true))])
                ->first();

            if ($redirect?->product) {
                $targetUrl = route('products.show', $redirect->product->slug);
                $queryString = $request->getQueryString();
                if (is_string($queryString) && $queryString !== '') {
                    $targetUrl .= '?'.$queryString;
                }

                return redirect()->to($targetUrl, 301);
            }

            abort(404);
        }

        $product->updates->makeHidden(['changelog']);

        $relatedProducts = Product::with([
            'category:id,name,slug',
            'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
        ])
            ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->where('is_active', true)
            ->latest()
            ->take(3)
            ->get();

        $reviews = $product->reviews;
        $reviewsCount = $reviews->count();
        $averageRating = $reviewsCount > 0 ? round($reviews->avg('rating'), 1) : 0;
        $ratingBreakdown = [
            5 => $reviews->where('rating', 5)->count(),
            4 => $reviews->where('rating', 4)->count(),
            3 => $reviews->where('rating', 3)->count(),
            2 => $reviews->where('rating', 2)->count(),
            1 => $reviews->where('rating', 1)->count(),
        ];

        $eligibleOrderItemId = null;
        $ownedEntitlements = [];
        if (auth()->check()) {
            $eligibleItem = OrderItem::where('product_id', $product->id)
                ->whereHas('order', function ($q) {
                    $q->where('user_id', auth()->id())->where('status', 'paid');
                })
                ->whereDoesntHave('review')
                ->first();

            $eligibleOrderItemId = $eligibleItem?->id;

            $ownedEntitlements = Entitlement::query()
                ->where('user_id', auth()->id())
                ->where('product_id', $product->id)
                ->active()
                ->pluck('id', 'product_variation_id')
                ->all();
        }

        $bundles = $product->bundles()
            ->where('is_active', true)
            ->with(['products.variations' => function ($vq) {
                $vq->where('is_active', true)->orderBy('price')->orderBy('id');
            }])
            ->get()
            ->filter(fn ($b) => $b->isAvailable())
            ->values();

        $plainDescription = trim(html_entity_decode(
            preg_replace('/\s+/', ' ', strip_tags((string) ($product->meta_description ?: $product->description))) ?? '',
            ENT_QUOTES | ENT_HTML5,
            'UTF-8'
        ));
        $seoDescription = mb_strlen($plainDescription) > 160
            ? Str::limit($plainDescription, 157, '...', preserveWords: true)
            : $plainDescription;
        $seoTitle = trim((string) ($product->meta_title ?: ''));
        $productUrl = route('products.show', $product->slug);
        $ogImage = app(OpenGraphImageService::class)->resolveForPublicCover($product->cover_image);
        $imageUrl = $product->cover_image
            ? asset(Storage::url($product->cover_image))
            : $ogImage['url'];
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        $activeVariations = $product->variations->where('is_active', true);
        $productSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            'name' => $product->title,
            'sku' => $product->slug,
            'description' => $seoDescription,
            'image' => [$imageUrl],
            'url' => $productUrl,
            'brand' => [
                '@type' => 'Brand',
                'name' => $siteName,
            ],
        ];

        if ($product->category?->name) {
            $productSchema['category'] = $product->category->name;
        }

        if ($activeVariations->count() > 1) {
            $productSchema['offers'] = [
                '@type' => 'AggregateOffer',
                'priceCurrency' => 'IDR',
                'lowPrice' => (float) $activeVariations->min('price'),
                'highPrice' => (float) $activeVariations->max('price'),
                'offerCount' => $activeVariations->count(),
                'availability' => 'https://schema.org/InStock',
                'url' => $productUrl,
                'seller' => [
                    '@type' => 'Organization',
                    'name' => $siteName,
                ],
            ];
        } elseif ($activeVariations->count() === 1) {
            $productSchema['offers'] = [
                '@type' => 'Offer',
                'priceCurrency' => 'IDR',
                'price' => (float) $activeVariations->first()->price,
                'availability' => 'https://schema.org/InStock',
                'url' => $productUrl,
                'seller' => [
                    '@type' => 'Organization',
                    'name' => $siteName,
                ],
            ];
        }

        if ($reviewsCount > 0) {
            $productSchema['aggregateRating'] = [
                '@type' => 'AggregateRating',
                'ratingValue' => $averageRating,
                'reviewCount' => $reviewsCount,
            ];
        }

        $breadcrumbSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                [
                    '@type' => 'ListItem',
                    'position' => 1,
                    'name' => 'Beranda',
                    'item' => url('/'),
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 2,
                    'name' => 'Katalog Produk',
                    'item' => route('products.index'),
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 3,
                    'name' => $product->title,
                    'item' => $productUrl,
                ],
            ],
        ];

        if (! auth()->user()?->isStaff()) {
            app(FunnelAnalyticsService::class)->record(
                'product_view',
                productId: $product->id,
                userId: auth()->id() ? (int) auth()->id() : null
            );
        }

        $lowestActivePrice = $activeVariations->isNotEmpty()
            ? (float) $activeVariations->min('price')
            : null;

        return Inertia::render('Products/Show', [
            'product' => $product,
            'relatedProducts' => $relatedProducts,
            'bundles' => $bundles,
            'reviews' => $reviews,
            'reviewsStats' => [
                'average' => $averageRating,
                'count' => $reviewsCount,
                'breakdown' => $ratingBreakdown,
            ],
            'eligibleOrderItemId' => $eligibleOrderItemId,
            'ownedEntitlements' => $ownedEntitlements,
        ])
            ->withViewData(['meta' => [
                'title' => $seoTitle !== '' ? $seoTitle : TitlebarHelper::format($product->title),
                'description' => $seoDescription,
                'image' => $ogImage['url'],
                'image_width' => $ogImage['width'],
                'image_height' => $ogImage['height'],
                'image_type' => $ogImage['type'],
                'image_alt' => $product->title,
                'type' => 'product',
                'price_amount' => $lowestActivePrice,
                'price_currency' => 'IDR',
                'canonical' => $productUrl,
                'json_ld' => [$productSchema, $breadcrumbSchema],
            ]]);
    }

    /**
     * Live search autocomplete suggestions for products and articles in the storefront header.
     */
    public function suggestions(Request $request): JsonResponse
    {
        $rawQuery = $request->query('q', '');
        $query = is_scalar($rawQuery) ? mb_substr(trim((string) $rawQuery), 0, 120) : '';
        if (mb_strlen($query) < 2) {
            return response()->json([
                'products' => [],
                'articles' => [],
            ]);
        }

        $terms = $this->extractSearchTerms($query);

        $productsQuery = Product::query()
            ->with(['category:id,name', 'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')])
            ->where('is_active', true);

        foreach ($terms as $term) {
            $escapedTerm = $this->escapeLike($term);
            $productsQuery->where(function ($q) use ($escapedTerm): void {
                $q->where('title', 'like', "%{$escapedTerm}%")
                    ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$escapedTerm}%"))
                    ->orWhereHas('tags', fn ($tq) => $tq->where('name', 'like', "%{$escapedTerm}%"));
            });
        }

        $products = $productsQuery
            ->latest()
            ->limit(5)
            ->get()
            ->map(function (Product $product): array {
                $minPrice = $product->variations->first()?->price;

                return [
                    'id' => $product->id,
                    'title' => $product->title,
                    'slug' => $product->slug,
                    'cover_image' => $product->cover_image,
                    'category_name' => $product->category?->name,
                    'min_price' => $minPrice !== null ? (float) $minPrice : null,
                ];
            })
            ->values();

        $escapedQuery = $this->escapeLike($query);
        $articles = Article::query()
            ->where('is_published', true)
            ->where('title', 'like', "%{$escapedQuery}%")
            ->latest()
            ->limit(3)
            ->get(['id', 'title', 'slug'])
            ->map(fn (Article $article): array => [
                'id' => $article->id,
                'title' => $article->title,
                'slug' => $article->slug,
            ])
            ->values();

        return response()->json([
            'products' => $products,
            'articles' => $articles,
        ]);
    }

    /**
     * Split, deduplicate, and bound search terms to prevent excessive LIKE subqueries.
     *
     * @return list<string>
     */
    private function extractSearchTerms(string $search): array
    {
        $terms = array_filter(preg_split('/\s+/', trim($search)) ?: [], static fn (string $term): bool => $term !== '');

        return array_slice(array_values(array_unique($terms)), 0, 6);
    }

    private function escapeLike(string $value): string
    {
        return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
    }

    /**
     * Resolve the active Hero mockup media and apply automatic fallback to interactive mode if unavailable.
     *
     * @param  array<string, mixed>  $mockup
     * @return array{
     *     active_mode: string,
     *     image_url: ?string,
     *     alt: string,
     *     href: ?string,
     *     is_external: bool,
     *     show_browser_frame: bool
     * }
     */
    private function resolveHeroMockupMedia(array $mockup): array
    {
        $imageConfig = is_array($mockup['image'] ?? null) ? $mockup['image'] : [];
        $showBrowserFrame = (bool) ($imageConfig['show_browser_frame'] ?? true);

        $fallback = [
            'active_mode' => 'interactive',
            'image_url' => null,
            'alt' => '',
            'href' => null,
            'is_external' => false,
            'show_browser_frame' => $showBrowserFrame,
            'featured_products_items' => [],
        ];

        if (! ($mockup['enabled'] ?? true)) {
            return $fallback;
        }

        $mode = (string) ($mockup['mode'] ?? 'interactive');

        if ($mode === 'featured_products') {
            $resolvedItems = $this->resolveHeroFeaturedProducts($mockup['featured_products'] ?? []);

            if ($resolvedItems === []) {
                return $fallback;
            }

            return [
                'active_mode' => 'featured_products',
                'image_url' => null,
                'alt' => '',
                'href' => null,
                'is_external' => false,
                'show_browser_frame' => false,
                'featured_products_items' => $resolvedItems,
            ];
        }

        if ($mode !== 'image') {
            return $fallback;
        }

        $sourceType = (string) ($imageConfig['source_type'] ?? 'product');
        $altText = trim((string) ($imageConfig['alt_text'] ?? ''));
        $linkHref = trim((string) ($imageConfig['link_href'] ?? ''));
        $useProductLink = (bool) ($imageConfig['use_product_link'] ?? true);

        if ($sourceType === 'product') {
            $productId = $imageConfig['product_id'] ?? null;
            if (! is_numeric($productId) || (int) $productId <= 0) {
                return $fallback;
            }

            $product = Product::query()
                ->whereKey((int) $productId)
                ->where('is_active', true)
                ->whereNotNull('cover_image')
                ->where('cover_image', '!=', '')
                ->first(['id', 'title', 'slug', 'cover_image']);

            if ($product === null) {
                return $fallback;
            }

            $resolvedHref = $linkHref !== ''
                ? $linkHref
                : ($useProductLink ? route('products.show', $product->slug, false) : null);

            return [
                'active_mode' => 'image',
                'image_url' => '/storage/'.ltrim($product->cover_image, '/'),
                'alt' => $altText !== '' ? $altText : $product->title,
                'href' => $resolvedHref,
                'is_external' => $resolvedHref !== null && preg_match('/^https?:\/\//i', $resolvedHref) === 1,
                'show_browser_frame' => $showBrowserFrame,
                'featured_products_items' => [],
            ];
        }

        $uploadedPath = trim((string) ($imageConfig['uploaded_path'] ?? ''));
        if ($uploadedPath === '' || ! Storage::disk('public')->exists($uploadedPath)) {
            return $fallback;
        }

        $resolvedHref = $linkHref !== '' ? $linkHref : null;

        return [
            'active_mode' => 'image',
            'image_url' => '/storage/'.ltrim($uploadedPath, '/'),
            'alt' => $altText !== '' ? $altText : (trim((string) ($mockup['title'] ?? '')) ?: 'Pratinjau produk digital'),
            'href' => $resolvedHref,
            'is_external' => $resolvedHref !== null && preg_match('/^https?:\/\//i', $resolvedHref) === 1,
            'show_browser_frame' => $showBrowserFrame,
            'featured_products_items' => [],
        ];
    }

    /**
     * Resolve curated products for the Hero 3-product selector card.
     *
     * @param  array<string, mixed>  $featuredConfig
     * @return array<int, array<string, mixed>>
     */
    private function resolveHeroFeaturedProducts(array $featuredConfig): array
    {
        $rawItems = is_array($featuredConfig['items'] ?? null) ? $featuredConfig['items'] : [];
        $slotConfigs = [];
        $productIds = [];

        foreach (array_slice($rawItems, 0, 3) as $item) {
            if (! is_array($item)) {
                continue;
            }

            $productId = $item['product_id'] ?? null;
            if (! is_numeric($productId) || (int) $productId <= 0) {
                continue;
            }

            $intId = (int) $productId;
            if (in_array($intId, $productIds, true)) {
                continue;
            }

            $productIds[] = $intId;
            $slotConfigs[] = [
                'product_id' => $intId,
                'tab_title' => trim((string) ($item['tab_title'] ?? '')),
                'tab_subtitle' => trim((string) ($item['tab_subtitle'] ?? '')),
            ];
        }

        if ($productIds === []) {
            return [];
        }

        $products = Product::query()
            ->with([
                'category:id,name',
                'variations' => fn ($query) => $query->where('is_active', true)->select(['id', 'product_id', 'price']),
            ])
            ->whereIn('id', $productIds)
            ->where('is_active', true)
            ->get(['id', 'category_id', 'title', 'slug', 'description', 'meta_description', 'demo_url'])
            ->keyBy('id');

        $resolved = [];

        foreach ($slotConfigs as $slot) {
            $product = $products->get($slot['product_id']);
            if ($product === null) {
                continue;
            }

            $categoryName = $product->category->name ?? 'Produk Digital';
            $rawDescription = filled($product->meta_description)
                ? (string) $product->meta_description
                : trim(preg_replace('/\s+/', ' ', strip_tags((string) ($product->description ?? ''))) ?? '');

            $cleanDescription = mb_strlen($rawDescription) > 160
                ? rtrim(mb_substr($rawDescription, 0, 157)).'...'
                : $rawDescription;

            $activeVariations = $product->variations;
            $minPrice = $activeVariations->isNotEmpty() ? (float) $activeVariations->min('price') : null;
            $demoUrl = trim((string) ($product->demo_url ?? ''));
            $validDemoUrl = ($demoUrl !== '' && preg_match('/^https?:\/\//i', $demoUrl) === 1 && filter_var($demoUrl, FILTER_VALIDATE_URL) !== false)
                ? $demoUrl
                : null;

            $resolved[] = [
                'id' => $product->id,
                'slug' => $product->slug,
                'title' => $product->title,
                'category_name' => $categoryName,
                'description' => $cleanDescription,
                'min_price' => $minPrice,
                'variations_count' => $activeVariations->count(),
                'demo_url' => $validDemoUrl,
                'href' => route('products.show', $product->slug, false),
                'tab_title' => $slot['tab_title'] !== '' ? $slot['tab_title'] : $product->title,
                'tab_subtitle' => $slot['tab_subtitle'] !== '' ? $slot['tab_subtitle'] : $categoryName,
            ];
        }

        return $resolved;
    }
}
