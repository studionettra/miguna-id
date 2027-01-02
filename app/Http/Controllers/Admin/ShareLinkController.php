<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Order;
use App\Models\Product;
use App\Models\ShareLink;
use App\Services\AdminAuditService;
use App\Services\TrafficAttributionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ShareLinkController extends Controller
{
    public const DEFAULT_TARGET_SEARCH_LIMIT = 10;

    public const MAX_TARGET_SEARCH_LIMIT = 30;

    public function index(Request $request): Response|RedirectResponse
    {
        if ($request->boolean('create')) {
            return redirect()->route('admin.share-links.create', array_filter([
                'target_type' => $this->queryString($request, 'target_type') ?: null,
                'target_id' => $request->query('target_id'),
            ]));
        }

        $user = $request->user();
        $canFinance = (bool) $user?->hasPermission('manage-finance');

        $search = $this->queryString($request, 'search');
        $platform = $this->queryString($request, 'platform');
        $status = $this->queryString($request, 'status');

        $query = ShareLink::query()
            ->withCount(['orders as paid_orders_count' => fn ($q) => $q->where('status', 'paid')->where('total_amount', '>', 0)])
            ->when($canFinance, fn ($q) => $q->withSum(
                ['orders as paid_revenue' => fn ($oq) => $oq->where('status', 'paid')->where('total_amount', '>', 0)],
                'total_amount'
            ))
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%")
                        ->orWhere('promo_name', 'like', "%{$search}%");
                });
            })
            ->when($platform !== '' && array_key_exists($platform, ShareLink::PLATFORMS), fn ($q) => $q->where('platform', $platform))
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest();

        $links = $query->paginate(20)->withQueryString()->through(fn (ShareLink $link): array => [
            'id' => $link->id,
            'code' => $link->code,
            'short_url' => $link->shortUrl(),
            'name' => $link->name,
            'target_type' => $link->target_type,
            'target_type_label' => ShareLink::TARGET_TYPES[$link->target_type] ?? $link->target_type,
            'target_id' => $link->target_id,
            'target_url' => $link->target_url,
            'destination_url' => $link->resolveDestinationUrl(),
            'platform' => $link->platform,
            'platform_label' => ShareLink::platformLabel($link->platform),
            'placement' => $link->placement,
            'placement_label' => ShareLink::placementLabel($link->placement),
            'promo_name' => $link->promo_name,
            'clicks_count' => (int) $link->clicks_count,
            'unique_clicks_count' => (int) $link->unique_clicks_count,
            'paid_orders_count' => (int) ($link->paid_orders_count ?? 0),
            'paid_revenue' => $canFinance ? (float) ($link->paid_revenue ?? 0) : null,
            'is_active' => (bool) $link->is_active,
            'created_at' => $link->created_at?->toIso8601String(),
        ]);

        $totalLinks = ShareLink::query()->count();
        $activeLinks = ShareLink::query()->where('is_active', true)->count();
        $totalClicks = (int) ShareLink::query()->sum('clicks_count');
        $totalPaidOrders = Order::query()
            ->whereNotNull('share_link_id')
            ->where('status', 'paid')
            ->where('total_amount', '>', 0)
            ->count();

        return Inertia::render('Admin/ShareLinks/Index', [
            'links' => $links,
            'stats' => [
                'total_links' => $totalLinks,
                'active_links' => $activeLinks,
                'total_clicks' => $totalClicks,
                'paid_orders' => $totalPaidOrders,
            ],
            'filters' => [
                'search' => $search,
                'platform' => $platform,
                'status' => $status,
            ],
            'platforms' => ShareLink::PLATFORMS,
            'canFinance' => $canFinance,
        ]);
    }

    public function create(Request $request): Response
    {
        $prefillTargetType = $this->queryString($request, 'target_type');
        $prefillTargetId = $request->query('target_id');
        $prefill = array_key_exists($prefillTargetType, ShareLink::TARGET_TYPES)
            ? [
                'target_type' => $prefillTargetType,
                'target_id' => is_numeric($prefillTargetId) ? (int) $prefillTargetId : null,
            ]
            : null;

        return Inertia::render('Admin/ShareLinks/Create', [
            'options' => $this->formOptions(),
            'prefill' => $prefill,
            'selectedTarget' => $prefill !== null
                ? $this->resolveSelectedTarget($prefill['target_type'], $prefill['target_id'])
                : null,
            'baseGoUrl' => $this->baseGoUrl(),
        ]);
    }

    public function searchTargets(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', Rule::in(['product', 'article'])],
            'q' => ['nullable', 'string', 'max:100'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_TARGET_SEARCH_LIMIT],
        ]);

        $type = (string) $validated['type'];
        $keyword = trim((string) ($validated['q'] ?? ''));
        $limit = (int) ($validated['limit'] ?? self::DEFAULT_TARGET_SEARCH_LIMIT);

        $query = $type === 'product'
            ? Product::query()->where('is_active', true)
            : Article::query()->where('is_published', true);

        if ($keyword !== '') {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($keyword));
            $likeTerm = "%{$escaped}%";
            $prefixTerm = "{$escaped}%";

            $query->where(function ($sub) use ($likeTerm): void {
                $sub->whereRaw("LOWER(title) LIKE ? ESCAPE '!'", [$likeTerm])
                    ->orWhereRaw("LOWER(slug) LIKE ? ESCAPE '!'", [$likeTerm]);
            });

            $total = (clone $query)->count();

            $items = $query
                ->orderByRaw("CASE WHEN LOWER(title) LIKE ? ESCAPE '!' THEN 0 ELSE 1 END", [$prefixTerm])
                ->orderByDesc('id')
                ->limit($limit)
                ->get(['id', 'title', 'slug'])
                ->map(fn (Product|Article $item): array => [
                    'id' => $item->id,
                    'title' => $item->title,
                    'slug' => $item->slug,
                    'is_available' => true,
                ])
                ->values();
        } else {
            $total = (clone $query)->count();

            $items = $query
                ->orderByDesc('id')
                ->limit($limit)
                ->get(['id', 'title', 'slug'])
                ->map(fn (Product|Article $item): array => [
                    'id' => $item->id,
                    'title' => $item->title,
                    'slug' => $item->slug,
                    'is_available' => true,
                ])
                ->values();
        }

        return response()->json([
            'items' => $items,
            'total' => $total,
            'has_more' => $total > $items->count(),
        ]);
    }

    public function edit(ShareLink $shareLink): Response
    {
        return Inertia::render('Admin/ShareLinks/Edit', [
            'shareLink' => [
                'id' => $shareLink->id,
                'code' => $shareLink->code,
                'short_url' => $shareLink->shortUrl(),
                'name' => $shareLink->name,
                'target_type' => $shareLink->target_type,
                'target_id' => $shareLink->target_id,
                'target_url' => $shareLink->target_url,
                'platform' => $shareLink->platform,
                'placement' => $shareLink->placement,
                'promo_name' => $shareLink->promo_name,
                'is_active' => (bool) $shareLink->is_active,
            ],
            'options' => $this->formOptions(),
            'selectedTarget' => $this->resolveSelectedTarget($shareLink->target_type, $shareLink->target_id),
            'baseGoUrl' => $this->baseGoUrl(),
        ]);
    }

    public function store(Request $request, TrafficAttributionService $attribution, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $this->validatePayload($request);
        $code = $this->resolveUniqueCode($validated['code'] ?? null, $validated['name'], $validated['platform']);
        $targetUrl = $this->resolveTargetUrlToStore($validated['target_type'], $validated['target_id'] ?? null, $validated['target_url'] ?? '');

        $link = ShareLink::create([
            'code' => $code,
            'name' => trim($validated['name']),
            'target_type' => $validated['target_type'],
            'target_id' => in_array($validated['target_type'], ['product', 'article'], true) ? ($validated['target_id'] ?? null) : null,
            'target_url' => $targetUrl,
            'platform' => $validated['platform'],
            'placement' => $validated['placement'],
            'promo_name' => $attribution->sanitizeTag($validated['promo_name'] ?? null),
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()?->id,
        ]);

        $auditService->recordAudit('share_link.create', $link, "Membuat Link Promosi {$link->code}.");

        return redirect()->route('admin.share-links.index')->with('success', 'Link Promosi berhasil dibuat.');
    }

    public function update(Request $request, ShareLink $shareLink, TrafficAttributionService $attribution, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $this->validatePayload($request, $shareLink->id);
        $code = $this->resolveUniqueCode($validated['code'] ?? $shareLink->code, $validated['name'], $validated['platform'], $shareLink->id);
        $targetUrl = $this->resolveTargetUrlToStore($validated['target_type'], $validated['target_id'] ?? null, $validated['target_url'] ?? '');

        $shareLink->update([
            'code' => $code,
            'name' => trim($validated['name']),
            'target_type' => $validated['target_type'],
            'target_id' => in_array($validated['target_type'], ['product', 'article'], true) ? ($validated['target_id'] ?? null) : null,
            'target_url' => $targetUrl,
            'platform' => $validated['platform'],
            'placement' => $validated['placement'],
            'promo_name' => $attribution->sanitizeTag($validated['promo_name'] ?? null),
            'is_active' => $validated['is_active'] ?? $shareLink->is_active,
        ]);

        $auditService->recordAudit('share_link.update', $shareLink, "Memperbarui Link Promosi {$shareLink->code}.");

        return redirect()->route('admin.share-links.index')->with('success', 'Link Promosi berhasil diperbarui.');
    }

    public function toggle(ShareLink $shareLink, AdminAuditService $auditService): RedirectResponse
    {
        $shareLink->update(['is_active' => ! $shareLink->is_active]);

        $statusLabel = $shareLink->is_active ? 'diaktifkan' : 'dinonaktifkan';
        $auditService->recordAudit('share_link.toggle', $shareLink, "Link Promosi {$shareLink->code} {$statusLabel}.");

        return back()->with('success', "Link Promosi berhasil {$statusLabel}.");
    }

    public function destroy(ShareLink $shareLink, AdminAuditService $auditService): RedirectResponse
    {
        $code = $shareLink->code;
        DB::transaction(function () use ($shareLink): void {
            $shareLink->delete();
        });

        $auditService->recordAudit('share_link.delete', null, "Menghapus Link Promosi {$code}.");

        return back()->with('success', 'Link Promosi berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function formOptions(): array
    {
        return [
            'platforms' => ShareLink::PLATFORMS,
            'platform_placements' => ShareLink::platformPlacementOptions(),
            'target_types' => ShareLink::TARGET_TYPES,
        ];
    }

    /**
     * @return array{id: int, title: string, slug: string, is_available: bool}|null
     */
    private function resolveSelectedTarget(?string $targetType, ?int $targetId): ?array
    {
        if ($targetId === null || $targetId <= 0) {
            return null;
        }

        if ($targetType === 'product') {
            $product = Product::query()
                ->whereKey($targetId)
                ->first(['id', 'title', 'slug', 'is_active']);

            if ($product === null) {
                return null;
            }

            return [
                'id' => $product->id,
                'title' => $product->title,
                'slug' => $product->slug,
                'is_available' => (bool) $product->is_active,
            ];
        }

        if ($targetType === 'article') {
            $article = Article::query()
                ->whereKey($targetId)
                ->first(['id', 'title', 'slug', 'is_published']);

            if ($article === null) {
                return null;
            }

            return [
                'id' => $article->id,
                'title' => $article->title,
                'slug' => $article->slug,
                'is_available' => (bool) $article->is_published,
            ];
        }

        return null;
    }

    private function baseGoUrl(): string
    {
        return rtrim((string) config('app.url', url('/')), '/').'/go/';
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePayload(Request $request, ?int $ignoreId = null): array
    {
        $rawCode = $request->input('code');
        if (is_string($rawCode) && trim($rawCode) !== '') {
            $request->merge(['code' => strtolower(trim($rawCode))]);
        } else {
            $request->merge(['code' => null]);
        }

        $targetType = is_string($request->input('target_type')) ? $request->input('target_type') : '';
        $appHost = strtolower((string) parse_url((string) config('app.url', ''), PHP_URL_HOST));

        $targetIdRules = ['nullable', 'integer'];
        if ($targetType === 'product') {
            $targetIdRules = ['required', 'integer', Rule::exists('products', 'id')];
        } elseif ($targetType === 'article') {
            $targetIdRules = ['required', 'integer', Rule::exists('articles', 'id')];
        }

        $targetUrlRules = ['nullable', 'string', 'max:500'];
        if ($targetType === 'custom') {
            $targetUrlRules = [
                'required',
                'string',
                'max:500',
                function (string $attribute, mixed $value, \Closure $fail) use ($appHost): void {
                    $url = trim((string) $value);
                    if ($url === '') {
                        $fail('Link tujuan wajib diisi.');

                        return;
                    }

                    if (str_starts_with($url, '/')) {
                        if (str_starts_with($url, '//')) {
                            $fail('Link tujuan harus mengarah ke halaman di dalam situs ini.');
                        }

                        return;
                    }

                    if (! preg_match('/^https?:\/\//i', $url)) {
                        $fail('Link tujuan harus diawali dengan / atau alamat situs ini.');

                        return;
                    }

                    $host = strtolower((string) parse_url($url, PHP_URL_HOST));
                    if ($host === '' || ($appHost !== '' && $host !== $appHost)) {
                        $fail('Link tujuan harus mengarah ke domain situs ini.');
                    }
                },
            ];
        }

        $platform = is_string($request->input('platform')) ? $request->input('platform') : '';
        $allowedPlacements = array_keys(ShareLink::placementsForPlatform($platform));

        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'code' => [
                'nullable',
                'string',
                'max:64',
                'regex:/^[a-z0-9][a-z0-9_-]*$/',
                Rule::notIn(ShareLink::RESERVED_CODES),
                Rule::unique('share_links', 'code')->ignore($ignoreId),
            ],
            'target_type' => ['required', 'string', Rule::in(array_keys(ShareLink::TARGET_TYPES))],
            'target_id' => $targetIdRules,
            'target_url' => $targetUrlRules,
            'platform' => ['required', 'string', Rule::in(array_keys(ShareLink::PLATFORMS))],
            'placement' => ['required', 'string', Rule::in($allowedPlacements)],
            'promo_name' => ['nullable', 'string', 'max:100'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama link wajib diisi.',
            'code.regex' => 'Akhiran link hanya boleh berisi huruf kecil, angka, tanda hubung, atau garis bawah.',
            'code.unique' => 'Akhiran link sudah digunakan. Gunakan akhiran lain.',
            'code.not_in' => 'Akhiran link tidak boleh memakai nama yang dicadangkan sistem.',
            'target_id.required' => 'Pilih halaman tujuan terlebih dahulu.',
            'target_id.exists' => 'Produk atau artikel tujuan tidak ditemukan.',
            'target_url.required' => 'Link tujuan wajib diisi.',
            'placement.in' => 'Pilihan tempat dibagikan tidak sesuai dengan platform yang dipilih.',
        ]);
    }

    private function resolveUniqueCode(?string $inputCode, string $name, string $platform, ?int $ignoreId = null): string
    {
        $candidate = is_string($inputCode) ? strtolower(trim($inputCode)) : '';
        if ($candidate === '') {
            $base = Str::slug($platform.'-'.$name, '-');
            $candidate = mb_substr($base !== '' ? $base : $platform, 0, 48);
        }

        if (in_array($candidate, ShareLink::RESERVED_CODES, true)) {
            $candidate .= '-link';
        }

        $finalCode = $candidate;
        $counter = 2;
        while (
            ShareLink::query()
                ->whereRaw('LOWER(code) = ?', [$finalCode])
                ->when($ignoreId !== null, fn ($q) => $q->whereKeyNot($ignoreId))
                ->exists()
        ) {
            $suffix = '-'.$counter;
            $finalCode = mb_substr($candidate, 0, 64 - strlen($suffix)).$suffix;
            $counter++;
        }

        return $finalCode;
    }

    private function resolveTargetUrlToStore(string $targetType, ?int $targetId, string $customUrl): string
    {
        return match ($targetType) {
            'home' => '/',
            'products' => '/products',
            'bundle' => '/bundles',
            'product' => $targetId ? '/products/'.(Product::query()->whereKey($targetId)->value('slug') ?? '') : '/products',
            'article' => $targetId ? '/articles/'.(Article::query()->whereKey($targetId)->value('slug') ?? '') : '/articles',
            default => trim($customUrl) !== '' ? trim($customUrl) : '/',
        };
    }
}
