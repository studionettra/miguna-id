<?php

namespace App\Console\Commands;

use App\Models\ShareLinkClick;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Schema;

class PruneShareLinkClicksCommand extends Command
{
    protected $signature = 'share-links:prune-clicks {--days=180}';

    protected $description = 'Hapus catatan klik Link Promosi lama sambil mempertahankan angka total pada setiap link.';

    public function handle(): int
    {
        if (! Schema::hasTable('share_link_clicks')) {
            return self::SUCCESS;
        }

        $days = max(30, (int) $this->option('days'));
        $deleted = ShareLinkClick::query()
            ->where('created_at', '<', now()->subDays($days))
            ->delete();

        $this->info("Menghapus {$deleted} catatan klik Link Promosi yang lebih lama dari {$days} hari.");

        return self::SUCCESS;
    }
}
