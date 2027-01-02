<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreProductRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Jobs\SendWishlistPriceDropNotificationJob;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductGuide;
use App\Models\ProductOrderBump;
use App\Models\ProductSlugRedirect;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\Tag;
use App\Services\AdminAuditService;
use App\Services\OpenGraphImageService;
use App\Support\HtmlSanitizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    /**
     * @var array<int, int>
     */
    private const ALLOWED_PER_PAGE = [10, 25, 50, 100];

    public function index(Request $request): Response
    {
        $query = Product::with([
            'category:id,name',
            'variations:id,product_id,price,is_active',
        ]);

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        $categoryId = $this->queryInt($request, 'category_id');
        if ($categoryId !== null) {
            $query->where('category_id', $categoryId);
        }

        $status = $this->queryString($request, 'status');
        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'draft') {
            $query->where('is_active', false);
        } elseif ($status === 'featured') {
            $query->where('is_featured', true);
        }

        if ($this->queryString($request, 'featured') === '1') {
            $query->where('is_featured', true);
        }

        $requestedPerPage = $this->queryInt($request, 'per_page');
        $perPage = in_array($requestedPerPage, self::ALLOWED_PER_PAGE, true)
            ? $requestedPerPage
            : 10;

        $products = $query->latest()->orderByDesc('id')->paginate($perPage)->withQueryString();
        $categories = Category::orderBy('name')->get(['id', 'name']);

        return Inertia::render('Admin/Products/Index', [
            'products' => $products,
            'categories' => $categories,
            'filters' => [
                ...$request->only(['search', 'category_id', 'status']),
                'per_page' => $perPage,
            ],
        ]);
    }

    public function create(): Response
    {
        $categories = Category::where('is_active', true)->orderBy('name')->get();
        $availableGuides = ProductGuide::query()
            ->orderBy('title')
            ->get(['id', 'title', 'slug', 'scope', 'version_label', 'is_published']);

        return Inertia::render('Admin/Products/Create', [
            'categories' => $categories,
            'availableGuides' => $availableGuides,
            'baseProductUrl' => $this->baseProductUrl(),
        ]);
    }

    public function store(StoreProductRequest $request): RedirectResponse
    {
        /** @var array<int, array{disk: string, path: string}> $uploadedFiles */
        $uploadedFiles = [];

        try {
            $ogService = app(OpenGraphImageService::class);
            $coverImagePath = $this->storeUploadedFile($request->file('cover_image'), 'products/covers', 'public');
            $uploadedFiles[] = ['disk' => 'public', 'path' => $coverImagePath];
            $ogCoverPath = $ogService->generateFromPublicDisk($coverImagePath);
            if ($ogCoverPath !== null) {
                $uploadedFiles[] = ['disk' => 'public', 'path' => $ogCoverPath];
            }

            $galleryImagePaths = [];
            if ($request->hasFile('gallery_images')) {
                foreach ($request->file('gallery_images') as $galleryFile) {
                    $path = $this->storeUploadedFile($galleryFile, 'products/gallery', 'public');
                    $uploadedFiles[] = ['disk' => 'public', 'path' => $path];
                    $galleryImagePaths[] = $path;
                }
            }

            $preparedVariations = [];
            foreach ($request->variations as $vIndex => $variationData) {
                $compareAtPrice = isset($variationData['compare_at_price']) && $variationData['compare_at_price'] !== ''
                    ? (float) $variationData['compare_at_price']
                    : null;
                $preparedVariations[] = [
                    'index' => $vIndex,
                    'attributes' => [
                        'name' => $variationData['name'],
                        'summary' => isset($variationData['summary']) && trim((string) $variationData['summary']) !== ''
                            ? trim((string) $variationData['summary'])
                            : null,
                        'features' => $this->normalizeFeatures($variationData['features'] ?? []),
                        'post_purchase_note' => isset($variationData['post_purchase_note']) && trim((string) $variationData['post_purchase_note']) !== ''
                            ? trim((string) $variationData['post_purchase_note'])
                            : null,
                        'price' => $variationData['price'],
                        'compare_at_price' => $compareAtPrice,
                        'delivery_type' => 'url',
                        'platform_type' => $variationData['platform_type'] ?? 'gdrive',
                        'access_strategy' => $variationData['access_strategy'] ?? 'public_url',
                        'requires_license_key' => filter_var($variationData['requires_license_key'] ?? false, FILTER_VALIDATE_BOOLEAN),
                        'max_activations' => max(1, (int) ($variationData['max_activations'] ?? 2)),
                        'file_path' => null,
                        'file_url' => $variationData['file_url'],
                        'is_active' => array_key_exists('is_active', $variationData)
                            ? filter_var($variationData['is_active'], FILTER_VALIDATE_BOOLEAN)
                            : true,
                    ],
                    'deliverables' => is_array($variationData['deliverables'] ?? null) ? $variationData['deliverables'] : [],
                ];
            }

            $sanitizedDescription = HtmlSanitizer::sanitize($request->description);
            $slug = $request->filled('slug')
                ? (string) $request->input('slug')
                : $this->generateUniqueSlug((string) $request->title);

            DB::transaction(function () use ($request, $sanitizedDescription, $slug, $coverImagePath, $preparedVariations, $galleryImagePaths, &$uploadedFiles): void {
                $product = Product::create([
                    'title' => $request->title,
                    'slug' => $slug,
                    'category_id' => $request->category_id,
                    'description' => $sanitizedDescription,
                    'meta_title' => $request->filled('meta_title') ? trim((string) $request->input('meta_title')) : null,
                    'meta_description' => $request->filled('meta_description') ? trim((string) $request->input('meta_description')) : null,
                    'demo_url' => $request->demo_url,
                    'cover_image' => $coverImagePath,
                    'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
                    'is_featured' => $request->boolean('is_featured'),
                    'featured_order' => $request->filled('featured_order') ? (int) $request->input('featured_order') : null,
                ]);

                ProductSlugRedirect::query()->where('old_slug', $slug)->delete();

                foreach ($preparedVariations as $variationEntry) {
                    $variation = $product->variations()->create($variationEntry['attributes']);
                    $this->syncVariationDeliverables(
                        $request,
                        $variation,
                        $variationEntry['index'],
                        $variationEntry['deliverables'],
                        $uploadedFiles,
                    );
                }

                foreach ($galleryImagePaths as $sortOrder => $galleryPath) {
                    $altText = trim((string) $request->input("gallery_alts.{$sortOrder}", ''));
                    $product->images()->create([
                        'image_path' => $galleryPath,
                        'alt_text' => $altText !== '' ? $altText : null,
                        'sort_order' => $sortOrder,
                    ]);
                }

                $this->syncProductTags($product, (string) $request->input('tags', ''));

                app(AdminAuditService::class)->recordAudit(
                    'product.create',
                    $product,
                    "Menambahkan produk \"{$product->title}\".",
                    ['slug' => $product->slug, 'is_active' => $product->is_active]
                );
            });

            return redirect()->route('admin.products.index')->with('success', 'Produk berhasil ditambahkan.');
        } catch (\Throwable $e) {
            $this->deleteStoredFiles($uploadedFiles);

            Log::error('Gagal menambahkan produk.', [
                'title' => $request->title,
                'error' => $e->getMessage(),
            ]);

            return back()->withInput()->with('error', 'Gagal menyimpan produk. Silakan coba lagi.');
        }
    }

    public function edit(Product $product): Response
    {
        $categories = Category::query()
            ->where(function ($q) use ($product): void {
                $q->where('is_active', true);
                if ($product->category_id) {
                    $q->orWhere('id', $product->category_id);
                }
            })
            ->orderBy('name')
            ->get();
        // Load all variations, deliverables, and gallery images, exposing secret URLs for admin editing only
        $product->load([
            'variations.deliverables',
            'images',
            'tags',
            'orderBumps.bumpProduct:id,title',
            'orderBumps.bumpVariation:id,name,price',
        ]);
        $product->variations->each(function (ProductVariation $variation): void {
            $variation->makeVisible(['file_path', 'file_url']);
            $variation->deliverables->each->makeVisible(['target_url', 'file_path']);
        });

        $availableBumpProducts = Product::query()
            ->where('is_active', true)
            ->where('id', '!=', $product->id)
            ->with(['variations' => fn ($q) => $q->where('is_active', true)->select(['id', 'product_id', 'name', 'price'])])
            ->orderBy('title')
            ->get(['id', 'title']);

        $availableGuides = ProductGuide::query()
            ->orderBy('title')
            ->get(['id', 'title', 'slug', 'scope', 'version_label', 'is_published']);

        return Inertia::render('Admin/Products/Edit', [
            'product' => $product,
            'categories' => $categories,
            'availableBumpProducts' => $availableBumpProducts,
            'availableGuides' => $availableGuides,
            'baseProductUrl' => $this->baseProductUrl(),
        ]);
    }

    public function update(UpdateProductRequest $request, Product $product): RedirectResponse
    {
        $submittedVariationIds = [];
        $existingVariations = collect();

        if ($request->has('variations')) {
            /** @var array<int, array<string, mixed>> $variationsInput */
            $variationsInput = $request->input('variations', []);
            $submittedVariationIds = array_values(array_filter(array_map(
                static fn (array $item): int => (int) ($item['id'] ?? 0),
                $variationsInput
            )));
            $existingVariations = $product->variations()->get()->keyBy('id');
            $removedVariationIds = $existingVariations->whereNotIn('id', $submittedVariationIds)->pluck('id')->all();

            if ($removedVariationIds !== [] && (
                OrderItem::whereIn('product_variation_id', $removedVariationIds)->exists()
                || Entitlement::whereIn('product_variation_id', $removedVariationIds)->exists()
            )) {
                return back()->withInput()->with('error', 'Varian yang sudah pernah dibeli tidak dapat dihapus untuk menjaga riwayat transaksi dan akses pembeli.');
            }
        }

        $previousMinPrice = $product->variations()->where('is_active', true)->min('price');
        $previousMinPriceFloat = $previousMinPrice !== null ? (float) $previousMinPrice : null;

        /** @var array<int, array{disk: string, path: string}> $uploadedFiles */
        $uploadedFiles = [];
        /** @var array<int, array{disk: string, path: string}> $obsoleteFiles */
        $obsoleteFiles = [];

        try {
            $oldSlug = $product->slug;
            $newSlug = $request->filled('slug')
                ? (string) $request->input('slug')
                : $oldSlug;

            $data = [
                'title' => $request->title,
                'slug' => $newSlug,
                'category_id' => $request->category_id,
                'description' => HtmlSanitizer::sanitize($request->description),
                'meta_title' => $request->filled('meta_title') ? trim((string) $request->input('meta_title')) : null,
                'meta_description' => $request->filled('meta_description') ? trim((string) $request->input('meta_description')) : null,
                'demo_url' => $request->demo_url,
                'is_active' => $request->has('is_active') ? $request->boolean('is_active') : $product->is_active,
                'is_featured' => $request->has('is_featured') ? $request->boolean('is_featured') : $product->is_featured,
                'featured_order' => $request->has('featured_order')
                    ? ($request->filled('featured_order') ? (int) $request->input('featured_order') : null)
                    : $product->featured_order,
            ];

            if ($request->hasFile('cover_image')) {
                $ogService = app(OpenGraphImageService::class);
                $newCoverImagePath = $this->storeUploadedFile($request->file('cover_image'), 'products/covers', 'public');
                $uploadedFiles[] = ['disk' => 'public', 'path' => $newCoverImagePath];
                $newOgCoverPath = $ogService->generateFromPublicDisk($newCoverImagePath);
                if ($newOgCoverPath !== null) {
                    $uploadedFiles[] = ['disk' => 'public', 'path' => $newOgCoverPath];
                }
                $data['cover_image'] = $newCoverImagePath;

                if ($product->cover_image) {
                    $obsoleteFiles[] = ['disk' => 'public', 'path' => $product->cover_image];
                    $obsoleteFiles[] = ['disk' => 'public', 'path' => $ogService->ogPathFor($product->cover_image)];
                }
            }

            $removedImageIds = array_map('intval', $request->input('removed_image_ids', []));
            if ($removedImageIds !== []) {
                $imagesToRemove = $product->images()->whereIn('id', $removedImageIds)->get();
                foreach ($imagesToRemove as $img) {
                    $obsoleteFiles[] = ['disk' => 'public', 'path' => $img->image_path];
                }
            }

            $newGalleryImagePaths = [];
            if ($request->hasFile('gallery_images')) {
                foreach ($request->file('gallery_images') as $galleryFile) {
                    $path = $this->storeUploadedFile($galleryFile, 'products/gallery', 'public');
                    $uploadedFiles[] = ['disk' => 'public', 'path' => $path];
                    $newGalleryImagePaths[] = $path;
                }
            }

            $variationsToUpdate = [];
            $variationsToCreate = [];

            if ($request->has('variations')) {
                foreach ($existingVariations->whereNotIn('id', $submittedVariationIds) as $removedVariation) {
                    if ($removedVariation->file_path) {
                        $obsoleteFiles[] = ['disk' => 'google', 'path' => $removedVariation->file_path];
                    }
                }

                foreach ($request->variations as $vIndex => $variationData) {
                    $deliverablesInput = is_array($variationData['deliverables'] ?? null) ? $variationData['deliverables'] : null;

                    if (! empty($variationData['id'])) {
                        $variation = $existingVariations->get($variationData['id']);
                        if (! $variation) {
                            continue;
                        }

                        $compareAtPrice = isset($variationData['compare_at_price']) && $variationData['compare_at_price'] !== ''
                            ? (float) $variationData['compare_at_price']
                            : null;
                        $updateData = [
                            'name' => $variationData['name'],
                            'summary' => isset($variationData['summary']) && trim((string) $variationData['summary']) !== ''
                                ? trim((string) $variationData['summary'])
                                : null,
                            'features' => $this->normalizeFeatures($variationData['features'] ?? []),
                            'post_purchase_note' => isset($variationData['post_purchase_note']) && trim((string) $variationData['post_purchase_note']) !== ''
                                ? trim((string) $variationData['post_purchase_note'])
                                : null,
                            'price' => $variationData['price'],
                            'compare_at_price' => $compareAtPrice,
                            'delivery_type' => 'url',
                            'platform_type' => $variationData['platform_type'] ?? ($variation->platform_type ?: 'gdrive'),
                            'access_strategy' => $variationData['access_strategy'] ?? ($variation->access_strategy ?: 'public_url'),
                            'requires_license_key' => filter_var($variationData['requires_license_key'] ?? false, FILTER_VALIDATE_BOOLEAN),
                            'max_activations' => max(1, (int) ($variationData['max_activations'] ?? 2)),
                            'file_url' => $variationData['file_url'],
                            'is_active' => array_key_exists('is_active', $variationData)
                                ? filter_var($variationData['is_active'], FILTER_VALIDATE_BOOLEAN)
                                : $variation->is_active,
                        ];

                        if ($variation->file_path) {
                            $obsoleteFiles[] = ['disk' => 'google', 'path' => $variation->file_path];
                            $updateData['file_path'] = null;
                        }

                        $variationsToUpdate[] = [
                            'model' => $variation,
                            'data' => $updateData,
                            'index' => $vIndex,
                            'deliverables' => $deliverablesInput,
                        ];
                    } else {
                        $compareAtPrice = isset($variationData['compare_at_price']) && $variationData['compare_at_price'] !== ''
                            ? (float) $variationData['compare_at_price']
                            : null;
                        $variationsToCreate[] = [
                            'data' => [
                                'name' => $variationData['name'],
                                'summary' => isset($variationData['summary']) && trim((string) $variationData['summary']) !== ''
                                    ? trim((string) $variationData['summary'])
                                    : null,
                                'features' => $this->normalizeFeatures($variationData['features'] ?? []),
                                'post_purchase_note' => isset($variationData['post_purchase_note']) && trim((string) $variationData['post_purchase_note']) !== ''
                                    ? trim((string) $variationData['post_purchase_note'])
                                    : null,
                                'price' => $variationData['price'],
                                'compare_at_price' => $compareAtPrice,
                                'delivery_type' => 'url',
                                'platform_type' => $variationData['platform_type'] ?? 'gdrive',
                                'access_strategy' => $variationData['access_strategy'] ?? 'public_url',
                                'requires_license_key' => filter_var($variationData['requires_license_key'] ?? false, FILTER_VALIDATE_BOOLEAN),
                                'max_activations' => max(1, (int) ($variationData['max_activations'] ?? 2)),
                                'file_path' => null,
                                'file_url' => $variationData['file_url'],
                                'is_active' => array_key_exists('is_active', $variationData)
                                    ? filter_var($variationData['is_active'], FILTER_VALIDATE_BOOLEAN)
                                    : true,
                            ],
                            'index' => $vIndex,
                            'deliverables' => $deliverablesInput,
                        ];
                    }
                }
            }

            DB::transaction(function () use ($request, $product, $oldSlug, $newSlug, $data, $submittedVariationIds, $variationsToUpdate, $variationsToCreate, $removedImageIds, $newGalleryImagePaths, &$uploadedFiles, &$obsoleteFiles): void {
                $product->update($data);

                if ($newSlug !== $oldSlug) {
                    ProductSlugRedirect::query()->where('old_slug', $newSlug)->delete();
                    ProductSlugRedirect::query()->updateOrCreate(
                        ['old_slug' => $oldSlug],
                        ['product_id' => $product->id],
                    );
                }

                if ($request->has('tags')) {
                    $this->syncProductTags($product, (string) $request->input('tags', ''));
                }

                if ($removedImageIds !== []) {
                    $product->images()->whereIn('id', $removedImageIds)->delete();
                }

                foreach ($request->input('existing_images', []) as $existingImage) {
                    $imageId = (int) ($existingImage['id'] ?? 0);
                    if ($imageId <= 0 || in_array($imageId, $removedImageIds, true)) {
                        continue;
                    }

                    $altText = trim((string) ($existingImage['alt_text'] ?? ''));
                    $product->images()->whereKey($imageId)->update([
                        'alt_text' => $altText !== '' ? $altText : null,
                        'sort_order' => max(0, (int) ($existingImage['sort_order'] ?? 0)),
                    ]);
                }

                if ($newGalleryImagePaths !== []) {
                    $maxSortOrder = $product->images()->max('sort_order');
                    $nextSortOrder = $maxSortOrder === null ? 0 : ((int) $maxSortOrder + 1);
                    foreach ($newGalleryImagePaths as $offset => $galleryPath) {
                        $altText = trim((string) $request->input("gallery_alts.{$offset}", ''));
                        $product->images()->create([
                            'image_path' => $galleryPath,
                            'alt_text' => $altText !== '' ? $altText : null,
                            'sort_order' => $nextSortOrder + $offset,
                        ]);
                    }
                }

                if ($request->has('variations')) {
                    $removedVariations = $product->variations()->with('deliverables')->whereNotIn('id', $submittedVariationIds)->get();
                    foreach ($removedVariations as $removedVariation) {
                        foreach ($removedVariation->deliverables as $oldDeliverable) {
                            if ($oldDeliverable->file_path) {
                                $obsoleteFiles[] = ['disk' => 'local', 'path' => $oldDeliverable->file_path];
                            }
                        }
                    }

                    $product->variations()->whereNotIn('id', $submittedVariationIds)->delete();

                    foreach ($variationsToUpdate as $entry) {
                        $entry['model']->update($entry['data']);
                        if ($entry['deliverables'] !== null) {
                            $this->syncVariationDeliverables(
                                $request,
                                $entry['model'],
                                $entry['index'],
                                $entry['deliverables'],
                                $uploadedFiles,
                                $obsoleteFiles,
                            );
                        }
                    }

                    foreach ($variationsToCreate as $newVariation) {
                        $createdVariation = $product->variations()->create($newVariation['data']);
                        if ($newVariation['deliverables'] !== null) {
                            $this->syncVariationDeliverables(
                                $request,
                                $createdVariation,
                                $newVariation['index'],
                                $newVariation['deliverables'],
                                $uploadedFiles,
                                $obsoleteFiles,
                            );
                        }
                    }
                }
            });

            $this->deleteStoredFiles($obsoleteFiles);

            $newMinPrice = $product->variations()->where('is_active', true)->min('price');
            if ($newMinPrice !== null && $previousMinPriceFloat !== null && (float) $newMinPrice < $previousMinPriceFloat) {
                SendWishlistPriceDropNotificationJob::dispatch($product->id, (float) $newMinPrice, $previousMinPriceFloat);
            }

            app(AdminAuditService::class)->recordAudit(
                'product.update',
                $product,
                "Memperbarui produk \"{$product->title}\".",
                ['slug' => $product->slug, 'is_active' => $product->is_active]
            );

            return redirect()->route('admin.products.index')->with('success', 'Produk berhasil diperbarui.');
        } catch (\Throwable $e) {
            $this->deleteStoredFiles($uploadedFiles);

            Log::error('Gagal memperbarui produk.', [
                'product_id' => $product->id,
                'error' => $e->getMessage(),
            ]);

            return back()->withInput()->with('error', 'Gagal memperbarui produk. Silakan coba lagi.');
        }
    }

    public function destroy(Product $product): RedirectResponse
    {
        if ($product->orderItems()->exists() || Entitlement::where('product_id', $product->id)->exists()) {
            return redirect()->route('admin.products.index')
                ->with('error', 'Produk yang sudah pernah dibeli tidak dapat dihapus untuk menjaga riwayat transaksi. Silakan nonaktifkan status produk.');
        }

        /** @var array<int, array{disk: string, path: string}> $filesToDelete */
        $filesToDelete = [];

        if ($product->cover_image) {
            $filesToDelete[] = ['disk' => 'public', 'path' => $product->cover_image];
            $filesToDelete[] = ['disk' => 'public', 'path' => app(OpenGraphImageService::class)->ogPathFor($product->cover_image)];
        }

        foreach ($product->images as $galleryImage) {
            $filesToDelete[] = ['disk' => 'public', 'path' => $galleryImage->image_path];
        }

        foreach ($product->variations as $variation) {
            if ($variation->file_path) {
                $filesToDelete[] = ['disk' => 'google', 'path' => $variation->file_path];
            }

            foreach ($variation->deliverables as $deliverable) {
                if ($deliverable->file_path) {
                    $filesToDelete[] = ['disk' => 'local', 'path' => $deliverable->file_path];
                }
            }
        }

        $productTitle = $product->title;
        $productSlug = $product->slug;

        try {
            DB::transaction(function () use ($product, $productTitle, $productSlug): void {
                app(AdminAuditService::class)->recordAudit(
                    'product.delete',
                    $product,
                    "Menghapus produk \"{$productTitle}\".",
                    ['slug' => $productSlug]
                );

                $product->delete();
            });
        } catch (\Throwable $e) {
            Log::error('Gagal menghapus produk.', [
                'product_id' => $product->id,
                'error' => $e->getMessage(),
            ]);

            return redirect()->route('admin.products.index')->with('error', 'Gagal menghapus produk. Silakan coba lagi.');
        }

        $this->deleteStoredFiles($filesToDelete);

        return redirect()->route('admin.products.index')->with('success', 'Produk berhasil dihapus.');
    }

    public function toggleFeatured(Product $product, AdminAuditService $auditService): RedirectResponse
    {
        $newFeatured = ! $product->is_featured;
        $product->update([
            'is_featured' => $newFeatured,
        ]);

        $auditService->recordAudit(
            'product.toggle_featured',
            $product,
            ($newFeatured ? 'Menandai' : 'Menghapus tanda')." Produk Unggulan pada \"{$product->title}\".",
            ['is_featured' => $newFeatured]
        );

        return back()->with(
            'success',
            $product->is_featured
                ? "Produk \"{$product->title}\" ditandai sebagai Produk Unggulan."
                : "Produk \"{$product->title}\" dihapus dari Produk Unggulan."
        );
    }

    public function storeOrderBump(Request $request, Product $product, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'bump_product_id' => ['required', 'integer', 'exists:products,id'],
            'bump_product_variation_id' => ['required', 'integer', 'exists:product_variations,id'],
            'bump_price' => ['nullable', 'numeric', 'min:0'],
            'headline' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        if ((int) $validated['bump_product_id'] === $product->id) {
            return back()->with('error', 'Produk pelengkap tidak boleh sama dengan produk utama.');
        }

        $variationBelongsToProduct = Product::findOrFail((int) $validated['bump_product_id'])
            ->variations()
            ->whereKey((int) $validated['bump_product_variation_id'])
            ->exists();

        if (! $variationBelongsToProduct) {
            return back()->with('error', 'Varian tidak sesuai dengan produk pelengkap yang dipilih.');
        }

        $bump = $product->orderBumps()->create([
            'bump_product_id' => (int) $validated['bump_product_id'],
            'bump_product_variation_id' => (int) $validated['bump_product_variation_id'],
            'bump_price' => isset($validated['bump_price']) && $validated['bump_price'] !== '' ? (float) $validated['bump_price'] : null,
            'headline' => trim($validated['headline']),
            'description' => isset($validated['description']) ? trim((string) $validated['description']) : null,
            'is_active' => true,
        ]);

        $auditService->recordAudit(
            'product.order_bump_add',
            $bump,
            "Menambahkan Penawaran Tambahan pada produk \"{$product->title}\".",
            ['source_product_id' => $product->id, 'bump_product_id' => $bump->bump_product_id]
        );

        return back()->with('success', 'Penawaran Tambahan berhasil ditambahkan.');
    }

    public function destroyOrderBump(Product $product, ProductOrderBump $bump, AdminAuditService $auditService): RedirectResponse
    {
        abort_if($bump->source_product_id !== $product->id, 404);

        $auditService->recordAudit(
            'product.order_bump_delete',
            $bump,
            "Menghapus Penawaran Tambahan #{$bump->id} pada produk \"{$product->title}\".",
            ['source_product_id' => $product->id, 'bump_product_id' => $bump->bump_product_id]
        );

        $bump->delete();

        return back()->with('success', 'Penawaran Tambahan berhasil dihapus.');
    }

    /**
     * Store an uploaded file on the target disk and fail explicitly if storage returns false.
     */
    private function storeUploadedFile(UploadedFile $file, string $directory, string $disk): string
    {
        $path = $file->store($directory, $disk);

        if ($path === false) {
            throw new \RuntimeException("Gagal menyimpan file ke disk {$disk}.");
        }

        return $path;
    }

    /**
     * Delete stored files safely across disks without masking prior errors.
     *
     * @param  array<int, array{disk: string, path: string}>  $files
     */
    private function deleteStoredFiles(array $files): void
    {
        foreach ($files as $file) {
            try {
                Storage::disk($file['disk'])->delete($file['path']);
            } catch (\Throwable $e) {
                Log::warning('Gagal menghapus file penyimpanan.', [
                    'disk' => $file['disk'],
                    'path' => $file['path'],
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    private function syncProductTags(Product $product, string $rawTags): void
    {
        $names = array_values(array_unique(array_filter(array_map(
            static fn (string $part): string => trim($part),
            explode(',', $rawTags)
        ), static fn (string $name): bool => $name !== '')));

        $tagIds = [];
        foreach ($names as $name) {
            $slug = Str::slug($name);
            if ($slug === '') {
                continue;
            }

            $tag = Tag::firstOrCreate(
                ['slug' => $slug],
                ['name' => mb_substr($name, 0, 100)]
            );
            $tagIds[] = $tag->id;
        }

        $product->tags()->sync($tagIds);
    }

    /**
     * @return array<int, string>|null
     */
    private function normalizeFeatures(mixed $rawFeatures): ?array
    {
        if (! is_array($rawFeatures)) {
            return null;
        }

        $cleaned = array_values(array_filter(array_map(
            static fn (mixed $item): string => trim((string) ($item ?? '')),
            $rawFeatures
        ), static fn (string $item): bool => $item !== ''));

        return $cleaned !== [] ? array_slice($cleaned, 0, 8) : null;
    }

    /**
     * Sync deliverables for a variation, storing private files on disk `local` (`storage/app/private/deliverables`).
     *
     * @param  array<int, mixed>  $deliverablesInput
     * @param  array<int, array{disk: string, path: string}>  $uploadedFiles
     * @param  array<int, array{disk: string, path: string}>|null  $obsoleteFiles
     */
    private function syncVariationDeliverables(
        Request $request,
        ProductVariation $variation,
        int $variationIndex,
        array $deliverablesInput,
        array &$uploadedFiles,
        ?array &$obsoleteFiles = null,
    ): void {
        $existing = $variation->deliverables()->get()->keyBy('id');
        $keptIds = [];

        foreach (array_values($deliverablesInput) as $sortOrder => $rawItem) {
            if (! is_array($rawItem)) {
                continue;
            }

            $type = (string) ($rawItem['type'] ?? '');
            if (! in_array($type, ProductVariationDeliverable::TYPES, true)) {
                continue;
            }

            $label = trim((string) ($rawItem['label'] ?? ''));
            if ($label === '') {
                continue;
            }

            $deliverableId = isset($rawItem['id']) && is_numeric($rawItem['id']) ? (int) $rawItem['id'] : null;
            $model = $deliverableId !== null ? $existing->get($deliverableId) : null;

            $attributes = [
                'type' => $type,
                'label' => $label,
                'description' => isset($rawItem['description']) && trim((string) $rawItem['description']) !== ''
                    ? trim((string) $rawItem['description'])
                    : null,
                'target_url' => in_array($type, [ProductVariationDeliverable::TYPE_URL, ProductVariationDeliverable::TYPE_BOOKING], true)
                    && isset($rawItem['target_url']) && trim((string) $rawItem['target_url']) !== ''
                        ? trim((string) $rawItem['target_url'])
                        : null,
                'product_guide_id' => $type === ProductVariationDeliverable::TYPE_GUIDE
                    && isset($rawItem['product_guide_id']) && is_numeric($rawItem['product_guide_id'])
                        ? (int) $rawItem['product_guide_id']
                        : null,
                'booking_channel' => $type === ProductVariationDeliverable::TYPE_BOOKING
                    && in_array($rawItem['booking_channel'] ?? '', ProductVariationDeliverable::BOOKING_CHANNELS, true)
                        ? (string) $rawItem['booking_channel']
                        : ($type === ProductVariationDeliverable::TYPE_BOOKING ? 'whatsapp' : null),
                'booking_instructions' => $type === ProductVariationDeliverable::TYPE_BOOKING
                    && isset($rawItem['booking_instructions']) && trim((string) $rawItem['booking_instructions']) !== ''
                        ? trim((string) $rawItem['booking_instructions'])
                        : null,
                'sort_order' => isset($rawItem['sort_order']) && is_numeric($rawItem['sort_order'])
                    ? (int) $rawItem['sort_order']
                    : $sortOrder,
                'is_active' => array_key_exists('is_active', $rawItem)
                    ? filter_var($rawItem['is_active'], FILTER_VALIDATE_BOOLEAN)
                    : true,
            ];

            $uploadedFile = $request->file("variations.{$variationIndex}.deliverables.{$sortOrder}.file");
            if ($type === ProductVariationDeliverable::TYPE_PRIVATE_FILE) {
                if ($uploadedFile instanceof UploadedFile) {
                    $path = $this->storeUploadedFile($uploadedFile, "deliverables/{$variation->id}", 'local');
                    $uploadedFiles[] = ['disk' => 'local', 'path' => $path];

                    if ($model && $model->file_path && $obsoleteFiles !== null) {
                        $obsoleteFiles[] = ['disk' => 'local', 'path' => $model->file_path];
                    }

                    $attributes['file_path'] = $path;
                    $attributes['file_original_name'] = $uploadedFile->getClientOriginalName();
                    $attributes['file_size_bytes'] = $uploadedFile->getSize() ?: null;
                } elseif (! $model || ! $model->file_path) {
                    continue;
                }
            } elseif ($model && $model->file_path && $obsoleteFiles !== null) {
                $obsoleteFiles[] = ['disk' => 'local', 'path' => $model->file_path];
                $attributes['file_path'] = null;
                $attributes['file_original_name'] = null;
                $attributes['file_size_bytes'] = null;
            }

            if ($model) {
                $model->update($attributes);
                $keptIds[] = $model->id;
            } else {
                $created = $variation->deliverables()->create($attributes);
                $keptIds[] = $created->id;
            }
        }

        foreach ($existing->whereNotIn('id', $keptIds) as $removed) {
            if ($removed->file_path && $obsoleteFiles !== null) {
                $obsoleteFiles[] = ['disk' => 'local', 'path' => $removed->file_path];
            }
            $removed->delete();
        }
    }

    private function baseProductUrl(): string
    {
        return rtrim((string) config('app.url', url('/')), '/').'/products/';
    }

    private function generateUniqueSlug(string $title, ?int $ignoreProductId = null): string
    {
        $base = Str::slug($title) ?: 'produk';
        $candidate = mb_substr($base, 0, 240);
        $finalSlug = $candidate;
        $counter = 2;

        while (
            Product::query()
                ->where('slug', $finalSlug)
                ->when($ignoreProductId !== null, fn ($q) => $q->whereKeyNot($ignoreProductId))
                ->exists()
        ) {
            $suffix = '-'.$counter;
            $finalSlug = mb_substr($candidate, 0, 255 - strlen($suffix)).$suffix;
            $counter++;
        }

        return $finalSlug;
    }
}
