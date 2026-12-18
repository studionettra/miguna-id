<?php

use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Mail\OrderRefundedMail;
use App\Models\AdminAuditLog;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

test('admin can refund a paid order and automatically revoke entitlements, licenses, and drive access while keeping coupon usage', function () {
    Queue::fake();
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/file/d/1ABCdefGHI/view',
        'requires_license_key' => true,
    ]);

    $coupon = Coupon::create([
        'code' => 'REFUNDTEST',
        'discount_type' => 'fixed',
        'discount_amount' => 10000,
        'used_count' => 1,
        'is_active' => true,
    ]);

    $order = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-REF-001',
        'access_token' => 'token-refund-1',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'google_email' => 'pembeli@gmail.com',
        'subtotal' => 100000,
        'discount_amount' => 10000,
        'coupon_code' => 'REFUNDTEST',
        'total_amount' => 90000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $item = OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 100000,
        'quantity' => 1,
        'drive_permission_id' => 'perm-123',
        'drive_access_email' => 'pembeli@gmail.com',
    ]);

    CouponUsage::create([
        'coupon_id' => $coupon->id,
        'user_id' => $member->id,
        'order_id' => $order->id,
        'customer_email' => $member->email,
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'order_id' => $order->id,
        'granted_at' => now(),
        'drive_permission_id' => 'perm-123',
        'drive_access_email' => 'pembeli@gmail.com',
    ]);

    $license = License::create([
        'order_id' => $order->id,
        'order_item_id' => $item->id,
        'entitlement_id' => $entitlement->id,
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'license_key' => 'MGN-AAAA-BBBB-CCCC',
        'max_activations' => 2,
        'bound_instances' => [],
    ]);

    $this->actingAs($admin)->post(route('admin.orders.refund', $order), [
        'refund_amount' => 90000,
        'refund_reason' => 'Produk tidak sesuai kebutuhan pembeli.',
    ])->assertRedirect()->assertSessionHas('success');

    $order->refresh();
    $entitlement->refresh();
    $license->refresh();
    $coupon->refresh();

    expect($order->status)->toBe('refunded')
        ->and($order->refund_amount)->toBe(90000.0)
        ->and($order->refund_reason)->toBe('Produk tidak sesuai kebutuhan pembeli.')
        ->and($order->refunded_by)->toBe($admin->id)
        ->and($order->refunded_at)->not->toBeNull()
        ->and($entitlement->revoked_at)->not->toBeNull()
        ->and($license->revoked_at)->not->toBeNull()
        ->and($coupon->used_count)->toBe(1)
        ->and(CouponUsage::where('order_id', $order->id)->exists())->toBeTrue()
        ->and(AdminAuditLog::where('action', 'order.refund')->exists())->toBeTrue();

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, 1);
    Mail::assertQueued(OrderRefundedMail::class, 1);

    // Guest download is blocked for refunded order
    $this->get(route('guest.download', ['order' => $order->id, 'item' => $item->id, 'token' => $order->access_token]))
        ->assertRedirect()
        ->assertSessionHas('error');

    // Dashboard excludes refunded order from revenue and counts it in refunded breakdown
    $this->actingAs($admin)->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.revenue', 0)
            ->where('stats.status_breakdown.refunded', 1)
        );
});
