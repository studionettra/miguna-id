<?php

namespace App\Services;

use App\Models\OrderItem;
use App\Models\SiteSetting;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

class CalendarInviteService
{
    /**
     * Build a standards-compliant RFC 5545 iCalendar (.ics) payload for a service session.
     */
    public function generateForOrderItem(
        OrderItem $item,
        CarbonInterface $startsAt,
        int $durationMinutes = 45,
        int $sequence = 0,
        string $method = 'REQUEST',
    ): string {
        $item->loadMissing(['order', 'product', 'productVariation']);

        $siteName = (string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna');
        $productTitle = $item->product->title ?? 'Produk Digital';
        $variationName = $item->productVariation->name ?? 'Layanan Pendampingan';
        $orderNumber = $item->order->order_number ?? (string) $item->order_id;

        $startUtc = CarbonImmutable::instance($startsAt)->utc();
        $endUtc = $startUtc->addMinutes(max(15, $durationMinutes));
        $nowUtc = CarbonImmutable::now('UTC');

        $normalizedMethod = strtoupper($method) === 'CANCEL' ? 'CANCEL' : 'REQUEST';
        $status = $normalizedMethod === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED';

        $summary = "Sesi {$variationName} - {$productTitle} (#{$orderNumber})";

        $descriptionLines = [
            "Sesi pendampingan layanan {$siteName} untuk pesanan #{$orderNumber}.",
            "Produk: {$productTitle} ({$variationName})",
        ];

        if (! empty($item->fulfillment_meeting_url)) {
            $descriptionLines[] = "Ruang Meeting: {$item->fulfillment_meeting_url}";
        }

        if (! empty($item->fulfillment_notes)) {
            $descriptionLines[] = "Catatan: {$item->fulfillment_notes}";
        }

        $descriptionLines[] = 'Penting: Jangan pernah membagikan kata sandi akun Google Anda.';

        $location = ! empty($item->fulfillment_meeting_url)
            ? (string) $item->fulfillment_meeting_url
            : 'Online (Google Meet / dikonfirmasi admin)';

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Miguna//Service Booking//ID',
            'CALSCALE:GREGORIAN',
            'METHOD:'.$normalizedMethod,
            'BEGIN:VEVENT',
            'UID:'.$this->uid($item),
            'SEQUENCE:'.max(0, $sequence),
            'DTSTAMP:'.$nowUtc->format('Ymd\THis\Z'),
            'DTSTART:'.$startUtc->format('Ymd\THis\Z'),
            'DTEND:'.$endUtc->format('Ymd\THis\Z'),
            'SUMMARY:'.$this->escapeText($summary),
            'DESCRIPTION:'.$this->escapeText(implode("\n", $descriptionLines)),
            'LOCATION:'.$this->escapeText($location),
            'STATUS:'.$status,
        ];

        if (! empty($item->fulfillment_meeting_url)) {
            $lines[] = 'URL:'.$this->escapeText((string) $item->fulfillment_meeting_url);
        }

        $lines[] = 'END:VEVENT';
        $lines[] = 'END:VCALENDAR';

        return implode("\r\n", $lines)."\r\n";
    }

    public function uid(OrderItem $item): string
    {
        return "miguna-session-{$item->id}@miguna.id";
    }

    public function filename(OrderItem $item): string
    {
        $orderNumber = preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($item->order->order_number ?? $item->order_id));

        return "jadwal-sesi-{$orderNumber}-{$item->id}.ics";
    }

    private function escapeText(string $value): string
    {
        $normalized = str_replace(["\r\n", "\r"], "\n", $value);

        return str_replace(
            ['\\', ';', ',', "\n"],
            ['\\\\', '\\;', '\\,', '\\n'],
            $normalized
        );
    }
}
