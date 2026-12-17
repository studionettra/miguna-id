<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\DokuService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ExpirePendingOrders extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'orders:expire-pending
                            {--minutes= : Override batas waktu kedaluwarsa dalam menit}
                            {--dry-run : Simulasikan tanpa mengubah data di database}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sinkronkan status DOKU dan kedaluwarsakan pesanan pending yang melewati batas waktu pembayaran';

    /**
     * Execute the console command.
     */
    public function handle(DokuService $dokuService): int
    {
        $minutesOption = $this->option('minutes');
        $cutoffMinutes = $minutesOption !== null
            ? max(1, (int) $minutesOption)
            : max(1, (int) config('services.doku.payment_due_date', 60)) + 5;

        $cutoff = now()->subMinutes($cutoffMinutes);
        $dryRun = (bool) $this->option('dry-run');

        $checkedCount = 0;
        $paidCount = 0;
        $expiredCount = 0;

        Order::query()
            ->where('status', 'pending')
            ->where('created_at', '<=', $cutoff)
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($dokuService, $dryRun, &$checkedCount, &$paidCount, &$expiredCount): void {
                foreach ($orders as $order) {
                    $checkedCount++;

                    if ($dryRun) {
                        $this->line("[DRY RUN] Order #{$order->order_number} (ID: {$order->id}) akan diproses.");

                        continue;
                    }

                    if ($order->external_id && $order->payment_method !== 'free') {
                        $dokuService->syncStatus($order);
                        $order->refresh();
                    }

                    if ($order->status === 'paid') {
                        $paidCount++;

                        continue;
                    }

                    if ($order->status === 'pending') {
                        $dokuService->markOrderAsExpired($order);
                        $order->refresh();
                    }

                    if (in_array($order->status, ['expired', 'failed'], true)) {
                        $expiredCount++;
                    }
                }
            });

        if (! $dryRun && $checkedCount > 0) {
            Log::info('orders:expire-pending executed', [
                'cutoff_minutes' => $cutoffMinutes,
                'checked' => $checkedCount,
                'marked_paid' => $paidCount,
                'marked_expired' => $expiredCount,
            ]);
        }

        $this->info("Selesai memeriksa {$checkedCount} pesanan pending (Lunas: {$paidCount}, Kedaluwarsa/Gagal: {$expiredCount}).");

        return self::SUCCESS;
    }
}
