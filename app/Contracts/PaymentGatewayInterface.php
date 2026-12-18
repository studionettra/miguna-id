<?php

namespace App\Contracts;

use App\Models\Order;
use Illuminate\Http\Request;

interface PaymentGatewayInterface
{
    public function driverName(): string;

    /**
     * Create a hosted payment session for the given order.
     *
     * @return array{payment_url: string, payment_id: string}|null
     */
    public function createTransaction(Order $order, string $customerName, string $customerEmail): ?array;

    /**
     * Proactively synchronize payment status with the gateway.
     */
    public function syncStatus(Order $order): void;

    /**
     * Verify incoming webhook signature from the gateway.
     */
    public function verifyWebhookSignature(Request $request, string $requestTarget = '/webhook/doku'): bool;
}
