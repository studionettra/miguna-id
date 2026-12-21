<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\PaymentWebhookEvent;
use App\Services\DokuService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class DokuWebhookController extends Controller
{
    public function handle(Request $request, DokuService $dokuService): JsonResponse
    {
        if (! $dokuService->verifyWebhookSignature($request, '/'.ltrim($request->path(), '/'))) {
            Log::warning('Invalid DOKU Webhook Signature', [
                'client_id' => Str::limit((string) $request->header('Client-Id', ''), 120),
                'request_id' => Str::limit((string) $request->header('Request-Id', ''), 120),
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

        $rawRequestId = $request->header('Request-Id');
        $requestId = is_string($rawRequestId) && trim($rawRequestId) !== '' ? trim($rawRequestId) : null;

        if ($requestId !== null) {
            $existingEvent = PaymentWebhookEvent::query()
                ->where('provider', 'doku')
                ->where('request_id', $requestId)
                ->first();

            if ($existingEvent && $existingEvent->status !== 'failed') {
                Log::info('Duplicate DOKU Webhook ignored via Request-Id', [
                    'request_id' => $requestId,
                    'external_id' => $invoiceNumber,
                    'existing_status' => $existingEvent->status,
                ]);

                return response()->json(['status' => 'success', 'message' => 'Duplicate request ignored']);
            }
        } else {
            $existingEvent = null;
        }

        if ($existingEvent) {
            $existingEvent->update([
                'event_type' => strtolower($transactionStatus),
                'external_id' => $invoiceNumber,
                'payload' => $payload,
                'status' => 'received',
            ]);
            $webhookEvent = $existingEvent;
        } else {
            try {
                $webhookEvent = PaymentWebhookEvent::create([
                    'provider' => 'doku',
                    'event_type' => strtolower($transactionStatus),
                    'external_id' => $invoiceNumber,
                    'request_id' => $requestId,
                    'payload' => $payload,
                    'status' => 'received',
                ]);
            } catch (UniqueConstraintViolationException) {
                return response()->json(['status' => 'success', 'message' => 'Duplicate request ignored']);
            }
        }

        try {
            $order = Order::where('external_id', $invoiceNumber)->first();

            if (! $order) {
                $webhookEvent->update(['status' => 'not_found']);

                return response()->json(['message' => 'Order not found'], 404);
            }

            if ($order->status === 'paid') {
                $webhookEvent->update(['status' => 'already_paid']);

                return response()->json(['status' => 'success', 'message' => 'Already paid']);
            }

            if ($transactionStatus === 'EXPIRED' && in_array($order->status, ['refunded', 'cancelled', 'expired', 'failed'], true)) {
                $webhookEvent->update(['status' => 'ignored_terminal']);

                return response()->json(['status' => 'success', 'message' => 'Order already in terminal status']);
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
                $webhookEvent->update(['status' => 'processed']);
            } elseif ($transactionStatus === 'EXPIRED') {
                $dokuService->markOrderAsExpired($order);
                $webhookEvent->update(['status' => 'processed']);
            } else {
                $webhookEvent->update(['status' => 'ignored']);
            }

            return response()->json(['status' => 'success']);
        } catch (\Throwable $e) {
            $webhookEvent->update(['status' => 'failed']);
            Log::error('DOKU Webhook Error: '.$e->getMessage());

            return response()->json(['status' => 'error', 'message' => 'Internal server error'], 500);
        }
    }
}
