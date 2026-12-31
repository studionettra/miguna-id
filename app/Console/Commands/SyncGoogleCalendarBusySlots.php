<?php

namespace App\Console\Commands;

use App\Services\GoogleCalendarService;
use Illuminate\Console\Command;

class SyncGoogleCalendarBusySlots extends Command
{
    protected $signature = 'bookings:sync-google-calendar';

    protected $description = 'Pull busy slots from Google Calendar into booking_blackouts without storing private event titles.';

    public function handle(GoogleCalendarService $calendarService): int
    {
        if (! $calendarService->isActive()) {
            $this->info('Sinkronisasi Google Calendar sedang nonaktif.');

            return self::SUCCESS;
        }

        $result = $calendarService->pullBusySlots();
        $this->info("Sinkronisasi Google Calendar selesai: {$result['synced']} blokir disinkronkan, {$result['deleted']} dihapus.");

        return self::SUCCESS;
    }
}
