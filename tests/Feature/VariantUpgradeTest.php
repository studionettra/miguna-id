<?php

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\User;
use App\Services\OrderFulfillmentService;
use App\Services\OrderRefundService;
use App\Services\VariantUpgradeService;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Validation\ValidationException;

test('variant upgrade computes difference from actual paid price and disables coupon and referral', function () {
    $buyer = User::factory()->create();
    $product = Product::factory()->create(['title' => 'MotoCare Pro']);
    $varLow = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Instalasi Mandiri', 'price' => 25000]);
    $varHigh = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Dibantu Deploy', 'price' => 100000]);

    ProductVariationDeliverable::factory()->booking('internal_calendar')->create([
        'product_variation_id' => $varHigh->id,
    ]);

    // Original order had a discount: buyer actually paid 15000 instead of 25000.
    $originalOrder = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'paid',
        'total_amount' => 15000,
    ]);
    OrderItem::factory()->create([
        'order_id' => $originalOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $varLow->id,
        'price' => 15000,
    ]);

    $sourceEnt = Entitlement::create([
        'user_id' => $buyer->id,
        'order_id' => $originalOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $varLow->id,
        'granted_at' => now(),
    ]);

    $service = app(VariantUpgradeService::class);
    $options = $service->optionsForEntitlement($sourceEnt);

    expect($options)->toHaveCount(1)
        ->and($options[0]['original_price'])->toBe(100000.0)
        ->and($options[0]['credit_amount'])->toBe(15000.0)
        ->and($options[0]['upgrade_price'])->toBe(85000.0);

    $upgradeOrder = $service->createUpgradeOrder($buyer, $sourceEnt, $varHigh->id);

    expect((float) $upgradeOrder->total_amount)->toBe(85000.0)
        ->and($upgradeOrder->coupon_code)->toBeNull()
        ->and($upgradeOrder->referral_code)->toBeNull()
        ->and((float) $upgradeOrder->discount_amount)->toBe(0.0);

    $upgradeItem = $upgradeOrder->items()->firstOrFail();
    expect($upgradeItem->upgrade_from_variation_id)->toBe($varLow->id)
        ->and($upgradeItem->upgrade_from_entitlement_id)->toBe($sourceEnt->id);

    // Fulfill upgrade -> grants target variation, sets awaiting_schedule, keeps source entitlement intact.
    Mail::fake();
    Queue::fake();
    app(OrderFulfillmentService::class)->markAsPaid($upgradeOrder->fresh());

    $upgradeItem->refresh();
    expect($upgradeItem->fulfillment_status)->toBe('awaiting_schedule')
        ->and($service->upgradedTo($sourceEnt))->not->toBeNull()
        ->and($sourceEnt->fresh()->revoked_at)->toBeNull();

    // Refunding upgrade revokes only target entitlement, preserving original entitlement!
    app(OrderRefundService::class)->refund($upgradeOrder->fresh(), null, 'Batal upgrade');

    $targetEnt = Entitlement::query()
        ->where('user_id', $buyer->id)
        ->where('product_variation_id', $varHigh->id)
        ->firstOrFail();

    expect($targetEnt->revoked_at)->not->toBeNull()
        ->and($sourceEnt->fresh()->revoked_at)->toBeNull();
});

test('variant upgrade rejects downgrade, cross-product, and already owned variations', function () {
    $buyer = User::factory()->create();
    $productA = Product::factory()->create();
    $productB = Product::factory()->create();

    $varLow = ProductVariation::factory()->create(['product_id' => $productA->id, 'price' => 25000]);
    $varHigh = ProductVariation::factory()->create(['product_id' => $productA->id, 'price' => 50000]);
    $varOtherProduct = ProductVariation::factory()->create(['product_id' => $productB->id, 'price' => 100000]);

    $sourceEnt = Entitlement::create([
        'user_id' => $buyer->id,
        'product_id' => $productA->id,
        'product_variation_id' => $varHigh->id,
        'granted_at' => now(),
    ]);

    $service = app(VariantUpgradeService::class);

    expect(fn () => $service->createUpgradeOrder($buyer, $sourceEnt, $varLow->id))->toThrow(ValidationException::class);
    expect(fn () => $service->createUpgradeOrder($buyer, $sourceEnt, $varOtherProduct->id))->toThrow(ValidationException::class);
    expect(fn () => $service->createUpgradeOrder($buyer, $sourceEnt, $varHigh->id))->toThrow(ValidationException::class);
});
