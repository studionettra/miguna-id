<?php

namespace App\Http\Controllers;

use App\Models\SiteSetting;
use App\Support\LegalContentDefaults;
use Inertia\Inertia;
use Inertia\Response;

class LegalController extends Controller
{
    public function refundPolicy(): Response
    {
        return $this->renderLegalPage('refund', 'Legal/RefundPolicy');
    }

    public function terms(): Response
    {
        return $this->renderLegalPage('terms', 'Legal/Terms');
    }

    public function privacyPolicy(): Response
    {
        return $this->renderLegalPage('privacy', 'Legal/PrivacyPolicy');
    }

    private function renderLegalPage(string $slug, string $component): Response
    {
        $page = LegalContentDefaults::renderPage($slug);
        $siteName = trim((string) SiteSetting::get('site_name', config('app.name', 'Miguna'))) ?: 'Miguna';
        $siteDomain = parse_url((string) config('app.url'), PHP_URL_HOST) ?: request()->getHost();

        $meta = [
            'title' => $page['meta_title'] ?? $siteName,
            'description' => $page['meta_description'] ?? '',
        ];

        return Inertia::render($component, [
            'page' => $page,
            'meta' => $meta,
            'siteName' => $siteName,
            'siteDomain' => $siteDomain,
            'lastUpdated' => (string) ($page['updated_at'] ?? '17 Desember 2026'),
        ])->withViewData(['meta' => $meta]);
    }
}
