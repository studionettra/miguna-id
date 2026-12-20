<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateHomeSectionRequest;
use App\Models\Article;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\Review;
use App\Models\SiteSetting;
use App\Models\Tag;
use App\Services\AdminAuditService;
use App\Support\AdminOperationsPresenter;
use App\Support\HomeContentDefaults;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class HomeContentController extends Controller
{
    public function index(): Response
    {
        $sections = HomeContentDefaults::getAllSections();
        $productOptions = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->whereNotNull('cover_image')
            ->where('cover_image', '!=', '')
            ->orderBy('title')
            ->get(['id', 'category_id', 'title', 'slug', 'cover_image'])
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'title' => $product->title,
                'slug' => $product->slug,
                'cover_image' => $product->cover_image,
                'category_name' => $product->category?->name,
            ])
            ->values();

        $featuredProductOptions = Product::query()
            ->with([
                'category:id,name',
                'variations' => fn ($query) => $query->where('is_active', true)->select(['id', 'product_id', 'price']),
            ])
            ->where('is_active', true)
            ->orderBy('title')
            ->get(['id', 'category_id', 'title', 'slug', 'demo_url'])
            ->map(function (Product $product): array {
                $minPrice = $product->variations->min('price');

                return [
                    'id' => $product->id,
                    'title' => $product->title,
                    'slug' => $product->slug,
                    'category_name' => $product->category?->name,
                    'min_price' => $minPrice !== null ? (float) $minPrice : null,
                    'has_demo' => filled($product->demo_url) && preg_match('/^https?:\/\//i', (string) $product->demo_url) === 1,
                ];
            })
            ->values();

        $activeProductCategoryCount = Category::query()
            ->where('is_active', true)
            ->whereHas('products', fn ($query) => $query->where('is_active', true))
            ->count();

        $availableBundleCount = ProductBundle::query()
            ->with([
                'products' => fn ($query) => $query->select(['products.id', 'products.is_active']),
                'products.variations' => fn ($query) => $query->where('is_active', true)->select(['id', 'product_id', 'price', 'is_active']),
            ])
            ->where('is_active', true)
            ->get()
            ->filter(fn (ProductBundle $bundle): bool => $bundle->isAvailable())
            ->count();

        $reviewsConfig = $sections['reviews_section'] ?? [];
        $reviewMinRating = max(1, min(5, (int) ($reviewsConfig['min_rating'] ?? 4)));
        $reviewVerifiedOnly = (bool) ($reviewsConfig['verified_only'] ?? true);

        $approvedReviewCount = Review::query()
            ->where('is_approved', true)
            ->where('rating', '>=', $reviewMinRating)
            ->when($reviewVerifiedOnly, fn ($query) => $query->where('is_verified_buyer', true))
            ->whereHas('product', fn ($query) => $query->where('is_active', true))
            ->count();

        $publishedArticleCount = Article::query()
            ->where('is_published', true)
            ->count();

        $freeProductCount = Product::query()
            ->where('is_active', true)
            ->whereHas('variations', fn ($query) => $query->where('is_active', true)->where('price', '<=', 0))
            ->count();

        $activeTagCount = Tag::query()
            ->whereHas('products', fn ($query) => $query->where('is_active', true))
            ->count();

        return Inertia::render('Admin/HomeContent/Index', [
            'sections' => $sections,
            'defaults' => HomeContentDefaults::defaults(),
            'iconOptions' => HomeContentDefaults::ICON_WHITELIST,
            'colorThemes' => HomeContentDefaults::COLOR_THEME_WHITELIST,
            'selectionModes' => HomeContentDefaults::SELECTION_MODES,
            'categorySortModes' => HomeContentDefaults::CATEGORY_SORT_MODES,
            'bentoLayoutModes' => HomeContentDefaults::BENTO_LAYOUT_MODES,
            'heroSearchVisibilityModes' => HomeContentDefaults::HERO_SEARCH_VISIBILITY_MODES,
            'heroChipSources' => HomeContentDefaults::HERO_CHIP_SOURCES,
            'featuredProductCount' => Product::where('is_active', true)
                ->where('is_featured', true)
                ->count(),
            'freeProductCount' => $freeProductCount,
            'activeTagCount' => $activeTagCount,
            'activeProductCategoryCount' => $activeProductCategoryCount,
            'availableBundleCount' => $availableBundleCount,
            'approvedReviewCount' => $approvedReviewCount,
            'publishedArticleCount' => $publishedArticleCount,
            'productOptions' => $productOptions,
            'featuredProductOptions' => $featuredProductOptions,
            'selectedProductWarning' => $this->resolveSelectedProductWarning($sections['hero'] ?? []),
            'featuredProductsWarning' => $this->resolveFeaturedProductsWarning($sections['hero'] ?? []),
            'heroBundleCtaWarning' => $this->resolveHeroBundleCtaWarning($sections['hero'] ?? [], $availableBundleCount),
            'bentoBundleCtaWarning' => $this->resolveBentoBundleCtaWarning($sections['bento'] ?? [], $availableBundleCount),
        ]);
    }

    public function update(UpdateHomeSectionRequest $request, string $section, AdminAuditService $auditService): RedirectResponse
    {
        if (! isset(HomeContentDefaults::SECTION_MAP[$section])) {
            abort(404);
        }

        $meta = HomeContentDefaults::SECTION_MAP[$section];
        $payload = $request->validated();

        if ($section === 'hero') {
            $payload = $this->prepareHeroPayload($request, $payload);
        } elseif (in_array($section, ['featured_section', 'footer', 'bento'], true)) {
            $payload = HomeContentDefaults::mergeWithDefaults(
                HomeContentDefaults::getSection($section),
                $payload,
            );
        }

        foreach (['eyebrow', 'badge_text', 'payment_methods_label', 'member_benefit_note'] as $nullableTextField) {
            if (array_key_exists($nullableTextField, $payload) && $payload[$nullableTextField] === null) {
                $payload[$nullableTextField] = '';
            }
        }

        $setting = SiteSetting::setJson($meta['key'], $payload, $meta['group']);

        $sectionLabel = AdminOperationsPresenter::homeSectionLabel($section);

        $auditService->recordAudit(
            'home_content.updated',
            $setting,
            "Memperbarui konten beranda bagian {$sectionLabel}.",
            ['section' => $section, 'key' => $meta['key']],
        );

        return back()->with('success', 'Konten bagian berhasil disimpan.');
    }

    public function reset(string $section, AdminAuditService $auditService): RedirectResponse
    {
        if (! isset(HomeContentDefaults::SECTION_MAP[$section])) {
            abort(404);
        }

        $meta = HomeContentDefaults::SECTION_MAP[$section];

        if ($section === 'hero') {
            $existing = SiteSetting::getJson($meta['key'], []);
            $uploadedPath = $existing['mockup']['image']['uploaded_path'] ?? null;
            if (is_string($uploadedPath) && str_starts_with($uploadedPath, 'home/mockup/')) {
                Storage::disk('public')->delete($uploadedPath);
            }
        }

        SiteSetting::forget($meta['key']);

        $sectionLabel = AdminOperationsPresenter::homeSectionLabel($section);

        $auditService->recordAudit(
            'home_content.reset',
            null,
            "Mengembalikan konten beranda bagian {$sectionLabel} ke pengaturan bawaan.",
            ['section' => $section, 'key' => $meta['key']],
        );

        return back()->with('success', 'Bagian konten dikembalikan ke pengaturan bawaan.');
    }

    /**
     * Prepare hero payload, preserving interactive fields and managing uploaded mockup image files.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function prepareHeroPayload(UpdateHomeSectionRequest $request, array $payload): array
    {
        unset($payload['mockup_image_file'], $payload['remove_mockup_image']);

        if (isset($payload['mockup']) && is_array($payload['mockup'])) {
            foreach (['browser_url', 'live_label', 'eyebrow', 'title', 'status_badge', 'stat_cards', 'terminal_title', 'terminal_badge', 'terminal_lines'] as $interactiveKey) {
                if (array_key_exists($interactiveKey, $payload['mockup']) && $payload['mockup'][$interactiveKey] === null) {
                    unset($payload['mockup'][$interactiveKey]);
                }
            }

            if (isset($payload['mockup']['featured_products']) && is_array($payload['mockup']['featured_products'])) {
                foreach (['card_title', 'card_subtitle', 'card_badge', 'cta_label', 'demo_label'] as $featuredKey) {
                    if (array_key_exists($featuredKey, $payload['mockup']['featured_products']) && ($payload['mockup']['featured_products'][$featuredKey] === null || $payload['mockup']['featured_products'][$featuredKey] === '')) {
                        unset($payload['mockup']['featured_products'][$featuredKey]);
                    }
                }
            }
        }

        $existingHero = HomeContentDefaults::getSection('hero');
        $mergedHero = HomeContentDefaults::mergeWithDefaults($existingHero, $payload);

        $existingUploadedPath = $existingHero['mockup']['image']['uploaded_path'] ?? null;
        $existingUploadedPath = is_string($existingUploadedPath) && trim($existingUploadedPath) !== ''
            ? $existingUploadedPath
            : null;

        if ($request->hasFile('mockup_image_file')) {
            $newPath = $request->file('mockup_image_file')->store('home/mockup', 'public');
            if ($newPath !== false) {
                if ($existingUploadedPath !== null && $existingUploadedPath !== $newPath && str_starts_with($existingUploadedPath, 'home/mockup/')) {
                    Storage::disk('public')->delete($existingUploadedPath);
                }
                $mergedHero['mockup']['image']['uploaded_path'] = $newPath;
            }
        } elseif ($request->boolean('remove_mockup_image')) {
            if ($existingUploadedPath !== null && str_starts_with($existingUploadedPath, 'home/mockup/')) {
                Storage::disk('public')->delete($existingUploadedPath);
            }
            $mergedHero['mockup']['image']['uploaded_path'] = null;
        } else {
            $mergedHero['mockup']['image']['uploaded_path'] = $existingUploadedPath;
        }

        $mergedHero['mockup']['image']['alt_text'] = trim((string) ($mergedHero['mockup']['image']['alt_text'] ?? ''));
        $mergedHero['mockup']['image']['link_href'] = trim((string) ($mergedHero['mockup']['image']['link_href'] ?? ''));

        return $mergedHero;
    }

    /**
     * Detect if the currently configured hero mockup product is missing, inactive, or lacks a cover image.
     *
     * @param  array<string, mixed>  $heroSection
     */
    private function resolveSelectedProductWarning(array $heroSection): ?string
    {
        $mockup = is_array($heroSection['mockup'] ?? null) ? $heroSection['mockup'] : [];
        $image = is_array($mockup['image'] ?? null) ? $mockup['image'] : [];
        $productId = $image['product_id'] ?? null;

        if (! is_numeric($productId) || (int) $productId <= 0) {
            return null;
        }

        $product = Product::query()->find((int) $productId, ['id', 'title', 'is_active', 'cover_image']);

        if ($product === null) {
            return 'Produk yang sebelumnya dipilih telah dihapus. Beranda saat ini menampilkan Kartu Mockup Interaktif sebagai cadangan hingga Anda memilih produk lain.';
        }

        if (! $product->is_active) {
            return "Produk \"{$product->title}\" sedang nonaktif. Beranda saat ini menampilkan Kartu Mockup Interaktif sebagai cadangan hingga produk diaktifkan kembali atau Anda memilih produk lain.";
        }

        if (blank($product->cover_image)) {
            return "Produk \"{$product->title}\" tidak memiliki gambar cover. Beranda saat ini menampilkan Kartu Mockup Interaktif sebagai cadangan hingga cover ditambahkan atau Anda memilih produk lain.";
        }

        return null;
    }

    /**
     * Detect if any curated product in the Hero 3-product selector is deleted or inactive.
     *
     * @param  array<string, mixed>  $heroSection
     */
    private function resolveFeaturedProductsWarning(array $heroSection): ?string
    {
        $mockup = is_array($heroSection['mockup'] ?? null) ? $heroSection['mockup'] : [];
        $featured = is_array($mockup['featured_products'] ?? null) ? $mockup['featured_products'] : [];
        $items = is_array($featured['items'] ?? null) ? $featured['items'] : [];

        $productIds = [];
        foreach ($items as $item) {
            if (is_array($item) && is_numeric($item['product_id'] ?? null) && (int) $item['product_id'] > 0) {
                $productIds[] = (int) $item['product_id'];
            }
        }

        if ($productIds === []) {
            return null;
        }

        $products = Product::query()
            ->whereIn('id', $productIds)
            ->get(['id', 'title', 'is_active'])
            ->keyBy('id');

        $missingCount = 0;
        $inactiveTitles = [];

        foreach ($productIds as $id) {
            $product = $products->get($id);
            if ($product === null) {
                $missingCount++;
            } elseif (! $product->is_active) {
                $inactiveTitles[] = $product->title;
            }
        }

        if ($missingCount === 0 && $inactiveTitles === []) {
            return null;
        }

        $activeCount = count($productIds) - $missingCount - count($inactiveTitles);
        $parts = [];

        if ($missingCount > 0) {
            $parts[] = "{$missingCount} produk pilihan telah dihapus";
        }

        if ($inactiveTitles !== []) {
            $joined = implode('", "', $inactiveTitles);
            $parts[] = "produk \"{$joined}\" sedang nonaktif";
        }

        $issueText = ucfirst(implode(' dan ', $parts));

        if ($activeCount <= 0) {
            return "{$issueText}. Beranda saat ini menampilkan Kartu Mockup Interaktif sebagai cadangan hingga Anda memilih produk aktif lain.";
        }

        return "{$issueText}. Hanya {$activeCount} produk aktif yang saat ini ditampilkan pada kartu beranda.";
    }

    /**
     * Warn admin when a Hero CTA points to /bundles while no available bundle exists.
     *
     * @param  array<string, mixed>  $heroSection
     */
    private function resolveHeroBundleCtaWarning(array $heroSection, int $availableBundleCount): ?string
    {
        if ($availableBundleCount > 0) {
            return null;
        }

        $primaryHref = trim((string) ($heroSection['primary_cta']['href'] ?? ''));
        $secondaryHref = trim((string) ($heroSection['secondary_cta']['href'] ?? ''));

        if ($primaryHref !== '/bundles' && $secondaryHref !== '/bundles') {
            return null;
        }

        return 'Belum ada paket bundle aktif saat ini. Tombol tautan /bundles di Hero sementara dialihkan otomatis ke panduan Cara Membeli agar pengunjung tidak masuk ke halaman kosong, dan akan kembali ke /bundles begitu minimal 1 bundle aktif tersedia.';
    }

    /**
     * Warn admin when the Buying Guide CTA banner points to /bundles while no available bundle exists.
     *
     * @param  array<string, mixed>  $bentoSection
     */
    private function resolveBentoBundleCtaWarning(array $bentoSection, int $availableBundleCount): ?string
    {
        if ($availableBundleCount > 0) {
            return null;
        }

        $banner = is_array($bentoSection['cta_banner'] ?? null) ? $bentoSection['cta_banner'] : [];
        if (! (bool) ($banner['enabled'] ?? false)) {
            return null;
        }

        if (trim((string) ($banner['button_href'] ?? '')) !== '/bundles') {
            return null;
        }

        return 'Belum ada paket bundle aktif saat ini. Tombol Banner CTA yang mengarah ke /bundles sementara dialihkan otomatis ke /products ("Lihat Katalog Produk") hingga minimal 1 bundle aktif tersedia.';
    }
}
