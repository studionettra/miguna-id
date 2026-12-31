<?php

namespace App\Console\Commands;

use App\Models\OrderItem;
use App\Models\SiteSetting;
use App\Services\ServiceFulfillmentNotificationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class SendUnscheduledReminders extends Command
{
    protected $signature = 'services:send-unscheduled-reminders';

    protected $description = 'Remind paid service-order buyers who have not chosen a session schedule after 48 hours.';

    public function handle(ServiceFulfillmentNotificationService $notificationService): int
    {
        $hours = max(1, (int) SiteSetting::get('booking_unscheduled_reminder_hours', 48));
        $cutoff = now()->utc()->subHours($hours);

        $itemIds = OrderItem::query()
            ->where('fulfillment_status', 'awaiting_schedule')
            ->whereNull('fulfillment_unscheduled_reminded_at')
            ->whereHas('order', function ($query) use ($cutoff): void {
                $query->where('status', 'paid')
                    ->whereNotNull('paid_at')
                    ->where('paid_at', '<=', $cutoff);
            })
            ->limit(50)
            ->pluck('id');

        $sentCount = 0;

        foreach ($itemIds as $itemId) {
            $item = DB::transaction(function () use ($itemId): ?OrderItem {
                $locked = OrderItem::query()
                    ->with(['order.user', 'product', 'productVariation'])
                    ->whereKey($itemId)
                    ->where('fulfillment_status', 'awaiting_schedule')
                    ->whereNull('fulfillment_unscheduled_reminded_at')
                    ->lockForUpdate()
                    ->first();

                if (! $locked) {
                    return null;
                }

                $locked->forceFill(['fulfillment_unscheduled_reminded_at' => now()])->saveQuietly();

                return $locked;
            });

            if (! $item) {
                continue;
            }

            $result = $notificationService->notify($item, 'reminder_unscheduled');
            if ($result['email_queued'] || $result['whatsapp_dispatched']) {
                $sentCount++;
            }
        }

        $this->info("Pengingat belum pilih jadwal dikirim: {$sentCount} item.");

        return self::SUCCESS;
    }
}
