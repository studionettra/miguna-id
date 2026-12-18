<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\DispatchMarketingCampaignJob;
use App\Models\Category;
use App\Models\MarketingCampaign;
use App\Models\Product;
use App\Services\AdminAuditService;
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

        return Inertia::render('Admin/Campaigns/Index', [
            'campaigns' => $campaigns,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Campaigns/Create', [
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'products' => Product::orderBy('title')->get(['id', 'title']),
        ]);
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

        $auditService->recordAudit(
            'campaign.send',
            $campaign,
            "Menjadwalkan broadcast campaign \"{$campaign->title}\" ke {$recipientsCount} penerima ({$campaign->channel})."
        );

        return redirect()->route('admin.campaigns.index')
            ->with('success', "Campaign berhasil dijadwalkan untuk {$recipientsCount} penerima.");
    }
}
