<?php

namespace App\Services;

use App\Contracts\PaymentGatewayInterface;
use App\Models\Order;
use InvalidArgumentException;

class PaymentGatewayManager
{
    public function __construct(
        private readonly DokuService $dokuService,
    ) {}

    public function driver(?string $name = null): PaymentGatewayInterface
    {
        $driver = mb_strtolower(trim((string) ($name ?: config('services.payment.default', 'doku'))));

        return match ($driver) {
            'doku' => $this->dokuService,
            default => throw new InvalidArgumentException("Driver payment gateway tidak dikenali: {$driver}"),
        };
    }

    public function forOrder(Order $order): PaymentGatewayInterface
    {
        return $this->driver($order->payment_gateway ?: 'doku');
    }
}
