<?php

namespace App\Console\Commands;

use App\Mail\ReviewReminderMail;
use App\Models\Order;
use App\Models\SiteSetting;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendReviewReminders extends Command
{
    protected $signature = 'orders:send-review-reminders';

    protected $description = 'Kirim pengingat ulasan otomatis kepada pembeli pesanan lunas yang belum mengulas produk.';

    public function handle(): int
    {
        $days = max(1, (int) SiteSetting::get('review_reminder_days', '3'));
        $cutoff = now()->subDays($days);

        $orderIds = Order::query()
            ->where('status', 'paid')
            ->whereNull('review_reminder_sent_at')
            ->whereNotNull('paid_at')
            ->where('paid_at', '<=', $cutoff)
            ->whereHas('items', function ($q): void {
                $q->whereDoesntHave('review');
            })
            ->limit(100)
            ->pluck('id');

        $sentCount = 0;

        foreach ($orderIds as $orderId) {
            $order = DB::transaction(function () use ($orderId): ?Order {
                $locked = Order::query()
                    ->with(['items.product', 'user'])
                    ->whereKey($orderId)
                    ->where('status', 'paid')
                    ->whereNull('review_reminder_sent_at')
                    ->lockForUpdate()
                    ->first();

                if (! $locked) {
                    return null;
                }

                $recipientEmail = $locked->customer_email ?: $locked->user?->email;
                if (! is_string($recipientEmail) || trim($recipientEmail) === '') {
                    $locked->update(['review_reminder_sent_at' => now()]);

                    return null;
                }

                $locked->update(['review_reminder_sent_at' => now()]);

                return $locked;
            });

            if (! $order) {
                continue;
            }

            $recipientEmail = (string) ($order->customer_email ?: $order->user?->email);

            try {
                Mail::to($recipientEmail)->queue(new ReviewReminderMail($order));
                $sentCount++;
            } catch (\Throwable $e) {
                Log::error('Gagal mengirim email pengingat ulasan.', [
                    'order_id' => $order->id,
                    'email' => $recipientEmail,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $this->info("Berhasil menjadwalkan {$sentCount} email pengingat ulasan.");

        return self::SUCCESS;
    }
}
