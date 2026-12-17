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

Schedule::command('updates:dispatch-scheduled')
    ->everyTenMinutes()
    ->withoutOverlapping();

Schedule::command('queue:work', [
    '--stop-when-empty' => true,
    '--max-time' => 50,
    '--tries' => 3,
])
    ->everyMinute()
    ->withoutOverlapping(5);
