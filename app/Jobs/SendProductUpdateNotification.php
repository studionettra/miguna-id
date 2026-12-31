<?php

namespace App\Jobs;

use App\Mail\ProductUpdatedEmail;
use App\Models\Order;
use App\Models\ProductUpdate;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class SendProductUpdateNotification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public ProductUpdate $update
    ) {}

    public function handle(): void
    {
        if (! $this->update->product) {
            return;
        }

        $notifiedEmails = [];

        $variationId = $this->update->product_variation_id;

        // Kirim ke member yang memiliki hak akses aktif atas produk (dan varian jika dibatasi).
        User::whereHas('entitlements', function ($query) use ($variationId): void {
            $query->where('product_id', $this->update->product_id)
                ->whereNull('revoked_at');

            if ($variationId !== null) {
                $query->where('product_variation_id', $variationId);
            }
        })->chunkById(100, function ($users) use (&$notifiedEmails): void {
            foreach ($users as $user) {
                $normalizedEmail = mb_strtolower(trim((string) $user->email));
                if ($normalizedEmail === '' || isset($notifiedEmails[$normalizedEmail])) {
                    continue;
                }

                $notifiedEmails[$normalizedEmail] = true;
                Mail::to($user->email)->queue(new ProductUpdatedEmail($this->update, $user));
            }
        });

        // Kirim ke pembeli tamu berstatus lunas yang belum tercakup sebagai member.
        Order::query()
            ->whereNull('user_id')
            ->where('status', 'paid')
            ->whereNotNull('customer_email')
            ->whereHas('items', function ($query) use ($variationId): void {
                $query->where('product_id', $this->update->product_id);

                if ($variationId !== null) {
                    $query->where('product_variation_id', $variationId);
                }
            })
            ->chunkByIdDesc(100, function ($orders) use (&$notifiedEmails): void {
                foreach ($orders as $order) {
                    $normalizedEmail = mb_strtolower(trim((string) $order->customer_email));
                    if ($normalizedEmail === '' || isset($notifiedEmails[$normalizedEmail])) {
                        continue;
                    }

                    $notifiedEmails[$normalizedEmail] = true;
                    Mail::to($order->customer_email)->queue(
                        new ProductUpdatedEmail(
                            update: $this->update,
                            user: null,
                            guestRecipient: [
                                'name' => $order->customer_name ?: 'Pelanggan',
                                'email' => $order->customer_email,
                                'order_id' => $order->id,
                            ],
                        )
                    );
                }
            });
    }
}
