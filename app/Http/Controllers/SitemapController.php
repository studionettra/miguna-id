<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Product;
use App\Support\LegalContentDefaults;
use App\Support\MaintenanceMode;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

class SitemapController extends Controller
{
    public const CACHE_KEY = 'sitemap.xml';

    public function index(): Response
    {
        if (MaintenanceMode::isEnabled()) {
            return MaintenanceMode::applyNoCacheHeaders(
                response('Service Unavailable', 503, [
                    'Content-Type' => 'text/plain; charset=UTF-8',
                    'Retry-After' => MaintenanceMode::retryAfterHeaderValue(),
                ])
            );
        }
        $xml = Cache::remember(self::CACHE_KEY, now()->addMinutes(30), function (): string {
            $products = Product::query()
                ->where('is_active', true)
                ->select(['slug', 'updated_at'])
                ->get();

            $articles = Article::query()
                ->where('is_published', true)
                ->select(['slug', 'updated_at'])
                ->get();

            $xml = '<?xml version="1.0" encoding="UTF-8"?>';
            $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

            // Home
            $xml .= '<url>';
            $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route('home', [], false))).'</loc>';
            $xml .= '<changefreq>daily</changefreq>';
            $xml .= '<priority>1.0</priority>';
            $xml .= '</url>';

            // Products Index
            $xml .= '<url>';
            $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route('products.index', [], false))).'</loc>';
            $xml .= '<changefreq>daily</changefreq>';
            $xml .= '<priority>0.9</priority>';
            $xml .= '</url>';

            // Bundles Index
            $xml .= '<url>';
            $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route('bundles.index', [], false))).'</loc>';
            $xml .= '<changefreq>weekly</changefreq>';
            $xml .= '<priority>0.8</priority>';
            $xml .= '</url>';

            // Articles Index
            $xml .= '<url>';
            $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route('articles.index', [], false))).'</loc>';
            $xml .= '<changefreq>daily</changefreq>';
            $xml .= '<priority>0.8</priority>';
            $xml .= '</url>';

            // Legal Pages
            foreach (['terms' => 'legal.terms', 'privacy' => 'legal.privacy', 'refund' => 'legal.refund'] as $slug => $legalRoute) {
                $lastMod = LegalContentDefaults::lastModifiedIso($slug);
                $xml .= '<url>';
                $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route($legalRoute, [], false))).'</loc>';
                if ($lastMod !== null) {
                    $xml .= '<lastmod>'.$this->escapeXml($lastMod).'</lastmod>';
                }
                $xml .= '<changefreq>monthly</changefreq>';
                $xml .= '<priority>0.5</priority>';
                $xml .= '</url>';
            }

            // Products
            foreach ($products as $product) {
                $xml .= '<url>';
                $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route('products.show', $product->slug, false))).'</loc>';
                if ($product->updated_at !== null) {
                    $xml .= '<lastmod>'.$this->escapeXml($product->updated_at->tz('UTC')->toAtomString()).'</lastmod>';
                }
                $xml .= '<changefreq>weekly</changefreq>';
                $xml .= '<priority>0.8</priority>';
                $xml .= '</url>';
            }

            // Articles
            foreach ($articles as $article) {
                $xml .= '<url>';
                $xml .= '<loc>'.$this->escapeXml($this->canonicalUrl(route('articles.show', $article->slug, false))).'</loc>';
                if ($article->updated_at !== null) {
                    $xml .= '<lastmod>'.$this->escapeXml($article->updated_at->tz('UTC')->toAtomString()).'</lastmod>';
                }
                $xml .= '<changefreq>monthly</changefreq>';
                $xml .= '<priority>0.7</priority>';
                $xml .= '</url>';
            }

            $xml .= '</urlset>';

            return $xml;
        });

        return response($xml, 200, [
            'Content-Type' => 'application/xml',
            'Cache-Control' => 'public, max-age=1800',
        ]);
    }

    public function robots(): Response
    {
        if (MaintenanceMode::isEnabled()) {
            return MaintenanceMode::applyNoCacheHeaders(
                response("User-agent: *\nDisallow: /\n", 200, [
                    'Content-Type' => 'text/plain; charset=UTF-8',
                ])
            );
        }
        $lines = [
            'User-agent: *',
            'Disallow: /admin',
            'Disallow: /member',
            'Disallow: /settings',
            'Disallow: /cart',
            'Disallow: /checkout',
            'Disallow: /orders/',
            'Disallow: /track-order',
            'Disallow: /search/',
            'Disallow: /go/',
            'Disallow: /wishlist',
            'Disallow: /login',
            'Disallow: /register',
            'Disallow: /forgot-password',
            'Disallow: /reset-password',
            'Disallow: /email/',
            'Disallow: /webhook/',
            '',
            '# Izinkan crawler preview sosial media membaca Open Graph pada link promosi',
            'User-agent: Twitterbot',
            'Allow: /go/',
            '',
            'User-agent: facebookexternalhit',
            'Allow: /go/',
            '',
            'User-agent: Facebot',
            'Allow: /go/',
            '',
            'User-agent: WhatsApp',
            'Allow: /go/',
            '',
            'User-agent: TelegramBot',
            'Allow: /go/',
            '',
            'User-agent: LinkedInBot',
            'Allow: /go/',
            '',
            'User-agent: Discordbot',
            'Allow: /go/',
            '',
            'User-agent: Slackbot',
            'Allow: /go/',
            '',
            'User-agent: Pinterest',
            'Allow: /go/',
            '',
            'User-agent: Applebot',
            'Allow: /go/',
            '',
            'Sitemap: '.$this->canonicalUrl('/sitemap.xml'),
        ];

        return response(implode("\n", $lines)."\n", 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Cache-Control' => 'public, max-age=1800',
        ]);
    }

    private function canonicalUrl(string $path): string
    {
        $baseUrl = rtrim((string) config('app.url', ''), '/');
        if ($baseUrl === '') {
            return url($path);
        }

        if ($path === '/' || $path === '') {
            return $baseUrl;
        }

        return $baseUrl.'/'.ltrim($path, '/');
    }

    private function escapeXml(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
