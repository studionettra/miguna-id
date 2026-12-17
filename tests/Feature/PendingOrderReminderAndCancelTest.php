<?php

use App\Mail\PaymentReminderMail;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Mail;

test('member can self-cancel own pending order and restore coupon usage', function () {
    $member = User::factory()->create();
    $other = User::factory()->create();

    $coupon = Coupon::create([
        'code' => 'HEMAT20',
        'discount_amount' => 20000,
        'discount_type' => 'fixed',
        'is_active' => true,
        'used_count' => 1,
        'max_uses' => 5,
    ]);

    $order = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'pending',
        'coupon_code' => 'HEMAT20',
    ]);

    CouponUsage::create([
        'coupon_id' => $coupon->id,
        'user_id' => $member->id,
        'order_id' => $order->id,
        'used_at' => now(),
    ]);

    $this->actingAs($other)
        ->post(route('member.orders.cancel', $order))
        ->assertForbidden();

    $this->actingAs($member)
        ->post(route('member.orders.cancel', $order))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($order->fresh()->status)->toBe('cancelled')
        ->and($coupon->fresh()->used_count)->toBe(0);

    // Cannot cancel already cancelled order again
    $this->actingAs($member)
        ->post(route('member.orders.cancel', $order))
        ->assertSessionHas('error');
});

test('guest can self-cancel pending order only with valid access token', function () {
    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'pending',
        'access_token' => 'valid-guest-cancel-token',
    ]);

    $this->post(route('checkout.cancel', ['order' => $order->id, 'token' => 'wrong-token']))
        ->assertForbidden();

    $this->post(route('checkout.cancel', ['order' => $order->id, 'token' => 'valid-guest-cancel-token']))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($order->fresh()->status)->toBe('cancelled');
});

test('payment reminder command sends email once for pending orders approaching due window', function () {
    Mail::fake();
    Config::set('services.doku.payment_due_date', 60);
    Config::set('services.doku.reminder_before_minutes', 15);

    // Eligible: created 50 mins ago (inside 45..60m reminder window)
    $eligibleOrder = Order::factory()->create([
        'status' => 'pending',
        'customer_email' => 'ingat@example.com',
        'payment_url' => 'https://checkout.doku.test/pay/1',
        'payment_method' => 'doku',
        'created_at' => now()->subMinutes(50),
    ]);

    // Too new: created 10 mins ago
    Order::factory()->create([
        'status' => 'pending',
        'customer_email' => 'baru@example.com',
        'payment_url' => 'https://checkout.doku.test/pay/2',
        'payment_method' => 'doku',
        'created_at' => now()->subMinutes(10),
    ]);

    // Already paid: must be skipped
    Order::factory()->create([
        'status' => 'paid',
        'customer_email' => 'lunas@example.com',
        'payment_url' => 'https://checkout.doku.test/pay/3',
        'payment_method' => 'doku',
        'created_at' => now()->subMinutes(50),
    ]);

    $this->artisan('orders:send-payment-reminders')->assertExitCode(0);

    Mail::assertQueued(PaymentReminderMail::class, 1);
    Mail::assertQueued(PaymentReminderMail::class, fn ($mail) => $mail->hasTo('ingat@example.com') && $mail->order->id === $eligibleOrder->id);
    expect($eligibleOrder->fresh()->payment_reminder_sent_at)->not->toBeNull();

    // Idempotent second run
    $this->artisan('orders:send-payment-reminders')->assertExitCode(0);
    Mail::assertQueued(PaymentReminderMail::class, 1);
});
