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
use Throwable;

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

        $campaign->update(['status' => 'sending']);

        $totalRecipients = 0;
        $sentCount = 0;
        $waEnabled = $whatsAppService->isEnabled();

        self::buildSegmentQuery($campaign->segment_type, $campaign->segment_target_id)
            ->select(['id', 'name', 'email', 'phone'])
            ->chunkById(100, function ($recipients) use ($campaign, $whatsAppService, $waEnabled, &$totalRecipients, &$sentCount): void {
                foreach ($recipients as $user) {
                    $totalRecipients++;
                    $delivered = false;

                    if (in_array($campaign->channel, ['email', 'both'], true) && filled($user->email)) {
                        Mail::to($user->email)->queue(new CampaignBroadcastMail($campaign, $user));
                        $delivered = true;
                    }

                    if (in_array($campaign->channel, ['whatsapp', 'both'], true) && $waEnabled && filled($user->phone)) {
                        $message = "*{$campaign->title}*\n\nHalo {$user->name},\n{$campaign->body}\n\n".route('products.index');
                        $result = $whatsAppService->sendMessage((string) $user->phone, $message);
                        if ((bool) ($result['success'] ?? false)) {
                            $delivered = true;
                        }
                    }

                    if ($delivered) {
                        $sentCount++;
                    }
                }
            });

        $campaign->update([
            'recipients_count' => $totalRecipients,
            'sent_count' => $sentCount,
            'status' => 'sent',
            'sent_at' => now(),
        ]);
    }

    public function failed(?Throwable $exception): void
    {
        MarketingCampaign::query()
            ->whereKey($this->campaignId)
            ->where('status', '!=', 'sent')
            ->update(['status' => 'failed']);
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
