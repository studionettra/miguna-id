<?php

namespace App\Http\Controllers;

use App\Mail\OrderPendingMail;
use App\Models\Order;
use App\Rules\TurnstileRule;
use App\Services\DokuService;
use App\Services\OrderNotificationService;
use App\Support\TitlebarHelper;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OrderTrackingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Orders/Track')
            ->withViewData(['meta' => [
                'title' => TitlebarHelper::format('Lacak Pesanan'),
                'description' => 'Kirim ulang tautan akses produk dan faktur PDF ke email pembelian Anda.',
                'robots' => 'noindex, nofollow',
            ]]);
    }

    public function lookup(
        Request $request,
        DokuService $dokuService,
        OrderNotificationService $notificationService
    ): RedirectResponse {
        $requiresTurnstile = ! app()->environment('testing') && ! empty(config('services.turnstile.secret_key'));

        $validated = $request->validate([
            'order_number' => ['required', 'string', 'max:50'],
            'email' => ['required', 'email', 'max:255'],
            'cf-turnstile-response' => $requiresTurnstile ? ['required', new TurnstileRule] : ['nullable'],
        ], [
            'cf-turnstile-response.required' => 'Verifikasi keamanan Turnstile diperlukan.',
        ]);

        $orderNumber = strtoupper(trim($validated['order_number']));
        $email = mb_strtolower(trim($validated['email']));

        $order = Order::query()
            ->whereRaw('UPPER(order_number) = ?', [$orderNumber])
            ->whereRaw('LOWER(customer_email) = ?', [$email])
            ->first();

        if ($order) {
            if ($order->status === 'pending' && $order->external_id) {
                $dokuService->syncStatus($order);
                $order->refresh();
            }

            if ($order->status === 'paid') {
                if (empty($order->access_token)) {
                    $order->update(['access_token' => Str::uuid()->toString()]);
                }

                $notificationService->sendPaidEmail($order);
            } elseif ($order->status === 'pending') {
                try {
                    $recipient = $order->user ?: (object) [
                        'name' => $order->customer_name,
                        'email' => $order->customer_email,
                    ];

                    Mail::to($order->customer_email)->send(new OrderPendingMail($order, $recipient));
                } catch (\Throwable $e) {
                    Log::error('Failed to resend pending order email from tracking page: '.$e->getMessage(), [
                        'order_id' => $order->id,
                    ]);
                }
            }
        }

        return back()->with(
            'success',
            'Jika nomor pesanan dan alamat email sesuai, tautan akses dan rincian pesanan telah dikirimkan ke email Anda.'
        );
    }
}
