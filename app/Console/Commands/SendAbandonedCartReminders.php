<?php

namespace App\Console\Commands;

use App\Mail\AbandonedCartReminderMail;
use App\Models\AbandonedCartReminder;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\WhatsAppService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;

class SendAbandonedCartReminders extends Command
{
    protected $signature = 'carts:send-abandoned-reminders';

    protected $description = 'Kirim pengingat email (dan WhatsApp jika aktif) kepada member dengan keranjang belanja terbengkalai.';

    public function handle(WhatsAppService $whatsAppService): int
    {
        $enabled = filter_var(SiteSetting::get('abandoned_cart_reminder_enabled', '1'), FILTER_VALIDATE_BOOLEAN);
        if (! $enabled) {
            $this->info('Pengingat keranjang terbengkalai sedang dinonaktifkan.');

            return self::SUCCESS;
        }

        $delayHours = max(1, min(72, (int) SiteSetting::get('abandoned_cart_delay_hours', '2')));
        $cutoff = now()->subHours($delayHours);

        $userIds = CartItem::query()
            ->whereNotNull('user_id')
            ->whereNull('abandoned_reminder_sent_at')
            ->where('updated_at', '<=', $cutoff)
            ->distinct()
            ->limit(100)
            ->pluck('user_id');

        $sentCount = 0;

        foreach ($userIds as $userId) {
            $payload = DB::transaction(function () use ($userId, $cutoff): ?array {
                $user = User::query()->whereKey((int) $userId)->first();
                if (! $user) {
                    return null;
                }

                $items = CartItem::query()
                    ->with(['product:id,title,is_active', 'productVariation:id,name,price,is_active'])
                    ->where('user_id', $user->id)
                    ->whereNull('abandoned_reminder_sent_at')
                    ->where('updated_at', '<=', $cutoff)
                    ->lockForUpdate()
                    ->get();

                if ($items->isEmpty()) {
                    return null;
                }

                $latestItemTime = $items->max('updated_at');
                $hasRecentPaidOrder = Order::query()
                    ->where('user_id', $user->id)
                    ->where('status', 'paid')
                    ->where('paid_at', '>=', $latestItemTime)
                    ->exists();

                CartItem::whereIn('id', $items->pluck('id'))->update([
                    'abandoned_reminder_sent_at' => now(),
                ]);

                if ($hasRecentPaidOrder) {
                    return null;
                }

                $formattedItems = $items
                    ->filter(fn (CartItem $item): bool => $item->product !== null && $item->product->is_active && $item->productVariation !== null)
                    ->map(fn (CartItem $item): array => [
                        'title' => (string) $item->product->title,
                        'variation' => (string) $item->productVariation->name,
                        'price' => (float) ($item->is_order_bump && $item->bump_price !== null ? $item->bump_price : $item->productVariation->price),
                    ])
                    ->values()
                    ->all();

                if ($formattedItems === []) {
                    return null;
                }

                return [
                    'user' => $user,
                    'items' => $formattedItems,
                ];
            });

            if (! $payload) {
                continue;
            }

            /** @var User $user */
            $user = $payload['user'];
            /** @var array<int, array{title: string, variation: string, price: float}> $items */
            $items = $payload['items'];

            try {
                Mail::to($user->email)->queue(new AbandonedCartReminderMail($user, $items));
                $sentCount++;

                if (Schema::hasTable('abandoned_cart_reminders')) {
                    AbandonedCartReminder::create([
                        'user_id' => $user->id,
                        'items_count' => count($items),
                        'cart_value' => (float) collect($items)->sum('price'),
                        'sent_at' => now(),
                    ]);
                }
            } catch (\Throwable $e) {
                Log::error('Gagal mengirim email pengingat keranjang terbengkalai.', [
                    'user_id' => $user->id,
                    'error' => $e->getMessage(),
                ]);
            }

            if ($whatsAppService->isEnabled() && filled($user->phone)) {
                $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';
                $productList = collect($items)->pluck('title')->implode(', ');
                $message = "Halo {$user->name}, produk pilihan Anda ({$productList}) masih tersimpan di keranjang {$siteName}. Lanjutkan pesanan Anda di: ".route('cart.index');
                $whatsAppService->sendMessage((string) $user->phone, $message);
            }
        }

        $this->info("Berhasil mengirim {$sentCount} pengingat keranjang terbengkalai.");

        return self::SUCCESS;
    }
}
