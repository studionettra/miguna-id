<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Product;
use App\Models\ShareLink;
use App\Models\ShareLinkClick;
use App\Models\SiteSetting;
use App\Services\OpenGraphImageService;
use App\Services\TrafficAttributionService;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;

class ShareLinkRedirectController extends Controller
{
    public function __invoke(
        Request $request,
        string $code,
        TrafficAttributionService $attribution,
        OpenGraphImageService $openGraphImageService,
    ): RedirectResponse|Response {
        $normalizedCode = strtolower(trim($code));
        $shareLink = ShareLink::query()
            ->whereRaw('LOWER(code) = ?', [$normalizedCode])
            ->where('is_active', true)
            ->first();

        if (! $shareLink) {
            abort(404);
        }

        $campaign = $attribution->sanitizeTag($shareLink->promo_name ?: $shareLink->code) ?: $shareLink->code;
        $baseDestinationUrl = $shareLink->resolveDestinationUrl();
        $destinationUrl = $this->appendTrackingParams(
            $baseDestinationUrl,
            $request,
            $shareLink->platform,
            $shareLink->placement,
            $campaign
        );

        if ($attribution->isSocialPreviewCrawler($request->userAgent())) {
            $preview = $this->resolvePreviewPayload($shareLink, $baseDestinationUrl, $openGraphImageService);

            return response()
                ->view('share-link-preview', [
                    'ogMeta' => $preview['ogMeta'],
                    'canonicalUrl' => $preview['canonicalUrl'],
                    'destinationUrl' => $destinationUrl,
                ], 200)
                ->header('Content-Type', 'text/html; charset=UTF-8')
                ->header('Cache-Control', 'public, max-age=300')
                ->header('X-Robots-Tag', 'noindex, nofollow')
                ->header('Vary', 'User-Agent');
        }

        $shouldRecordClick = ! $attribution->isBotUserAgent($request->userAgent())
            && ! ($request->user()?->isStaff() === true);

        if ($shouldRecordClick) {
            $visitorHash = hash(
                'sha256',
                $shareLink->id.'|'.$request->ip().'|'.($request->userAgent() ?? '').'|'.now()->toDateString()
            );

            $alreadyClickedToday = ShareLinkClick::query()
                ->where('share_link_id', $shareLink->id)
                ->where('visitor_hash', $visitorHash)
                ->where('created_at', '>=', now()->startOfDay())
                ->exists();

            $referrer = trim((string) $request->headers->get('referer', ''));
            $referrerHost = $referrer !== '' ? parse_url($referrer, PHP_URL_HOST) : null;

            ShareLinkClick::create([
                'share_link_id' => $shareLink->id,
                'visitor_hash' => $visitorHash,
                'referrer_host' => is_string($referrerHost) ? mb_substr(strtolower($referrerHost), 0, 191) : null,
                'created_at' => now(),
            ]);

            $shareLink->increment('clicks_count');
            if (! $alreadyClickedToday) {
                $shareLink->increment('unique_clicks_count');
            }
        }

        $response = redirect()->away($destinationUrl, 302);
        $response->headers->set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        $response->headers->set('Vary', 'User-Agent');

        $rawFbclid = $request->query('fbclid');
        $fbclid = is_string($rawFbclid) ? $attribution->sanitizeClickId($rawFbclid) : null;

        $response->headers->setCookie(
            $attribution->makeCookie([
                'share_link_id' => $shareLink->id,
                'utm_source' => $shareLink->platform,
                'utm_medium' => $shareLink->placement,
                'utm_campaign' => $campaign,
                'fbclid' => $fbclid,
                'fbclid_at_ms' => $fbclid !== null ? (int) round(microtime(true) * 1000) : null,
            ], $request)
        );

        return $response;
    }

