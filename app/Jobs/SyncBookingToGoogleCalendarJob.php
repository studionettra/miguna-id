<?php

namespace App\Jobs;

use App\Models\ServiceBooking;
use App\Services\GoogleCalendarService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SyncBookingToGoogleCalendarJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 60;

    public function __construct(
        public int $bookingId,
        public string $action = 'upsert',
    ) {}

    public function handle(GoogleCalendarService $calendarService): void
    {
        if (! $calendarService->isActive()) {
            return;
        }

        $booking = ServiceBooking::query()->find($this->bookingId);
        if (! $booking) {
            return;
        }

        try {
            if ($this->action === 'delete') {
                $calendarService->deleteBookingEvent($booking);

                return;
            }

            $calendarService->pushBooking($booking);
        } catch (\Throwable $e) {
            Log::warning('SyncBookingToGoogleCalendarJob failed', [
                'booking_id' => $this->bookingId,
                'action' => $this->action,
                'error' => $e->getMessage(),
            ]);

            if ($this->job !== null && $this->attempts() < $this->tries) {
                $this->release($this->backoff);
            }
        }
    }
}
