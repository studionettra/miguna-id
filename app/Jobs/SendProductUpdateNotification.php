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

        // Kirim ke seluruh member yang memiliki hak akses aktif atas produk ini.
        User::whereHas('entitlements', function ($query): void {
            $query->where('product_id', $this->update->product_id)
                ->whereNull('revoked_at');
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
            ->whereHas('items', function ($query): void {
                $query->where('product_id', $this->update->product_id);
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
                                'access_token' => $order->access_token,
                            ],
                        )
                    );
                }
            });
    }
}
