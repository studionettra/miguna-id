<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\PaymentWebhookEvent;
use App\Services\DokuService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class DokuWebhookController extends Controller
{
    public function handle(Request $request, DokuService $dokuService): JsonResponse
    {
        if (! $dokuService->verifyWebhookSignature($request, '/'.ltrim($request->path(), '/'))) {
            Log::warning('Invalid DOKU Webhook Signature', [
                'client_id' => $request->header('Client-Id'),
                'request_id' => $request->header('Request-Id'),
            ]);

            return response()->json(['message' => 'Invalid signature'], 403);
        }

        $payload = json_decode($request->getContent(), true);
        if (! is_array($payload)) {
            $payload = $request->all();
        }

        $invoiceNumber = $payload['order']['invoice_number'] ?? null;
        $transactionStatus = strtoupper((string) ($payload['transaction']['status'] ?? ''));
        $channelId = $payload['channel']['id'] ?? null;

        if (! is_string($invoiceNumber) || $invoiceNumber === '' || $transactionStatus === '') {
            return response()->json(['message' => 'Missing required fields'], 400);
        }

        if (! str_starts_with($invoiceNumber, 'DIGIPROD-')) {
            return response()->json(['message' => 'Ignored: not a DIGIPROD order'], 200);
        }

        $webhookEvent = PaymentWebhookEvent::create([
            'provider' => 'doku',
            'event_type' => strtolower($transactionStatus),
            'external_id' => $invoiceNumber,
            'payload' => $payload,
            'status' => 'processed',
        ]);

        try {
            $order = Order::where('external_id', $invoiceNumber)->first();

            if (! $order) {
                return response()->json(['message' => 'Order not found'], 404);
            }

            if ($order->status === 'paid') {
                return response()->json(['status' => 'success', 'message' => 'Already paid']);
            }

            if ($transactionStatus === 'SUCCESS') {
                $webhookAmount = $payload['order']['amount'] ?? null;
                if (! is_numeric($webhookAmount) || (int) round((float) $webhookAmount) !== (int) round((float) $order->total_amount)) {
                    $webhookEvent->update(['status' => 'amount_mismatch']);

                    Log::warning('DOKU Webhook Order Amount Mismatch', [
                        'order_id' => $order->id,
                        'external_id' => $invoiceNumber,
                        'expected_amount' => (int) round((float) $order->total_amount),
                        'received_amount' => $webhookAmount,
                    ]);

                    return response()->json(['message' => 'Order amount mismatch'], 422);
                }

                $dokuService->markOrderAsPaid($order, is_string($channelId) ? $channelId : null);
            } elseif ($transactionStatus === 'EXPIRED') {
                $dokuService->markOrderAsExpired($order);
            }

            return response()->json(['status' => 'success']);
        } catch (\Throwable $e) {
            Log::error('DOKU Webhook Error: '.$e->getMessage());

            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }
}
