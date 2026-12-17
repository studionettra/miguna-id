<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateHomeSectionRequest;
use App\Models\Product;
use App\Models\SiteSetting;
use App\Services\AdminAuditService;
use App\Support\HomeContentDefaults;
use Inertia\Inertia;

class HomeContentController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/HomeContent/Index', [
            'sections' => HomeContentDefaults::getAllSections(),
            'defaults' => HomeContentDefaults::defaults(),
            'iconOptions' => HomeContentDefaults::ICON_WHITELIST,
            'colorThemes' => HomeContentDefaults::COLOR_THEME_WHITELIST,
            'selectionModes' => HomeContentDefaults::SELECTION_MODES,
            'featuredProductCount' => Product::where('is_active', true)
                ->where('is_featured', true)
                ->count(),
        ]);
    }

    public function update(UpdateHomeSectionRequest $request, string $section, AdminAuditService $auditService)
    {
        if (! isset(HomeContentDefaults::SECTION_MAP[$section])) {
            abort(404);
        }

        $meta = HomeContentDefaults::SECTION_MAP[$section];
        $payload = $request->validated();

        $setting = SiteSetting::setJson($meta['key'], $payload, $meta['group']);

        $auditService->recordAudit(
            'home_content.updated',
            $setting,
            "Memperbarui bagian konten beranda: {$section}",
            ['section' => $section, 'key' => $meta['key']],
        );

        return back()->with('success', 'Konten bagian berhasil disimpan.');
    }

    public function reset(string $section, AdminAuditService $auditService)
    {
        if (! isset(HomeContentDefaults::SECTION_MAP[$section])) {
            abort(404);
        }

        $meta = HomeContentDefaults::SECTION_MAP[$section];
        SiteSetting::forget($meta['key']);

        $auditService->recordAudit(
            'home_content.reset',
            null,
            "Mengembalikan bagian konten beranda ke bawaan: {$section}",
            ['section' => $section, 'key' => $meta['key']],
        );

        return back()->with('success', 'Bagian konten dikembalikan ke pengaturan bawaan.');
    }
}
