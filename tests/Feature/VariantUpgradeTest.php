<?php

use App\Jobs\SendGa4PurchaseEventJob;
use App\Jobs\SendMetaPurchaseEventJob;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\DokuService;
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

test('variant upgrade controller captures consent and tracking context and dispatches meta and ga4 jobs when paid', function () {
    Queue::fake();
    Mail::fake();

    SiteSetting::set('meta_pixel_id', '123456789012345', 'analytics');
    SiteSetting::set('meta_capi_enabled', '1', 'analytics', 'boolean');
    SiteSetting::setSecret('meta_capi_access_token', 'test-capi-token', 'analytics');
    SiteSetting::set('ga4_mp_enabled', '1', 'analytics', 'boolean');
    SiteSetting::set('ga4_measurement_id', 'G-TEST123456', 'analytics');
    SiteSetting::setSecret('ga4_api_secret', 'test-ga4-secret', 'analytics');

    $buyer = User::factory()->create(['email_verified_at' => now()]);
    $product = Product::factory()->create(['title' => 'MotoCare Pro']);
    $varLow = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Basic', 'price' => 50000]);
    $varHigh = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Pro', 'price' => 150000]);

    $originalOrder = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'paid',
        'total_amount' => 50000,
        'utm_source' => 'whatsapp',
        'utm_medium' => 'grup_wa',
        'utm_campaign' => 'promo_awal',
    ]);
    OrderItem::factory()->create([
        'order_id' => $originalOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $varLow->id,
        'price' => 50000,
    ]);

    $sourceEnt = Entitlement::create([
        'user_id' => $buyer->id,
        'order_id' => $originalOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $varLow->id,
        'granted_at' => now(),
    ]);

    $mockDoku = Mockery::mock(DokuService::class)->makePartial();
    $mockDoku->shouldReceive('createTransaction')->once()->andReturn([
        'payment_id' => 'UPG-PAY-1',
        'payment_url' => 'https://sandbox.doku.com/checkout/upgrade',
    ]);
    app()->instance(DokuService::class, $mockDoku);

    $this->actingAs($buyer)
        ->withUnencryptedCookies([
            '_fbp' => 'fb.1.1700000000.123456',
            '_fbc' => 'fb.1.1700000000.AbCdEf',
            '_ga' => 'GA1.1.555666777.1700000000',
        ])
        ->post("/member/products/{$sourceEnt->id}/upgrade", [
            'target_variation_id' => $varHigh->id,
            'meta_consent_granted' => true,
        ])
        ->assertRedirect('https://sandbox.doku.com/checkout/upgrade');

    $upgradeOrder = Order::query()
        ->where('user_id', $buyer->id)
        ->where('order_number', 'like', 'UPG-%')
        ->firstOrFail();

    expect($upgradeOrder->meta_consent_granted)->toBeTrue()
        ->and($upgradeOrder->meta_fbp)->toBe('fb.1.1700000000.123456')
        ->and($upgradeOrder->meta_fbc)->toBe('fb.1.1700000000.AbCdEf')
        ->and($upgradeOrder->ga_client_id)->toBe('555666777.1700000000')
        ->and($upgradeOrder->utm_source)->toBe('whatsapp')
        ->and($upgradeOrder->utm_medium)->toBe('grup_wa');

    app(OrderFulfillmentService::class)->markAsPaid($upgradeOrder->fresh());

    Queue::assertPushed(SendMetaPurchaseEventJob::class, fn ($job) => $job->orderId === $upgradeOrder->id);
    Queue::assertPushed(SendGa4PurchaseEventJob::class, fn ($job) => $job->orderId === $upgradeOrder->id);
});
