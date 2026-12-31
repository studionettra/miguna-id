<?php

namespace App\Console\Commands;

use App\Services\GoogleInsightsService;
use Illuminate\Console\Command;

class SyncGoogleInsightsCommand extends Command
{
    protected $signature = 'analytics:sync-google';

    protected $description = 'Sinkronkan ringkasan Pencarian Google dan Profil Pengunjung Google Analytics ke database.';

    public function handle(GoogleInsightsService $insightsService): int
    {
        if (! $insightsService->isConnected()) {
            $this->info('Koneksi laporan Google belum aktif, sinkronisasi dilewati.');

            return self::SUCCESS;
        }

        $result = $insightsService->syncAllRanges();

        $this->info("Sinkronisasi selesai: GSC {$result['gsc_synced']} rentang, GA4 {$result['ga4_synced']} rentang.");
        foreach ($result['errors'] as $error) {
            $this->warn($error);
        }

        return self::SUCCESS;
    }
}
