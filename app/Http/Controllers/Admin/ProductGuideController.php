<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreProductGuideRequest;
use App\Http\Requests\Admin\UpdateProductGuideRequest;
use App\Models\ProductGuide;
use App\Services\AdminAuditService;
use App\Services\GuidePlaceholderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductGuideController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ProductGuide::query()->withCount('deliverables');

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        $scope = $this->queryString($request, 'scope');
        if (in_array($scope, ['global', 'product'], true)) {
            $query->where('scope', $scope);
        }

        $status = $this->queryString($request, 'status');
        if ($status === 'published') {
            $query->where('is_published', true);
        } elseif ($status === 'draft') {
            $query->where('is_published', false);
        }

        $guides = $query->latest()->orderByDesc('id')->paginate(15)->withQueryString();

        return Inertia::render('Admin/Guides/Index', [
            'guides' => $guides,
            'filters' => $request->only(['search', 'scope', 'status']),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Guides/Create', [
            'placeholders' => GuidePlaceholderService::AVAILABLE_PLACEHOLDERS,
        ]);
    }

    public function store(StoreProductGuideRequest $request, AdminAuditService $auditService): RedirectResponse
    {
        $attributes = $request->sanitizedAttributes();
        $attributes['created_by'] = $request->user()?->id;
        $attributes['updated_by'] = $request->user()?->id;

        $guide = ProductGuide::create($attributes);

        $auditService->recordAudit(
            'guide.create',
            $guide,
            "Membuat panduan produk \"{$guide->title}\".",
            ['slug' => $guide->slug, 'scope' => $guide->scope]
        );

        return redirect()->route('admin.guides.index')->with('success', 'Panduan produk berhasil dibuat.');
    }

    public function edit(ProductGuide $guide): Response
    {
        $guide->loadCount('deliverables');

        return Inertia::render('Admin/Guides/Edit', [
            'guide' => $guide,
            'placeholders' => GuidePlaceholderService::AVAILABLE_PLACEHOLDERS,
        ]);
    }

    public function update(UpdateProductGuideRequest $request, ProductGuide $guide, AdminAuditService $auditService, GuidePlaceholderService $placeholderService): RedirectResponse
    {
        $oldImagePaths = $placeholderService->extractImagePaths($guide);
        $attributes = $request->sanitizedAttributes();
        $attributes['updated_by'] = $request->user()?->id;

        $guide->update($attributes);

        $newImagePaths = $placeholderService->extractImagePaths($guide);
        $removedPaths = array_diff($oldImagePaths, $newImagePaths);
        foreach ($removedPaths as $path) {
            if (str_starts_with($path, 'guide-media/') && ! str_contains($path, '..')) {
                Storage::disk('local')->delete($path);
            }
        }

        $auditService->recordAudit(
            'guide.update',
            $guide,
            "Memperbarui panduan produk \"{$guide->title}\".",
            ['slug' => $guide->slug, 'scope' => $guide->scope]
        );

        return redirect()->route('admin.guides.index')->with('success', 'Panduan produk berhasil diperbarui.');
    }

    public function destroy(ProductGuide $guide, AdminAuditService $auditService, GuidePlaceholderService $placeholderService): RedirectResponse
    {
        $usageCount = $guide->deliverables()->count();
        if ($usageCount > 0) {
            return back()->with('error', "Panduan ini masih digunakan oleh {$usageCount} varian produk. Lepaskan dari varian terlebih dahulu sebelum menghapus.");
        }

        $imagePaths = $placeholderService->extractImagePaths($guide);
        $title = $guide->title;
        $slug = $guide->slug;

        $auditService->recordAudit(
            'guide.delete',
            $guide,
            "Menghapus panduan produk \"{$title}\".",
            ['slug' => $slug]
        );

        $guide->delete();

        foreach ($imagePaths as $path) {
            if (str_starts_with($path, 'guide-media/') && ! str_contains($path, '..')) {
                Storage::disk('local')->delete($path);
            }
        }

        return redirect()->route('admin.guides.index')->with('success', 'Panduan produk berhasil dihapus.');
    }

    public function duplicate(Request $request, ProductGuide $guide, AdminAuditService $auditService): RedirectResponse
    {
        $baseSlug = Str::slug($guide->slug.'-salinan');
        $slug = $baseSlug;
        $counter = 1;
        while (ProductGuide::where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$counter;
            $counter++;
        }

        $copy = $guide->replicate();
        $copy->title = $guide->title.' (Salinan)';
        $copy->slug = $slug;
        $copy->is_published = false;
        $copy->created_by = $request->user()?->id;
        $copy->updated_by = $request->user()?->id;

        // Clone private step images so editing/deleting the copy never breaks the original.
        $steps = $copy->steps ?? [];
        foreach ($steps as $index => $step) {
            $srcPath = $step['image_path'] ?? null;
            if (is_string($srcPath) && str_starts_with($srcPath, 'guide-media/') && Storage::disk('local')->exists($srcPath)) {
                $ext = pathinfo($srcPath, PATHINFO_EXTENSION) ?: 'png';
                $destPath = 'guide-media/'.Str::uuid()->toString().'.'.$ext;
                Storage::disk('local')->copy($srcPath, $destPath);
                $steps[$index]['image_path'] = $destPath;
            }
        }
        $copy->steps = $steps;
        $copy->save();

        $auditService->recordAudit(
            'guide.duplicate',
            $copy,
            "Menduplikasi panduan \"{$guide->title}\" menjadi \"{$copy->title}\".",
            ['source_guide_id' => $guide->id, 'slug' => $copy->slug]
        );

        return redirect()->route('admin.guides.edit', $copy)->with('success', 'Salinan panduan berhasil dibuat sebagai Draft.');
    }

    public function preview(Request $request, ProductGuide $guide, GuidePlaceholderService $placeholderService): \Symfony\Component\HttpFoundation\Response
    {
        $presented = $placeholderService->present(
            $guide,
            [
                'product_title' => 'Contoh Produk Web App',
                'variation_name' => 'Paket Contoh',
                'buyer_name' => 'Nama Pembeli',
                'buyer_email' => 'pembeli@example.com',
                'order_number' => 'ORD-CONTOH',
                'license_key' => 'MGN-XXXX-XXXX-XXXX',
                'primary_url' => 'https://docs.google.com/spreadsheets/d/[CONTOH_ID]/copy',
            ],
            fn (string $path): string => route('admin.guides.media', ['path' => ltrim($path, '/')]),
        );

        $response = Inertia::render('Guides/Show', [
            'guide' => $presented,
            'productTitle' => 'Contoh Produk Web App',
            'variationName' => 'Paket Contoh',
            'backUrl' => route('admin.guides.edit', $guide),
            'backLabel' => 'Kembali ke Editor Panduan',
            'supportUrl' => null,
            'whatsappUrl' => null,
            'nextGuide' => null,
            'progressKey' => 'preview_'.$guide->id,
            'isPreview' => true,
        ])->toResponse($request);

        $response->headers->set('Cache-Control', 'private, no-store, max-age=0');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow, noarchive');

        return $response;
    }

    /**
     * Store a step screenshot in private local storage (never in public_html).
     */
    public function uploadImage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'image', 'mimes:jpeg,png,jpg,webp,gif', 'max:2048'],
        ]);

        $path = $validated['file']->store('guide-media', 'local');
        if ($path === false) {
            return response()->json(['message' => 'Gagal menyimpan gambar panduan.'], 500);
        }

        return response()->json([
            'path' => $path,
            'url' => route('admin.guides.media', ['path' => $path]),
        ], 201);
    }

    /**
     * Serve a private guide screenshot to authorized admin staff.
     */
    public function media(Request $request): StreamedResponse
    {
        $path = ltrim(trim((string) $request->query('path', '')), '/');
        abort_unless(
            $path !== '' && str_starts_with($path, 'guide-media/') && ! str_contains($path, '..'),
            404
        );

        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);

        $mime = $disk->mimeType($path) ?: 'application/octet-stream';

        return response()->stream(function () use ($disk, $path): void {
            $stream = $disk->readStream($path);
            if (is_resource($stream)) {
                fpassthru($stream);
                fclose($stream);
            }
        }, 200, [
            'Content-Type' => $mime,
            'Content-Disposition' => 'inline',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Robots-Tag' => 'noindex, nofollow, noarchive',
        ]);
    }
}
