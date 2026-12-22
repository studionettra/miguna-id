<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\DispatchMarketingCampaignJob;
use App\Models\Category;
use App\Models\MarketingCampaign;
use App\Models\Product;
use App\Services\AdminAnalyticsService;
use App\Services\AdminAuditService;
use App\Support\AdminOperationsPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CampaignController extends Controller
{
    public function index(): Response
    {
        $campaigns = MarketingCampaign::with('creator:id,name')
            ->latest()
            ->paginate(15);

        $categoryIds = $campaigns->getCollection()
            ->where('segment_type', 'category_buyers')
            ->pluck('segment_target_id')
            ->filter()
            ->unique()
            ->values();

        $productIds = $campaigns->getCollection()
            ->whereIn('segment_type', ['product_buyers', 'wishlist_product'])
            ->pluck('segment_target_id')
            ->filter()
            ->unique()
            ->values();

        $categoryNames = $categoryIds->isNotEmpty()
            ? Category::whereIn('id', $categoryIds)->pluck('name', 'id')
            : collect();

        $productTitles = $productIds->isNotEmpty()
            ? Product::whereIn('id', $productIds)->pluck('title', 'id')
            : collect();

        $campaigns->through(function (MarketingCampaign $campaign) use ($categoryNames, $productTitles): MarketingCampaign {
            $label = null;
            if ($campaign->segment_type === 'category_buyers' && $campaign->segment_target_id) {
                $label = $categoryNames->get($campaign->segment_target_id);
            } elseif (in_array($campaign->segment_type, ['product_buyers', 'wishlist_product'], true) && $campaign->segment_target_id) {
                $label = $productTitles->get($campaign->segment_target_id);
            }

            $campaign->setAttribute('segment_target_label', $label);

            return $campaign;
        });

        return Inertia::render('Admin/Campaigns/Index', [
            'campaigns' => $campaigns,
            'campaignStats' => app(AdminAnalyticsService::class)->campaignModuleStats(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Campaigns/Create', [
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'products' => Product::orderBy('title')->get(['id', 'title']),
        ]);
    }

    public function previewCount(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'segment_type' => ['required', 'in:all_members,category_buyers,product_buyers,wishlist_product'],
            'segment_target_id' => ['nullable', 'integer'],
        ]);

        $segmentType = (string) $validated['segment_type'];
        $targetId = isset($validated['segment_target_id']) ? (int) $validated['segment_target_id'] : null;

        if ($segmentType !== 'all_members' && ! $targetId) {
            return response()->json(['count' => 0]);
        }

        $count = DispatchMarketingCampaignJob::buildSegmentQuery($segmentType, $targetId)->count();

        return response()->json(['count' => $count]);
    }

    public function store(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
            'channel' => ['required', 'in:email,whatsapp,both'],
            'segment_type' => ['required', 'in:all_members,category_buyers,product_buyers,wishlist_product'],
            'segment_target_id' => ['nullable', 'integer'],
        ]);

        $segmentType = (string) $validated['segment_type'];
        $targetId = isset($validated['segment_target_id']) ? (int) $validated['segment_target_id'] : null;

        if ($segmentType !== 'all_members' && ! $targetId) {
            return back()->withErrors(['segment_target_id' => 'Pilih target kategori atau produk untuk segmen ini.']);
        }

        if ($segmentType === 'category_buyers' && ! Category::whereKey($targetId)->exists()) {
            return back()->withErrors(['segment_target_id' => 'Kategori target tidak ditemukan.']);
        }

        if (in_array($segmentType, ['product_buyers', 'wishlist_product'], true) && ! Product::whereKey($targetId)->exists()) {
            return back()->withErrors(['segment_target_id' => 'Produk target tidak ditemukan.']);
        }

        $recipientsCount = DispatchMarketingCampaignJob::buildSegmentQuery($segmentType, $targetId)->count();

        $campaign = MarketingCampaign::create([
            'title' => trim($validated['title']),
            'subject' => trim($validated['subject']),
            'body' => trim($validated['body']),
            'channel' => $validated['channel'],
            'segment_type' => $segmentType,
            'segment_target_id' => $segmentType === 'all_members' ? null : $targetId,
            'recipients_count' => $recipientsCount,
            'sent_count' => 0,
            'status' => 'queued',
            'created_by' => auth()->id(),
        ]);

        DispatchMarketingCampaignJob::dispatch($campaign->id);

        $channelLabel = AdminOperationsPresenter::campaignChannelLabel($campaign->channel);

        $auditService->recordAudit(
            'campaign.send',
            $campaign,
            "Menjadwalkan broadcast promo \"{$campaign->title}\" ke {$recipientsCount} penerima ({$channelLabel})."
        );

        return redirect()->route('admin.campaigns.index')
            ->with('success', "Campaign berhasil dijadwalkan untuk {$recipientsCount} penerima.");
    }
}
