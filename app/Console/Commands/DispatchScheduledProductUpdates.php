<?php

namespace App\Console\Commands;

use App\Jobs\SendProductUpdateNotification;
use App\Models\ProductUpdate;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class DispatchScheduledProductUpdates extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'updates:dispatch-scheduled
                            {--dry-run : Simulasikan tanpa menandai atau mengirim notifikasi}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Kirim notifikasi pembaruan produk terjadwal yang telah memasuki waktu rilis';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $dispatchedCount = 0;

        ProductUpdate::query()
            ->where('notify_users', true)
            ->where('is_notified', false)
            ->published()
            ->orderBy('id')
            ->chunkById(50, function ($updates) use ($dryRun, &$dispatchedCount): void {
                foreach ($updates as $update) {
                    if ($dryRun) {
                        $dispatchedCount++;
                        $this->line("[DRY RUN] Pembaruan #{$update->id} (Produk ID: {$update->product_id}, Versi: {$update->version}) akan dikirim.");

                        continue;
                    }

                    $shouldDispatch = DB::transaction(function () use ($update): bool {
                        $lockedUpdate = ProductUpdate::query()
                            ->whereKey($update->id)
                            ->lockForUpdate()
                            ->first();

                        if (
                            ! $lockedUpdate
                            || ! $lockedUpdate->notify_users
                            || $lockedUpdate->is_notified
                            || ! $lockedUpdate->published_at
                            || $lockedUpdate->published_at->isFuture()
                        ) {
                            return false;
                        }

                        $lockedUpdate->update(['is_notified' => true]);

                        return true;
                    });

                    if ($shouldDispatch) {
                        SendProductUpdateNotification::dispatch($update->fresh());
                        $dispatchedCount++;
                    }
                }
            });

        if (! $dryRun && $dispatchedCount > 0) {
            Log::info('updates:dispatch-scheduled executed', [
                'dispatched_count' => $dispatchedCount,
            ]);
        }

        $this->info("Selesai memproses pembaruan produk terjadwal (Dikirim: {$dispatchedCount}).");

        return self::SUCCESS;
    }
}
