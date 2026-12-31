<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('orders:expire-pending')
    ->everyTenMinutes()
    ->withoutOverlapping();

Schedule::command('orders:send-payment-reminders')
    ->everyFiveMinutes()
    ->withoutOverlapping();

Schedule::command('orders:send-review-reminders')
    ->dailyAt('09:00')
    ->timezone('Asia/Jakarta')
    ->withoutOverlapping();

Schedule::command('carts:send-abandoned-reminders')
    ->hourly()
    ->withoutOverlapping();

Schedule::command('updates:dispatch-scheduled')
    ->everyTenMinutes()
    ->withoutOverlapping();

Schedule::command('services:send-session-reminders')
    ->everyFifteenMinutes()
    ->withoutOverlapping();

Schedule::command('services:send-unscheduled-reminders')
    ->hourly()
    ->withoutOverlapping();

Schedule::command('miguna:backup-db')
    ->dailyAt('02:30')
    ->timezone('Asia/Jakarta')
    ->withoutOverlapping();

Schedule::command('bookings:sync-google-calendar')
    ->everyTenMinutes()
    ->withoutOverlapping();

Schedule::command('analytics:sync-google')
    ->everySixHours()
    ->withoutOverlapping();

Schedule::command('share-links:prune-clicks')
    ->dailyAt('03:15')
    ->timezone('Asia/Jakarta')
    ->withoutOverlapping();

Schedule::command('queue:work', [
    '--stop-when-empty' => true,
    '--max-time' => 50,
    '--tries' => 3,
])
    ->everyMinute()
    ->withoutOverlapping(5);
