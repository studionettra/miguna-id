<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreProductRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Models\Product;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $query = Product::with(['category', 'variations']);

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->input('category_id'));
        }

        if ($request->input('status') === 'active') {
            $query->where('is_active', true);
        } elseif ($request->input('status') === 'draft') {
            $query->where('is_active', false);
        } elseif ($request->input('status') === 'featured') {
            $query->where('is_featured', true);
        }

        if ($request->input('featured') === '1') {
            $query->where('is_featured', true);
        }

        $products = $query->latest()->paginate(10)->withQueryString();
        $categories = Category::orderBy('name')->get(['id', 'name']);

        return Inertia::render('Admin/Products/Index', [
            'products' => $products,
            'categories' => $categories,
            'filters' => $request->only(['search', 'category_id', 'status']),
        ]);
    }

    public function create()
    {
        $categories = Category::where('is_active', true)->get();

        return Inertia::render('Admin/Products/Create', [
            'categories' => $categories,
        ]);
    }

    public function store(StoreProductRequest $request)
    {
        /** @var array<int, array{disk: string, path: string}> $uploadedFiles */
        $uploadedFiles = [];

        try {
            $coverImagePath = $this->storeUploadedFile($request->file('cover_image'), 'products/covers', 'public');
            $uploadedFiles[] = ['disk' => 'public', 'path' => $coverImagePath];

            $galleryImagePaths = [];
            if ($request->hasFile('gallery_images')) {
                foreach ($request->file('gallery_images') as $galleryFile) {
                    if ($galleryFile instanceof UploadedFile) {
                        $path = $this->storeUploadedFile($galleryFile, 'products/gallery', 'public');
                        $uploadedFiles[] = ['disk' => 'public', 'path' => $path];
                        $galleryImagePaths[] = $path;
                    }
                }
            }

            $previewPdfPath = null;
            if ($request->hasFile('preview_pdf')) {
                $previewPdfPath = $this->storeUploadedFile($request->file('preview_pdf'), 'products/previews', 'public');
                $uploadedFiles[] = ['disk' => 'public', 'path' => $previewPdfPath];
            }

            $preparedVariations = [];
            foreach ($request->variations as $variationData) {
                $preparedVariations[] = [
                    'name' => $variationData['name'],
                    'price' => $variationData['price'],
                    'delivery_type' => 'url',
                    'platform_type' => $variationData['platform_type'] ?? 'gdrive',
                    'access_strategy' => $variationData['access_strategy'] ?? 'public_url',
                    'requires_license_key' => filter_var($variationData['requires_license_key'] ?? false, FILTER_VALIDATE_BOOLEAN),
                    'max_activations' => max(1, (int) ($variationData['max_activations'] ?? 2)),
                    'file_path' => null,
                    'file_url' => $variationData['file_url'],
                    'is_active' => true,
                ];
            }

            $sanitizedDescription = HtmlSanitizer::sanitize($request->description);

            DB::transaction(function () use ($request, $sanitizedDescription, $coverImagePath, $previewPdfPath, $preparedVariations, $galleryImagePaths): void {
                $product = Product::create([
                    'title' => $request->title,
                    'slug' => Str::slug($request->title).'-'.uniqid(),
                    'category_id' => $request->category_id,
                    'description' => $sanitizedDescription,
                    'meta_title' => $request->filled('meta_title') ? trim((string) $request->input('meta_title')) : null,
                    'meta_description' => $request->filled('meta_description') ? trim((string) $request->input('meta_description')) : null,
                    'demo_url' => $request->demo_url,
                    'preview_pdf' => $previewPdfPath,
                    'code_snippet' => $request->code_snippet,
                    'code_snippet_lang' => $request->code_snippet_lang ?? 'php',
                    'cover_image' => $coverImagePath,
                    'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
                    'is_featured' => $request->boolean('is_featured'),
                    'featured_order' => $request->filled('featured_order') ? (int) $request->input('featured_order') : null,
                ]);

                foreach ($preparedVariations as $variationAttributes) {
                    $product->variations()->create($variationAttributes);
                }

                foreach ($galleryImagePaths as $sortOrder => $galleryPath) {
                    $altText = trim((string) $request->input("gallery_alts.{$sortOrder}", ''));
                    $product->images()->create([
                        'image_path' => $galleryPath,
                        'alt_text' => $altText !== '' ? $altText : null,
                        'sort_order' => $sortOrder,
                    ]);
                }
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

    public function edit(Product $product)
    {
        $categories = Category::where('is_active', true)->get();
        // Load all variations and gallery images, exposing file_url for admin editing
        $product->load(['variations', 'images']);
        $product->variations->each->makeVisible(['file_path', 'file_url']);

        return Inertia::render('Admin/Products/Edit', [
            'product' => $product,
            'categories' => $categories,
        ]);
    }

    public function update(UpdateProductRequest $request, Product $product)
    {
        $submittedVariationIds = [];
        $existingVariations = collect();

        if ($request->has('variations')) {
            $submittedVariationIds = collect($request->variations)->pluck('id')->filter()->toArray();
            $existingVariations = $product->variations()->get()->keyBy('id');
            $removedVariationIds = $existingVariations->whereNotIn('id', $submittedVariationIds)->pluck('id')->all();

            if ($removedVariationIds !== [] && (
                OrderItem::whereIn('product_variation_id', $removedVariationIds)->exists()
                || Entitlement::whereIn('product_variation_id', $removedVariationIds)->exists()
            )) {
                return back()->withInput()->with('error', 'Variasi yang sudah pernah dibeli tidak dapat dihapus untuk menjaga riwayat transaksi dan akses pembeli.');
            }
        }

        /** @var array<int, array{disk: string, path: string}> $uploadedFiles */
        $uploadedFiles = [];
        /** @var array<int, array{disk: string, path: string}> $obsoleteFiles */
        $obsoleteFiles = [];

        try {
            $data = [
                'title' => $request->title,
                'category_id' => $request->category_id,
                'description' => HtmlSanitizer::sanitize($request->description),
                'meta_title' => $request->filled('meta_title') ? trim((string) $request->input('meta_title')) : null,
                'meta_description' => $request->filled('meta_description') ? trim((string) $request->input('meta_description')) : null,
                'demo_url' => $request->demo_url,
                'code_snippet' => $request->code_snippet,
                'code_snippet_lang' => $request->code_snippet_lang ?? 'php',
                'is_active' => $request->has('is_active') ? $request->boolean('is_active') : $product->is_active,
                'is_featured' => $request->has('is_featured') ? $request->boolean('is_featured') : $product->is_featured,
                'featured_order' => $request->has('featured_order')
                    ? ($request->filled('featured_order') ? (int) $request->input('featured_order') : null)
                    : $product->featured_order,
            ];

            if ($request->hasFile('preview_pdf')) {
                $newPreviewPdfPath = $this->storeUploadedFile($request->file('preview_pdf'), 'products/previews', 'public');
                $uploadedFiles[] = ['disk' => 'public', 'path' => $newPreviewPdfPath];
                $data['preview_pdf'] = $newPreviewPdfPath;

                if ($product->preview_pdf) {
                    $obsoleteFiles[] = ['disk' => 'public', 'path' => $product->preview_pdf];
                }
            } elseif ($request->boolean('remove_preview_pdf') && $product->preview_pdf) {
                $obsoleteFiles[] = ['disk' => 'public', 'path' => $product->preview_pdf];
                $data['preview_pdf'] = null;
            }

            if ($request->hasFile('cover_image')) {
                $newCoverImagePath = $this->storeUploadedFile($request->file('cover_image'), 'products/covers', 'public');
                $uploadedFiles[] = ['disk' => 'public', 'path' => $newCoverImagePath];
                $data['cover_image'] = $newCoverImagePath;

                if ($product->cover_image) {
                    $obsoleteFiles[] = ['disk' => 'public', 'path' => $product->cover_image];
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
                    if ($galleryFile instanceof UploadedFile) {
                        $path = $this->storeUploadedFile($galleryFile, 'products/gallery', 'public');
                        $uploadedFiles[] = ['disk' => 'public', 'path' => $path];
                        $newGalleryImagePaths[] = $path;
                    }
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

                foreach ($request->variations as $variationData) {
                    if (! empty($variationData['id'])) {
                        $variation = $existingVariations->get($variationData['id']);
                        if (! $variation) {
                            continue;
                        }

                        $updateData = [
                            'name' => $variationData['name'],
                            'price' => $variationData['price'],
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

                        $variationsToUpdate[] = ['model' => $variation, 'data' => $updateData];
                    } else {
                        $variationsToCreate[] = [
                            'name' => $variationData['name'],
                            'price' => $variationData['price'],
                            'delivery_type' => 'url',
                            'platform_type' => $variationData['platform_type'] ?? 'gdrive',
                            'access_strategy' => $variationData['access_strategy'] ?? 'public_url',
                            'requires_license_key' => filter_var($variationData['requires_license_key'] ?? false, FILTER_VALIDATE_BOOLEAN),
                            'max_activations' => max(1, (int) ($variationData['max_activations'] ?? 2)),
                            'file_path' => null,
                            'file_url' => $variationData['file_url'],
                            'is_active' => true,
                        ];
                    }
                }
            }

            DB::transaction(function () use ($request, $product, $data, $submittedVariationIds, $variationsToUpdate, $variationsToCreate, $removedImageIds, $newGalleryImagePaths): void {
                $product->update($data);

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
                    $product->variations()->whereNotIn('id', $submittedVariationIds)->delete();

                    foreach ($variationsToUpdate as $entry) {
                        $entry['model']->update($entry['data']);
                    }

                    foreach ($variationsToCreate as $newVariation) {
                        $product->variations()->create($newVariation);
                    }
                }
            });

            $this->deleteStoredFiles($obsoleteFiles);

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

    public function destroy(Product $product)
    {
        if ($product->orderItems()->exists() || Entitlement::where('product_id', $product->id)->exists()) {
            return redirect()->route('admin.products.index')
                ->with('error', 'Produk yang sudah pernah dibeli tidak dapat dihapus untuk menjaga riwayat transaksi. Silakan nonaktifkan status produk.');
        }

        /** @var array<int, array{disk: string, path: string}> $filesToDelete */
        $filesToDelete = [];

        if ($product->cover_image) {
            $filesToDelete[] = ['disk' => 'public', 'path' => $product->cover_image];
        }

        if ($product->preview_pdf) {
            $filesToDelete[] = ['disk' => 'public', 'path' => $product->preview_pdf];
        }

        foreach ($product->images as $galleryImage) {
            $filesToDelete[] = ['disk' => 'public', 'path' => $galleryImage->image_path];
        }

        foreach ($product->variations as $variation) {
            if ($variation->file_path) {
                $filesToDelete[] = ['disk' => 'google', 'path' => $variation->file_path];
            }
        }

        try {
            DB::transaction(function () use ($product): void {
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

    public function toggleFeatured(Product $product)
    {
        $product->update([
            'is_featured' => ! $product->is_featured,
        ]);

        return back()->with(
            'success',
            $product->is_featured
                ? "Produk \"{$product->title}\" ditandai sebagai Produk Unggulan."
                : "Produk \"{$product->title}\" dihapus dari Produk Unggulan."
        );
    }

    /**
     * Store an uploaded file on the target disk and fail explicitly if storage returns false.
     */
    private function storeUploadedFile(UploadedFile $file, string $directory, string $disk): string
    {
        $path = $file->store($directory, $disk);

        if ($path === false) {
            throw new \RuntimeException("Gagal menyimpan berkas ke disk {$disk}.");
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
                Log::warning('Gagal menghapus berkas penyimpanan.', [
                    'disk' => $file['disk'],
                    'path' => $file['path'],
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }
}
