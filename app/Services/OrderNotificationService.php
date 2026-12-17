<?php

namespace App\Services;

use App\Jobs\SendWhatsAppOrderNotification;
use App\Mail\PaymentSuccessMail;
use App\Models\Order;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderNotificationService
{
    /**
     * Send confirmation email with PDF invoice and dispatch WhatsApp notification for a paid order.
     */
    public function sendPaidNotifications(Order $order): void
    {
        $this->sendPaidEmail($order);

        if (! empty($order->customer_phone)) {
            try {
                SendWhatsAppOrderNotification::dispatch($order->id);
            } catch (\Throwable $e) {
                Log::error('Failed to dispatch WhatsApp notification: '.$e->getMessage());
            }
        }
    }

    /**
     * Send only the confirmation email with PDF invoice attachment for a paid order.
     */
    public function sendPaidEmail(Order $order): void
    {
        $order->loadMissing(['items.product', 'items.productVariation', 'items.license', 'user']);

        try {
            $user = $order->user ?: (object) [
                'name' => $order->customer_name,
                'email' => $order->customer_email,
                'is_guest' => true,
            ];

            if (! empty($user->email)) {
                $pdf = Pdf::loadView('emails.orders.invoice', [
                    'order' => $order,
                    'user' => $user,
                ]);

                Mail::to($user->email)
                    ->send(new PaymentSuccessMail($order, $user, $pdf->output()));
            }
        } catch (\Throwable $e) {
            Log::error('Failed to send success email/invoice: '.$e->getMessage());
        }
    }
}
