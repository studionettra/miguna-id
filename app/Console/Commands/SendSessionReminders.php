<?php

namespace App\Console\Commands;

use App\Models\OrderItem;
use App\Services\ServiceFulfillmentNotificationService;
use Illuminate\Console\Command;

class SendSessionReminders extends Command
{
    protected $signature = 'services:send-session-reminders';

    protected $description = 'Send H-1 (24h) and 1-hour reminders for scheduled assisted-deploy sessions.';

    public function handle(ServiceFulfillmentNotificationService $notificationService): int
    {
        $now = now()->utc();
        $sent24h = 0;
        $sent1h = 0;

        $items24h = OrderItem::query()
            ->with(['order.user', 'product', 'productVariation'])
            ->where('fulfillment_status', 'scheduled')
            ->whereNull('fulfillment_reminded_24h_at')
            ->whereBetween('fulfillment_scheduled_at', [$now->copy()->addHours(23), $now->copy()->addHours(25)])
            ->whereHas('order', fn ($query) => $query->where('status', 'paid'))
            ->get();

        foreach ($items24h as $item) {
            $result = $notificationService->notify($item, 'reminder_24h');
            if ($result['email_queued'] || $result['whatsapp_dispatched']) {
                $item->forceFill(['fulfillment_reminded_24h_at' => $now])->saveQuietly();
                $sent24h++;
            }
        }

        $items1h = OrderItem::query()
            ->with(['order.user', 'product', 'productVariation'])
            ->where('fulfillment_status', 'scheduled')
            ->whereNull('fulfillment_reminded_1h_at')
            ->whereBetween('fulfillment_scheduled_at', [$now->copy()->addMinutes(45), $now->copy()->addMinutes(75)])
            ->whereHas('order', fn ($query) => $query->where('status', 'paid'))
            ->get();

        foreach ($items1h as $item) {
            $result = $notificationService->notify($item, 'reminder_1h');
            if ($result['email_queued'] || $result['whatsapp_dispatched']) {
                $item->forceFill(['fulfillment_reminded_1h_at' => $now])->saveQuietly();
                $sent1h++;
            }
        }

        $this->info("Pengingat sesi dikirim: {$sent24h} (H-1), {$sent1h} (1 jam).");

        return self::SUCCESS;
    }
}
