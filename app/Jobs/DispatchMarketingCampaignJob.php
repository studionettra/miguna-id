<?php

namespace App\Jobs;

use App\Mail\CampaignBroadcastMail;
use App\Models\MarketingCampaign;
use App\Models\User;
use App\Services\WhatsAppService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class DispatchMarketingCampaignJob implements ShouldQueue
{
    use Queueable;

    public function __construct(public int $campaignId) {}

    public function handle(WhatsAppService $whatsAppService): void
    {
        $campaign = MarketingCampaign::find($this->campaignId);
        if (! $campaign || $campaign->status === 'sent') {
            return;
        }

        $recipients = self::buildSegmentQuery($campaign->segment_type, $campaign->segment_target_id)
            ->get(['id', 'name', 'email', 'phone']);

        $sentCount = 0;

        foreach ($recipients as $user) {
            if (in_array($campaign->channel, ['email', 'both'], true) && filled($user->email)) {
                Mail::to($user->email)->queue(new CampaignBroadcastMail($campaign, $user));
            }

            if (in_array($campaign->channel, ['whatsapp', 'both'], true) && $whatsAppService->isEnabled() && filled($user->phone)) {
                $message = "*{$campaign->title}*\n\nHalo {$user->name},\n{$campaign->body}\n\n".route('products.index');
                $whatsAppService->sendMessage((string) $user->phone, $message);
            }

            $sentCount++;
        }

        $campaign->update([
            'recipients_count' => $recipients->count(),
            'sent_count' => $sentCount,
            'status' => 'sent',
            'sent_at' => now(),
        ]);
    }

    /**
     * @return Builder<User>
     */
    public static function buildSegmentQuery(string $segmentType, ?int $targetId = null): Builder
    {
        $query = User::query()->where('role', 'member');

        if ($segmentType === 'category_buyers' && $targetId) {
            $query->whereHas('orders', function ($oq) use ($targetId): void {
                $oq->where('status', 'paid')
                    ->whereHas('items.product', fn ($pq) => $pq->where('category_id', $targetId));
            });
        } elseif ($segmentType === 'product_buyers' && $targetId) {
            $query->whereHas('orders', function ($oq) use ($targetId): void {
                $oq->where('status', 'paid')
                    ->whereHas('items', fn ($iq) => $iq->where('product_id', $targetId));
            });
        } elseif ($segmentType === 'wishlist_product' && $targetId) {
            $query->whereHas('wishlists', fn ($wq) => $wq->where('product_id', $targetId));
        }

        return $query;
    }
}
