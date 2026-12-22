<?php

namespace App\Console\Commands;

use App\Support\MaintenanceMode;
use Illuminate\Console\Command;

class ManageMaintenanceMode extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'miguna:maintenance
        {action : Aksi yang dijalankan (on, off, status, rotate-token)}
        {--title= : Judul halaman maintenance/coming soon}
        {--message= : Pesan halaman maintenance/coming soon}
        {--eta= : Target waktu peluncuran/selesai dalam WIB (contoh: "2026-12-27 00:00")}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Kelola Mode Maintenance / Coming Soon aplikasi Miguna dari CLI';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $action = strtolower(trim((string) $this->argument('action')));

        return match ($action) {
            'on' => $this->enableMaintenance(),
            'off' => $this->disableMaintenance(),
            'status' => $this->showStatus(),
            'rotate-token' => $this->rotateToken(),
            default => $this->handleInvalidAction($action),
        };
    }

    private function enableMaintenance(): int
    {
        $rawTitle = $this->option('title');
        $rawMessage = $this->option('message');
        $rawEta = $this->option('eta');

        if (is_string($rawEta) && trim($rawEta) !== '' && MaintenanceMode::parseEta($rawEta) === null) {
            $this->error('Format --eta tidak valid. Gunakan format seperti "2026-12-27 00:00".');

            return self::FAILURE;
        }

        MaintenanceMode::enable(
            title: is_string($rawTitle) ? $rawTitle : null,
            message: is_string($rawMessage) ? $rawMessage : null,
            eta: is_string($rawEta) ? $rawEta : null,
        );

        $state = MaintenanceMode::resolve();
        $previewUrl = MaintenanceMode::buildPreviewUrl();

        $this->info('Mode Maintenance Miguna berhasil DIAKTIFKAN.');
        $this->line('Judul         : '.$state['title']);
        if ($state['eta_formatted'] !== null) {
            $this->line('Target Selesai: '.$state['eta_formatted']);
        }
        if ($previewUrl !== null) {
            $this->line('Tautan Preview: '.$previewUrl);
        }

        return self::SUCCESS;
    }

    private function disableMaintenance(): int
    {
        MaintenanceMode::disable();

        $this->info('Mode Maintenance Miguna berhasil DINONAKTIFKAN. Storefront kini terbuka untuk publik.');
        $this->warn('Catatan: Jika Hostinger CDN aktif, jalankan Purge All Cache di hPanel agar halaman live segera tampil.');

        return self::SUCCESS;
    }

    private function showStatus(): int
    {
        $state = MaintenanceMode::resolve();
        $forceOff = (bool) config('app.maintenance.force_off', false);
        $previewUrl = MaintenanceMode::buildPreviewUrl();

        $this->line('Status        : '.($state['enabled'] ? 'AKTIF (Tertutup untuk Publik)' : 'NONAKTIF (Publik)'));
        if ($forceOff) {
            $this->warn('Override      : MAINTENANCE_FORCE_OFF=true sedang memaksa mode maintenance nonaktif.');
        }
        $this->line('Judul         : '.$state['title']);
        $this->line('Pesan         : '.$state['message']);
        $this->line('Target Selesai: '.($state['eta_formatted'] ?? '-'));
        $this->line('Tautan Preview: '.($previewUrl ?? '(belum dibuat)'));

        return self::SUCCESS;
    }

    private function rotateToken(): int
    {
        $newToken = MaintenanceMode::rotatePreviewToken();
        $previewUrl = MaintenanceMode::buildPreviewUrl($newToken);

        $this->info('Token pratinjau maintenance berhasil diperbarui. Seluruh tautan pratinjau lama tidak lagi berlaku.');
        if ($previewUrl !== null) {
            $this->line('Tautan Preview Baru: '.$previewUrl);
        }

        return self::SUCCESS;
    }

    private function handleInvalidAction(string $action): int
    {
        $this->error("Aksi \"{$action}\" tidak dikenali. Gunakan salah satu: on, off, status, rotate-token.");

        return self::FAILURE;
    }
}
