<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\AdminAuditService;
use App\Support\HomeContentDefaults;
use App\Support\HtmlSanitizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Category::withCount(['products', 'articles']);

        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        $status = $this->queryString($request, 'status');
        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $categories = $query->latest()->paginate(10)->withQueryString();

        return Inertia::render('Admin/Categories/Index', [
            'categories' => $categories,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Categories/Create', [
            'iconOptions' => HomeContentDefaults::ICON_WHITELIST,
        ]);
    }

    public function store(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        if ($request->filled('slug')) {
            $normalizedSlug = Str::slug((string) $request->input('slug'));
            $request->merge(['slug' => $normalizedSlug !== '' ? $normalizedSlug : null]);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'description' => 'nullable|string',
            'icon' => ['nullable', 'string', 'max:255', Rule::in(HomeContentDefaults::ICON_WHITELIST)],
            'is_active' => 'boolean',
        ]);

        if (empty($validated['slug'])) {
            $baseSlug = Str::slug($validated['name']) ?: 'kategori';
            $slug = $baseSlug;
            $counter = 1;
            while (Category::where('slug', $slug)->exists()) {
                $slug = $baseSlug.'-'.$counter;
                $counter++;
            }
            $validated['slug'] = $slug;
        }

        if (isset($validated['description'])) {
            $validated['description'] = HtmlSanitizer::sanitize($validated['description']);
        }

        $category = Category::create($validated);

        $auditService->recordAudit(
            'category.create',
            $category,
            "Menambahkan kategori \"{$category->name}\".",
            ['slug' => $category->slug, 'is_active' => $category->is_active]
        );

        return redirect()->route('admin.categories.index')->with('success', 'Kategori berhasil ditambahkan.');
    }

    public function edit(Category $category): Response
    {
        return Inertia::render('Admin/Categories/Edit', [
            'category' => $category,
            'iconOptions' => HomeContentDefaults::ICON_WHITELIST,
        ]);
    }

    public function update(Request $request, Category $category, AdminAuditService $auditService): RedirectResponse
    {
        if ($request->filled('slug')) {
            $normalizedSlug = Str::slug((string) $request->input('slug'));
            $request->merge(['slug' => $normalizedSlug !== '' ? $normalizedSlug : null]);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('categories')->ignore($category->id)],
            'description' => 'nullable|string',
            'icon' => ['nullable', 'string', 'max:255', Rule::in(HomeContentDefaults::ICON_WHITELIST)],
            'is_active' => 'boolean',
        ]);

        if (empty($validated['slug'])) {
            $baseSlug = Str::slug($validated['name']) ?: 'kategori';
            $slug = $baseSlug;
            $counter = 1;
            while (Category::where('slug', $slug)->where('id', '!=', $category->id)->exists()) {
                $slug = $baseSlug.'-'.$counter;
                $counter++;
            }
            $validated['slug'] = $slug;
        }

        if (isset($validated['description'])) {
            $validated['description'] = HtmlSanitizer::sanitize($validated['description']);
        }

        $category->update($validated);

        $auditService->recordAudit(
            'category.update',
            $category,
            "Memperbarui kategori \"{$category->name}\".",
            ['slug' => $category->slug, 'is_active' => $category->is_active]
        );

        return redirect()->route('admin.categories.index')->with('success', 'Kategori berhasil diperbarui.');
    }

    public function destroy(Category $category, AdminAuditService $auditService): RedirectResponse
    {
        if ($category->products()->exists()) {
            return redirect()->route('admin.categories.index')->with('error', 'Kategori tidak dapat dihapus karena masih memuat produk.');
        }

        if ($category->articles()->exists()) {
            return redirect()->route('admin.categories.index')->with('error', 'Kategori tidak dapat dihapus karena masih digunakan oleh artikel.');
        }

        $name = $category->name;
        $slug = $category->slug;

        $auditService->recordAudit(
            'category.delete',
            $category,
            "Menghapus kategori \"{$name}\".",
            ['slug' => $slug]
        );

        $category->delete();

        return redirect()->route('admin.categories.index')->with('success', 'Kategori berhasil dihapus.');
    }
}
