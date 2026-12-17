<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\SiteSetting;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class ProductController extends Controller
{
    public function welcome()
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

        return Inertia::render('welcome', [
            'featuredProducts' => $featuredProducts,
            'categories' => $categories,
            'homeContent' => $homeContent,
        ])
            ->withViewData(['meta' => [
                'title' => (string) ($seo['meta_title'] ?? ''),
                'description' => (string) ($seo['meta_description'] ?? ''),
                'canonical' => url('/'),
                'json_ld' => [$organizationSchema, $websiteSchema],
            ]]);
    }

    public function index(Request $request)
    {
        $query = Product::with(['category', 'variations'])
            ->withAvg(['reviews' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_approved', true)])
            ->where('is_active', true);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($category = $request->input('category')) {
            $query->whereHas('category', function ($q) use ($category) {
                $q->where('slug', $category)->orWhere('id', $category);
            });
        }

        $minPrice = $request->filled('min_price') ? max(0, (float) $request->input('min_price')) : null;
        $maxPrice = $request->filled('max_price') ? max(0, (float) $request->input('max_price')) : null;

        if ($minPrice !== null || $maxPrice !== null) {
            $query->whereHas('variations', function ($q) use ($minPrice, $maxPrice): void {
                $q->where('is_active', true)
                    ->when($minPrice !== null, fn ($vq) => $vq->where('price', '>=', $minPrice))
                    ->when($maxPrice !== null, fn ($vq) => $vq->where('price', '<=', $maxPrice));
            });
        }

        $minRating = $request->filled('min_rating') ? max(0.0, min(5.0, (float) $request->input('min_rating'))) : null;
        if ($minRating !== null && $minRating > 0) {
            $query->whereRaw(
                '(SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE reviews.product_id = products.id AND reviews.is_approved = 1) >= CAST(? AS DECIMAL(4,2))',
                [$minRating]
            );
        }

        $sort = $request->input('sort', 'latest');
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

        $hasFilters = $request->filled('search')
            || $request->filled('category')
            || $request->filled('min_price')
            || $request->filled('max_price')
            || $request->filled('min_rating')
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
            'filters' => [
                'search' => $request->input('search', ''),
                'category' => $request->input('category', ''),
                'min_price' => $request->input('min_price', ''),
                'max_price' => $request->input('max_price', ''),
                'min_rating' => $request->input('min_rating', ''),
                'sort' => $sort,
            ],
        ])
            ->withViewData(['meta' => $meta]);
    }

    public function show($slug)
    {
        $isAdmin = auth()->check() && auth()->user()->role === 'admin';

        $product = Product::with([
            'category',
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
        $query = trim((string) $request->query('q', ''));
        if (mb_strlen($query) < 2) {
            return response()->json([
                'products' => [],
                'articles' => [],
            ]);
        }

        $products = Product::query()
            ->with(['category:id,name', 'variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')])
            ->where('is_active', true)
            ->where('title', 'like', "%{$query}%")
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
}
