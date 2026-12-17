<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Product;
use App\Support\LegalContentDefaults;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

class SitemapController extends Controller
{
    public const CACHE_KEY = 'sitemap.xml';

    public function index(): Response
    {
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
            $xml .= '<loc>'.route('home').'</loc>';
            $xml .= '<changefreq>daily</changefreq>';
            $xml .= '<priority>1.0</priority>';
            $xml .= '</url>';

            // Products Index
            $xml .= '<url>';
            $xml .= '<loc>'.route('products.index').'</loc>';
            $xml .= '<changefreq>daily</changefreq>';
            $xml .= '<priority>0.9</priority>';
            $xml .= '</url>';

            // Bundles Index
            $xml .= '<url>';
            $xml .= '<loc>'.route('bundles.index').'</loc>';
            $xml .= '<changefreq>weekly</changefreq>';
            $xml .= '<priority>0.8</priority>';
            $xml .= '</url>';

            // Articles Index
            $xml .= '<url>';
            $xml .= '<loc>'.route('articles.index').'</loc>';
            $xml .= '<changefreq>daily</changefreq>';
            $xml .= '<priority>0.8</priority>';
            $xml .= '</url>';

            // Legal Pages
            foreach (['terms' => 'legal.terms', 'privacy' => 'legal.privacy', 'refund' => 'legal.refund'] as $slug => $legalRoute) {
                $lastMod = LegalContentDefaults::lastModifiedIso($slug);
                $xml .= '<url>';
                $xml .= '<loc>'.route($legalRoute).'</loc>';
                if ($lastMod !== null) {
                    $xml .= '<lastmod>'.$lastMod.'</lastmod>';
                }
                $xml .= '<changefreq>monthly</changefreq>';
                $xml .= '<priority>0.5</priority>';
                $xml .= '</url>';
            }

            // Products
            foreach ($products as $product) {
                $xml .= '<url>';
                $xml .= '<loc>'.route('products.show', $product->slug).'</loc>';
                if ($product->updated_at !== null) {
                    $xml .= '<lastmod>'.$product->updated_at->tz('UTC')->toAtomString().'</lastmod>';
                }
                $xml .= '<changefreq>weekly</changefreq>';
                $xml .= '<priority>0.8</priority>';
                $xml .= '</url>';
            }

            // Articles
            foreach ($articles as $article) {
                $xml .= '<url>';
                $xml .= '<loc>'.route('articles.show', $article->slug).'</loc>';
                if ($article->updated_at !== null) {
                    $xml .= '<lastmod>'.$article->updated_at->tz('UTC')->toAtomString().'</lastmod>';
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
            'Disallow: /wishlist',
            'Disallow: /login',
            'Disallow: /register',
            'Disallow: /forgot-password',
            'Disallow: /reset-password',
            'Disallow: /email/',
            'Disallow: /webhook/',
            '',
            'Sitemap: '.url('/sitemap.xml'),
        ];

        return response(implode("\n", $lines)."\n", 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }
}
