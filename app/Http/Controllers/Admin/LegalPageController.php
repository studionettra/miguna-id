<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SitemapController;
use App\Http\Requests\Admin\UpdateLegalPageRequest;
use App\Models\SiteSetting;
use App\Services\AdminAuditService;
use App\Support\AdminOperationsPresenter;
use App\Support\LegalContentDefaults;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class LegalPageController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/LegalPages/Index', [
            'pages' => LegalContentDefaults::getAllPages(),
            'defaults' => LegalContentDefaults::defaults(),
            'placeholders' => LegalContentDefaults::PLACEHOLDERS,
            'highlightTones' => LegalContentDefaults::HIGHLIGHT_TONES,
        ]);
    }

    public function update(UpdateLegalPageRequest $request, string $page, AdminAuditService $auditService): RedirectResponse
    {
        if (! isset(LegalContentDefaults::PAGE_MAP[$page])) {
            abort(404);
        }

        $meta = LegalContentDefaults::PAGE_MAP[$page];
        $payload = $request->sanitizedPayload();

        $setting = SiteSetting::setJson($meta['key'], $payload, $meta['group']);
        Cache::forget(SitemapController::CACHE_KEY);

        $pageLabel = AdminOperationsPresenter::legalPageLabel($page);

        $auditService->recordAudit(
            'legal_page.updated',
            $setting,
            "Memperbarui konten halaman legal {$pageLabel}.",
            ['page' => $page, 'key' => $meta['key'], 'updated_at' => $payload['updated_at']],
        );

        return back()->with('success', 'Konten halaman legal berhasil disimpan.');
    }

    public function reset(string $page, AdminAuditService $auditService): RedirectResponse
    {
        if (! isset(LegalContentDefaults::PAGE_MAP[$page])) {
            abort(404);
        }

        $meta = LegalContentDefaults::PAGE_MAP[$page];
        SiteSetting::forget($meta['key']);
        Cache::forget(SitemapController::CACHE_KEY);

        $pageLabel = AdminOperationsPresenter::legalPageLabel($page);

        $auditService->recordAudit(
            'legal_page.reset',
            null,
            "Mengembalikan halaman legal {$pageLabel} ke naskah bawaan.",
            ['page' => $page, 'key' => $meta['key']],
        );

        return back()->with('success', 'Halaman legal dikembalikan ke naskah bawaan.');
    }
}
