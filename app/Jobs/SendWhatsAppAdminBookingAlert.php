<?php

namespace App\Jobs;

use App\Models\OrderItem;
use App\Models\ServiceBooking;
use App\Models\SiteSetting;
use App\Services\WhatsAppService;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendWhatsAppAdminBookingAlert implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 60;

    public function __construct(
        public int $orderItemId,
        public int $bookingId,
        public bool $isReschedule = false,
        public ?string $previousStartsAtIso = null,
    ) {}

    public function handle(WhatsAppService $whatsAppService): void
    {
        if (! $whatsAppService->isEnabled()) {
            return;
        }

        $adminPhone = trim((string) (SiteSetting::get('contact_phone', '') ?: ''));
        if ($adminPhone === '') {
            return;
        }

        $item = OrderItem::query()
            ->with(['order', 'product', 'productVariation'])
            ->find($this->orderItemId);
        $booking = ServiceBooking::query()->find($this->bookingId);

        if (! $item || ! $item->order || ! $booking) {
            return;
        }

        $siteName = (string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna');
        $orderNumber = $item->order->order_number;
        $productTitle = $item->product->title ?? 'Produk Digital';
        $variationName = $item->productVariation->name ?? 'Layanan Pendampingan';
        $customerName = $item->order->customer_name ?: 'Pelanggan';
        $header = $this->isReschedule
            ? "🔄 *[Admin {$siteName}] Ubah Jadwal Sesi*"
            : "📅 *[Admin {$siteName}] Jadwal Sesi Baru*";

        $newSchedule = $booking->starts_at
            ->copy()
            ->setTimezone('Asia/Jakarta')
            ->translatedFormat('d M Y, H:i').' WIB';

        $lines = [
            $header,
            '',
            "*Pesanan:* #{$orderNumber}",
            "*Pembeli:* {$customerName}",
            "*Produk:* {$productTitle} ({$variationName})",
        ];

        if ($this->previousStartsAtIso) {
            $oldSchedule = CarbonImmutable::parse($this->previousStartsAtIso)
                ->setTimezone('Asia/Jakarta')
                ->translatedFormat('d M Y, H:i').' WIB';
            $lines[] = "*Jadwal Lama:* {$oldSchedule}";
        }

        $lines[] = ($this->isReschedule ? '*Jadwal Baru:* ' : '*Jadwal Sesi:* ').$newSchedule;

        if (! empty($booking->customer_note)) {
            $lines[] = "*Catatan:* {$booking->customer_note}";
        }

        $lines[] = '';
        $lines[] = route('admin.orders.show', $item->order_id);

        $result = $whatsAppService->sendMessage($adminPhone, implode("\n", $lines));

        if (! $result['success'] && empty($result['skipped'])) {
            Log::warning("SendWhatsAppAdminBookingAlert gagal untuk booking #{$booking->id}: {$result['message']}");

            if ($this->job !== null && $this->attempts() < $this->tries) {
                $this->release($this->backoff);
            }
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('SendWhatsAppAdminBookingAlert job failed', [
            'booking_id' => $this->bookingId,
            'error' => $exception?->getMessage(),
        ]);
    }
}
