<?php

namespace App\Console\Commands;

use App\Models\Article;
use App\Models\Product;
use App\Services\OpenGraphImageService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class GenerateOpenGraphImagesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'og:generate {--force : Buat ulang gambar Open Graph meskipun sudah ada}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Buat versi gambar Open Graph 1200x630 JPEG terkompresi untuk semua sampul produk dan artikel';

    /**
     * Execute the console command.
     */
    public function handle(OpenGraphImageService $openGraphImageService): int
    {
        if (! extension_loaded('gd')) {
            $this->error('Ekstensi PHP GD tidak aktif.');

            return self::FAILURE;
        }

        $force = (bool) $this->option('force');
        $disk = Storage::disk('public');

        $paths = collect()
            ->merge(Product::query()->whereNotNull('cover_image')->where('cover_image', '!=', '')->pluck('cover_image'))
            ->merge(Article::query()->whereNotNull('cover_image')->where('cover_image', '!=', '')->pluck('cover_image'))
            ->map(static fn (mixed $path): string => trim((string) $path))
            ->filter()
            ->unique()
            ->values();

        if ($paths->isEmpty()) {
            $this->info('Tidak ada sampul produk atau artikel yang perlu diproses.');

            return self::SUCCESS;
        }

        $generated = 0;
        $skipped = 0;
        $missing = 0;

        foreach ($paths as $sourcePath) {
            if (! $disk->exists($sourcePath)) {
                $missing++;
                $this->warn("File sumber tidak ditemukan: {$sourcePath}");

                continue;
            }

            $ogPath = $openGraphImageService->ogPathFor($sourcePath);
            if (! $force && $disk->exists($ogPath)) {
                $skipped++;

                continue;
            }

            $result = $openGraphImageService->generateFromPublicDisk($sourcePath, $force);
            if ($result !== null) {
                $generated++;
            } else {
                $missing++;
                $this->warn("Gagal membuat gambar OG untuk: {$sourcePath}");
            }
        }

        $this->info("Selesai. Dibuat: {$generated}, Dilewati: {$skipped}, Gagal/Hilang: {$missing}.");

        return self::SUCCESS;
    }
}
