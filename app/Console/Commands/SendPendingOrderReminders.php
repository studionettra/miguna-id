<?php

namespace App\Console\Commands;

use App\Mail\PaymentReminderMail;
use App\Models\Order;
use App\Services\WhatsAppService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendPendingOrderReminders extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'orders:send-payment-reminders
                            {--dry-run : Simulasikan tanpa mengirim pengingat atau mengubah database}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Kirim pengingat pembayaran otomatis untuk pesanan pending yang mendekati batas waktu';

    /**
     * Execute the console command.
     */
    public function handle(WhatsAppService $whatsAppService): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $dueMinutes = max(5, (int) config('services.doku.payment_due_date', 60));
        $remindBeforeMinutes = max(5, min($dueMinutes - 1, (int) config('services.doku.reminder_before_minutes', 15)));

        $remindCutoff = now()->subMinutes(max(1, $dueMinutes - $remindBeforeMinutes));
        $expiredCutoff = now()->subMinutes($dueMinutes);

        $sentCount = 0;

        Order::query()
            ->where('status', 'pending')
            ->whereNull('payment_reminder_sent_at')
            ->whereNotNull('payment_url')
            ->where('payment_method', '!=', 'free')
            ->where('created_at', '<=', $remindCutoff)
            ->where('created_at', '>', $expiredCutoff)
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($dryRun, $whatsAppService, &$sentCount): void {
                foreach ($orders as $order) {
                    if ($dryRun) {
                        $sentCount++;
                        $this->line("[DRY RUN] Pengingat pembayaran untuk pesanan #{$order->order_number} akan dikirim.");

                        continue;
                    }

                    $claimed = DB::transaction(function () use ($order): bool {
                        $locked = Order::query()
                            ->whereKey($order->id)
                            ->lockForUpdate()
                            ->first();

                        if (! $locked || $locked->status !== 'pending' || $locked->payment_reminder_sent_at !== null) {
                            return false;
                        }

                        $locked->update(['payment_reminder_sent_at' => now()]);

                        return true;
                    });

                    if (! $claimed) {
                        continue;
                    }

                    $order->loadMissing('user');
                    $recipientEmail = trim((string) ($order->customer_email ?: $order->user?->email));

                    if ($recipientEmail !== '' && filter_var($recipientEmail, FILTER_VALIDATE_EMAIL)) {
                        Mail::to($recipientEmail)->queue(new PaymentReminderMail($order));
                    }

                    if (! empty($order->customer_phone)) {
                        $whatsAppService->sendPaymentReminder($order);
                    }

                    $sentCount++;
                }
            });

        if (! $dryRun && $sentCount > 0) {
            Log::info('orders:send-payment-reminders executed', [
                'sent_count' => $sentCount,
            ]);
        }

        $this->info("Selesai mengirim pengingat pembayaran (Terkirim: {$sentCount}).");

        return self::SUCCESS;
    }
}