    /**
     * Resolve Open Graph metadata tailored to the share link's destination target.
     *
     * @return array{ogMeta: array<string, mixed>, canonicalUrl: string}
     */
    private function resolvePreviewPayload(
        ShareLink $shareLink,
        string $baseDestinationUrl,
        OpenGraphImageService $openGraphImageService,
    ): array {
        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
        $shortUrl = $shareLink->shortUrl();

        $product = $this->resolveTargetProduct($shareLink, $baseDestinationUrl);
        if ($product) {
            $seoDescription = $this->cleanDescription($product->meta_description ?: $product->description);
            $seoTitle = trim((string) ($product->meta_title ?: ''));
            $ogImage = $openGraphImageService->resolveForPublicCover($product->cover_image);
            $lowestPrice = $product->variations->min('price');
            $canonicalUrl = route('products.show', $product->slug);

            return [
                'canonicalUrl' => $canonicalUrl,
                'ogMeta' => $openGraphImageService->normalizeMeta([
                    'title' => $seoTitle !== '' ? $seoTitle : TitlebarHelper::format($product->title),
                    'description' => $seoDescription,
                    'image' => $ogImage['url'],
                    'image_width' => $ogImage['width'],
                    'image_height' => $ogImage['height'],
                    'image_type' => $ogImage['type'],
                    'image_alt' => $product->title,
                    'type' => 'product',
                    'og_url' => $shortUrl,
                    'price_amount' => $lowestPrice,
                    'price_currency' => 'IDR',
                ], $shortUrl),
            ];
        }

        $article = $this->resolveTargetArticle($shareLink, $baseDestinationUrl);
        if ($article) {
            $seoDescription = $this->cleanDescription($article->meta_description ?: $article->excerpt);
            $seoTitle = trim((string) ($article->meta_title ?: ''));
            $ogImage = $openGraphImageService->resolveForPublicCover($article->cover_image);
            $canonicalUrl = route('articles.show', $article->slug);

            return [
                'canonicalUrl' => $canonicalUrl,
                'ogMeta' => $openGraphImageService->normalizeMeta([
                    'title' => $seoTitle !== '' ? $seoTitle : TitlebarHelper::format($article->title),
                    'description' => $seoDescription,
                    'image' => $ogImage['url'],
                    'image_width' => $ogImage['width'],
                    'image_height' => $ogImage['height'],
                    'image_type' => $ogImage['type'],
                    'image_alt' => $article->title,
                    'type' => 'article',
                    'og_url' => $shortUrl,
                ], $shortUrl),
            ];
        }

        if ($shareLink->target_type === 'products') {
            return [
                'canonicalUrl' => route('products.index'),
                'ogMeta' => $openGraphImageService->normalizeMeta([
                    'title' => TitlebarHelper::format('Katalog Produk Digital'),
                    'description' => 'Jelajahi koleksi worksheet PDF anak, template Google Sheet UMKM, template desain Canva, dan web app siap pakai dari '.$siteName.'.',
                    'type' => 'website',
                    'og_url' => $shortUrl,
                ], $shortUrl),
            ];
        }

        if ($shareLink->target_type === 'bundle') {
            return [
                'canonicalUrl' => route('bundles.index'),
                'ogMeta' => $openGraphImageService->normalizeMeta([
                    'title' => TitlebarHelper::format('Bundle Hemat'),
                    'description' => 'Dapatkan paket produk digital pilihan dengan harga lebih hemat di '.$siteName.'.',
                    'type' => 'website',
                    'og_url' => $shortUrl,
                ], $shortUrl),
            ];
        }

        $homeSeo = HomeContentDefaults::getSection('seo');

        return [
            'canonicalUrl' => $baseDestinationUrl,
            'ogMeta' => $openGraphImageService->normalizeMeta([
                'title' => (string) ($homeSeo['meta_title'] ?? TitlebarHelper::getBrand()),
                'description' => (string) ($homeSeo['meta_description'] ?? ''),
                'type' => 'website',
                'og_url' => $shortUrl,
            ], $shortUrl),
        ];
    }

    private function resolveTargetProduct(ShareLink $shareLink, string $baseDestinationUrl): ?Product
    {
        $query = Product::query()
            ->where('is_active', true)
            ->with(['variations' => fn ($q) => $q->where('is_active', true)->select(['id', 'product_id', 'price'])]);

        if ($shareLink->target_type === 'product' && $shareLink->target_id !== null) {
            return $query->whereKey($shareLink->target_id)->first();
        }

        if ($shareLink->target_type === 'custom') {
            $path = trim((string) parse_url($baseDestinationUrl, PHP_URL_PATH), '/');
            if (preg_match('#^products/([^/]+)$#', $path, $matches) === 1) {
                return $query->where('slug', $matches[1])->first();
            }
        }

        return null;
    }

    private function resolveTargetArticle(ShareLink $shareLink, string $baseDestinationUrl): ?Article
    {
        $query = Article::query()->where('is_published', true);

        if ($shareLink->target_type === 'article' && $shareLink->target_id !== null) {
            return $query->whereKey($shareLink->target_id)->first();
        }

        if ($shareLink->target_type === 'custom') {
            $path = trim((string) parse_url($baseDestinationUrl, PHP_URL_PATH), '/');
            if (preg_match('#^articles/([^/]+)$#', $path, $matches) === 1) {
                return $query->where('slug', $matches[1])->first();
            }
        }

        return null;
    }

    private function cleanDescription(?string $raw): string
    {
        $plain = trim(html_entity_decode(
            preg_replace('/\s+/', ' ', strip_tags((string) $raw)) ?? '',
            ENT_QUOTES | ENT_HTML5,
            'UTF-8'
        ));

        return mb_strlen($plain) > 160
            ? Str::limit($plain, 157, '...', preserveWords: true)
            : $plain;
    }

    private function appendTrackingParams(
        string $baseDestination,
        Request $request,
        string $platform,
        string $placement,
        string $campaign,
    ): string {
        $parts = parse_url($baseDestination);
        if (! is_array($parts)) {
            return $baseDestination;
        }

        $queryParams = [];
        if (isset($parts['query'])) {
            parse_str($parts['query'], $queryParams);
        }

        $ref = $request->query('ref');
        if (is_string($ref) && trim($ref) !== '') {
            $queryParams['ref'] = trim($ref);
        }

        foreach (['fbclid', 'gclid', 'wbraid', 'gbraid', 'ttclid'] as $clickParam) {
            $rawClick = $request->query($clickParam);
            if (is_string($rawClick) && trim($rawClick) !== '') {
                $queryParams[$clickParam] = mb_substr(trim($rawClick), 0, 255);
            }
        }

        $queryParams['utm_source'] = $platform;
        $queryParams['utm_medium'] = $placement;
        $queryParams['utm_campaign'] = $campaign;

        $scheme = isset($parts['scheme']) ? $parts['scheme'].'://' : '';
        $host = $parts['host'] ?? '';
        $port = isset($parts['port']) ? ':'.$parts['port'] : '';
        $path = $parts['path'] ?? '';
        $fragment = isset($parts['fragment']) ? '#'.$parts['fragment'] : '';

        return $scheme.$host.$port.$path.'?'.http_build_query($queryParams).$fragment;
    }
}
