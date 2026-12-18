<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\SiteSetting;
use App\Models\Tag;
use App\Services\FunnelAnalyticsService;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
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

        $baseProductQuery = fn () => Product::with(['category', 'variations'])
            ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
            ->where('is_active', true);

        if ($selectionMode === 'latest') {
            $featuredProducts = $baseProductQuery()
                ->latest()
                ->take($limit)
                ->get();
        } elseif ($selectionMode === 'featured_only') {
            $featuredProducts = $baseProductQuery()
                ->where('is_featured', true)
                ->orderByRaw('CASE WHEN featured_order IS NULL THEN 1 ELSE 0 END ASC')
                ->orderBy('featured_order')
                ->latest()
                ->take($limit)
                ->get();
        } else {
            // featured_first: prioritize featured products, then fill remaining slots with latest active products
            $featuredProducts = $baseProductQuery()
                ->where('is_featured', true)
                ->orderByRaw('CASE WHEN featured_order IS NULL THEN 1 ELSE 0 END ASC')
                ->orderBy('featured_order')
                ->latest()
                ->take($limit)
                ->get();

            $remaining = $limit - $featuredProducts->count();
            if ($remaining > 0) {
                $excludeIds = $featuredProducts->pluck('id')->all();
                $fallbackProducts = $baseProductQuery()
                    ->when($excludeIds !== [], fn ($q) => $q->whereNotIn('id', $excludeIds))
                    ->latest()
                    ->take($remaining)
                    ->get();

                $featuredProducts = $featuredProducts->concat($fallbackProducts);
            }
        }

        $categories = Category::where('is_active', true)->withCount(['products' => function ($q) {
            $q->where('is_active', true);
        }])->get();

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        $organizationSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Organization',
            'name' => $siteName,
            'url' => url('/'),
            'logo' => asset('/asset/miguna-logo/miguna-icon.png'),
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

        $seo = $homeContent['seo'];
        $heroMockupMedia = $this->resolveHeroMockupMedia($homeContent['hero']['mockup'] ?? []);

        return Inertia::render('welcome', [
            'featuredProducts' => $featuredProducts,
            'categories' => $categories,
            'homeContent' => $homeContent,
            'heroMockupMedia' => $heroMockupMedia,
        ])
            ->withViewData(['meta' => [
                'title' => (string) ($seo['meta_title'] ?? ''),
                'description' => (string) ($seo['meta_description'] ?? ''),
                'canonical' => url('/'),
                'json_ld' => [$organizationSchema, $websiteSchema],
            ]]);
    }

    public function index(Request $request): Response
    {
        $query = Product::with(['category', 'variations', 'tags'])
            ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
            ->where('is_active', true);

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $terms = array_values(array_filter(preg_split('/\s+/', $search) ?: []));
            foreach ($terms as $term) {
                $query->where(function ($q) use ($term): void {
                    $q->where('title', 'like', "%{$term}%")
                        ->orWhere('description', 'like', "%{$term}%")
                        ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$term}%"))
                        ->orWhereHas('tags', fn ($tq) => $tq->where('name', 'like', "%{$term}%"));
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

        $categories = Category::where('is_active', true)->withCount(['products' => function ($q) {
            $q->where('is_active', true);
        }])->get();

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

    public function show(string $slug): Response
    {
        $isAdmin = auth()->check() && auth()->user()->role === 'admin';

        $product = Product::with([
            'category',
            'tags',
            'images',
            'variations' => function ($q) use ($isAdmin) {
                if (! $isAdmin) {
                    $q->where('is_active', true);
                }
            },
            'updates' => function ($q) {
                $q->published()->orderBy('published_at', 'desc');
            },
            'reviews' => function ($q) {
                $q->where('is_approved', true)->latest();
            },
            'questions' => function ($q): void {
                $q->where('is_published', true)->whereNotNull('answer')->latest('answered_at');
            },
        ])
            ->where('slug', $slug)
            ->when(! $isAdmin, fn ($q) => $q->where('is_active', true))
            ->firstOrFail();

        $relatedProducts = Product::with(['category', 'variations'])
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

        $plainDescription = preg_replace('/\s+/', ' ', strip_tags((string) ($product->meta_description ?: $product->description))) ?? '';
        $seoDescription = trim(mb_substr(trim($plainDescription), 0, 160));
        $seoTitle = trim((string) ($product->meta_title ?: ''));
        $productUrl = route('products.show', $product->slug);
        $imageUrl = $product->cover_image
            ? asset(Storage::url($product->cover_image))
            : asset('/images/og-default.png');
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

        app(FunnelAnalyticsService::class)->record(
            'product_view',
            productId: $product->id,
            userId: auth()->id() ? (int) auth()->id() : null
        );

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
                'image' => $product->cover_image ? Storage::url($product->cover_image) : null,
                'type' => 'product',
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
        $query = is_scalar($rawQuery) ? trim((string) $rawQuery) : '';
        if (mb_strlen($query) < 2) {
            return response()->json([
                'products' => [],
                'articles' => [],
            ]);
        }

        $terms = array_values(array_filter(preg_split('/\s+/', $query) ?: []));

        $productsQuery = Product::query()
            ->with(['category:id,name', 'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')])
            ->where('is_active', true);

        foreach ($terms as $term) {
            $productsQuery->where(function ($q) use ($term): void {
                $q->where('title', 'like', "%{$term}%")
                    ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$term}%"))
                    ->orWhereHas('tags', fn ($tq) => $tq->where('name', 'like', "%{$term}%"));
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

        $articles = Article::query()
            ->where('is_published', true)
            ->where('title', 'like', "%{$query}%")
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
