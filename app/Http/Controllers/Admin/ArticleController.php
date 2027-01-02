<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Category;
use App\Services\AdminAuditService;
use App\Services\OpenGraphImageService;
use App\Support\HtmlSanitizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Article::with('category');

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
        if ($status === 'published') {
            $query->where('is_published', true);
        } elseif ($status === 'draft') {
            $query->where('is_published', false);
        }

        $articles = $query->latest()->paginate(10)->withQueryString();
        $categories = Category::orderBy('name')->get(['id', 'name']);

        return Inertia::render('Admin/Articles/Index', [
            'articles' => $articles,
            'categories' => $categories,
            'filters' => $request->only(['search', 'category_id', 'status']),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Articles/Create', [
            'categories' => Category::all(),
        ]);
    }

    public function store(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        if ($request->filled('slug')) {
            $normalizedSlug = Str::slug((string) $request->input('slug'));
            $request->merge(['slug' => $normalizedSlug !== '' ? $normalizedSlug : null]);
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => ['nullable', 'string', 'max:255', 'unique:articles,slug'],
            'content' => 'required|string',
            'category_id' => 'nullable|exists:categories,id',
            'is_published' => 'boolean',
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:2048',
            'excerpt' => 'nullable|string|max:1000',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string|max:1000',
        ]);

        if (empty($validated['slug'])) {
            $baseSlug = Str::slug($validated['title']) ?: 'artikel';
            $slug = $baseSlug;
            if (Article::where('slug', $baseSlug)->exists()) {
                $slug = $baseSlug.'-'.Str::lower(Str::random(5));
            }
            $validated['slug'] = $slug;
        }
        $validated['content'] = HtmlSanitizer::sanitize($validated['content']);
        $validated['author_id'] = auth()->id();
        $isPublished = $request->boolean('is_published');
        $validated['is_published'] = $isPublished;

        if ($isPublished) {
            $validated['published_at'] = now();
        }

        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('articles', 'public');
            if (is_string($validated['cover_image'])) {
                app(OpenGraphImageService::class)->generateFromPublicDisk($validated['cover_image']);
            }
        }

        $article = Article::create($validated);

        $auditService->recordAudit(
            'article.create',
            $article,
            "Menambahkan artikel \"{$article->title}\".",
            ['slug' => $article->slug, 'is_published' => $article->is_published]
        );

        return redirect()->route('admin.articles.index')->with('success', 'Artikel berhasil ditambahkan.');
    }

    public function edit(Article $article): Response
    {
        return Inertia::render('Admin/Articles/Edit', [
            'article' => $article,
            'categories' => Category::all(),
        ]);
    }

    public function update(Request $request, Article $article, AdminAuditService $auditService): RedirectResponse
    {
        if ($request->filled('slug')) {
            $normalizedSlug = Str::slug((string) $request->input('slug'));
            $request->merge(['slug' => $normalizedSlug !== '' ? $normalizedSlug : null]);
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('articles', 'slug')->ignore($article->id)],
            'content' => 'required|string',
            'category_id' => 'nullable|exists:categories,id',
            'is_published' => 'boolean',
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:2048',
            'remove_cover_image' => 'nullable|boolean',
            'excerpt' => 'nullable|string|max:1000',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string|max:1000',
        ]);

        unset($validated['remove_cover_image']);

        if (empty($validated['slug'])) {
            unset($validated['slug']);
        }

        $isPublished = $request->boolean('is_published');
        $validated['is_published'] = $isPublished;

        if ($isPublished && ! $article->published_at) {
            $validated['published_at'] = now();
        } elseif (! $isPublished) {
            $validated['published_at'] = null;
        }

        $ogService = app(OpenGraphImageService::class);
        if ($request->hasFile('cover_image')) {
            if ($article->cover_image) {
                Storage::disk('public')->delete($article->cover_image);
                $ogService->deleteForPublicCover($article->cover_image);
            }
            $validated['cover_image'] = $request->file('cover_image')->store('articles', 'public');
            if (is_string($validated['cover_image'])) {
                $ogService->generateFromPublicDisk($validated['cover_image']);
            }
        } elseif ($request->boolean('remove_cover_image') && $article->cover_image) {
            Storage::disk('public')->delete($article->cover_image);
            $ogService->deleteForPublicCover($article->cover_image);
            $validated['cover_image'] = null;
        }

        $validated['content'] = HtmlSanitizer::sanitize($validated['content']);

        $article->update($validated);

        $auditService->recordAudit(
            'article.update',
            $article,
            "Memperbarui artikel \"{$article->title}\".",
            ['slug' => $article->slug, 'is_published' => $article->is_published]
        );

        return redirect()->route('admin.articles.index')->with('success', 'Artikel berhasil diperbarui.');
    }

    public function destroy(Article $article, AdminAuditService $auditService): RedirectResponse
    {
        $title = $article->title;
        $slug = $article->slug;

        $auditService->recordAudit(
            'article.delete',
            $article,
            "Menghapus artikel \"{$title}\".",
            ['slug' => $slug]
        );

        if ($article->cover_image) {
            Storage::disk('public')->delete($article->cover_image);
            app(OpenGraphImageService::class)->deleteForPublicCover($article->cover_image);
        }
        $article->delete();

        return redirect()->route('admin.articles.index')->with('success', 'Artikel berhasil dihapus.');
    }
}
