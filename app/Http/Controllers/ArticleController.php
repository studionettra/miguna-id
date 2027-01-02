<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Category;
use App\Models\Product;
use App\Models\SiteSetting;
use App\Services\OpenGraphImageService;
use App\Support\TitlebarHelper;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Article::where('is_published', true)
            ->with(['author', 'category']);

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('excerpt', 'like', "%{$search}%");
            });
        }

        $category = $this->queryString($request, 'category');
        if ($category !== '') {
            $query->whereHas('category', function ($q) use ($category): void {
                $q->where('slug', $category)->orWhere('id', $category);
            });
        }

        $articles = $query->orderByDesc('published_at')
            ->latest('id')
            ->paginate(12)
            ->withQueryString();

        $categoryIds = Article::where('is_published', true)
            ->whereNotNull('category_id')
            ->distinct()
            ->pluck('category_id');

        $categories = Category::where('is_active', true)
            ->whereIn('id', $categoryIds)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        $meta = [
            'title' => TitlebarHelper::format('Artikel & Berita'),
            'description' => 'Baca artikel, panduan teknis, dan kabar terbaru seputar pengembangan produk digital dari '.$siteName.'.',
            'canonical' => route('articles.index'),
        ];

        if ($search !== '' || ! empty($category)) {
            $meta['robots'] = 'noindex, follow';
        }

        return Inertia::render('Articles/Index', [
            'articles' => $articles,
            'categories' => $categories,
            'filters' => [
                'search' => $search,
                'category' => $category,
            ],
            'meta' => $meta,
        ])->withViewData(['meta' => $meta]);
    }

    public function show(string $slug): Response
    {
        $article = Article::where('slug', $slug)
            ->where('is_published', true)
            ->with(['author', 'category'])
            ->firstOrFail();

        $relatedArticles = Article::where('is_published', true)
            ->where('id', '!=', $article->id)
            ->with(['author', 'category'])
            ->when(
                $article->category_id,
                fn ($q) => $q->orderByRaw('CASE WHEN category_id = ? THEN 0 ELSE 1 END', [$article->category_id])
            )
            ->orderByDesc('published_at')
            ->take(3)
            ->get();

        $recommendedProducts = Product::with([
            'category',
            'variations' => fn ($q) => $q->where('is_active', true),
        ])
            ->where('is_active', true)
            ->when(
                $article->category_id,
                fn ($q) => $q->orderByRaw('CASE WHEN category_id = ? THEN 0 ELSE 1 END', [$article->category_id])
            )
            ->latest()
            ->take(3)
            ->get();

        $articleUrl = route('articles.show', $article->slug);
        $plainDescription = trim(html_entity_decode(
            preg_replace('/\s+/', ' ', strip_tags((string) ($article->meta_description ?: $article->excerpt))) ?? '',
            ENT_QUOTES | ENT_HTML5,
            'UTF-8'
        ));
        $description = mb_strlen($plainDescription) > 160
            ? Str::limit($plainDescription, 157, '...', preserveWords: true)
            : $plainDescription;
        $ogImage = app(OpenGraphImageService::class)->resolveForPublicCover($article->cover_image);
        $imageUrl = $article->cover_image
            ? asset(Storage::url($article->cover_image))
            : $ogImage['url'];

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $rawLogoUrl = trim((string) (SiteSetting::get('logo_url') ?: ''));
        $publisherLogoUrl = $rawLogoUrl !== ''
            ? (str_starts_with($rawLogoUrl, 'http') ? $rawLogoUrl : url($rawLogoUrl))
            : asset('/asset/miguna-logo/miguna-icon.png');

        $articleSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $article->title,
            'description' => $description,
            'image' => [$imageUrl],
            'datePublished' => optional($article->published_at ?? $article->created_at)->toIso8601String(),
            'dateModified' => optional($article->updated_at)->toIso8601String(),
            'author' => [
                '@type' => 'Person',
                'name' => $article->author->name ?? $siteName,
            ],
            'publisher' => [
                '@type' => 'Organization',
                'name' => $siteName,
                'logo' => [
                    '@type' => 'ImageObject',
                    'url' => $publisherLogoUrl,
                ],
            ],
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => $articleUrl,
            ],
        ];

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
                    'name' => 'Artikel',
                    'item' => route('articles.index'),
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 3,
                    'name' => $article->title,
                    'item' => $articleUrl,
                ],
            ],
        ];

        $meta = [
            'title' => $article->meta_title ?: TitlebarHelper::format($article->title),
            'description' => $description,
            'image' => $ogImage['url'],
            'image_width' => $ogImage['width'],
            'image_height' => $ogImage['height'],
            'image_type' => $ogImage['type'],
            'image_alt' => $article->title,
            'type' => 'article',
            'canonical' => $articleUrl,
            'json_ld' => [$articleSchema, $breadcrumbSchema],
        ];

        $embeddedSlugs = [];
        if (preg_match_all('/\[\[product:([a-z0-9\-]+)\]\]/i', (string) $article->content, $matches) > 0) {
            $embeddedSlugs = array_values(array_unique(array_map('strtolower', $matches[1])));
        }

        $embeddedProducts = $embeddedSlugs !== []
            ? Product::with([
                'category:id,name',
                'variations' => fn ($q) => $q->where('is_active', true)->select(['id', 'product_id', 'price', 'compare_at_price']),
            ])
                ->where('is_active', true)
                ->whereIn('slug', $embeddedSlugs)
                ->get(['id', 'category_id', 'title', 'slug', 'cover_image'])
                ->keyBy('slug')
            : collect();

        return Inertia::render('Articles/Show', [
            'article' => $article,
            'relatedArticles' => $relatedArticles,
            'recommendedProducts' => $recommendedProducts,
            'embeddedProducts' => $embeddedProducts,
            'meta' => $meta,
        ])->withViewData(['meta' => $meta]);
    }
}
