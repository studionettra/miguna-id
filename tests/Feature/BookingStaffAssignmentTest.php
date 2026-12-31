<?php

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can assign fulfillment staff and rejects non-fulfillment roles', function () {
    Mail::fake();
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $support = User::factory()->create(['role' => 'order_support', 'name' => 'Tim Support']);
    $finance = User::factory()->create(['role' => 'finance']);
    $order = Order::factory()->create(['status' => 'paid']);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'fulfillment_status' => 'awaiting_schedule',
    ]);

    // Finance cannot be assigned fulfillment.
    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'awaiting_schedule',
            'fulfillment_assigned_to' => $finance->id,
            'send_notification' => true,
        ]
    )->assertSessionHasErrors(['fulfillment_assigned_to']);

    // Order support CAN be assigned, and reassigning alone does NOT spam the buyer.
    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'awaiting_schedule',
            'fulfillment_assigned_to' => $support->id,
            'send_notification' => true,
        ]
    )->assertRedirect()->assertSessionHas('success');

    expect($item->fresh()->fulfillment_assigned_to)->toBe($support->id);
    Mail::assertNothingQueued();
    Queue::assertNothingPushed();

    // Filter by assigned_to in /admin/bookings.
    $otherItem = OrderItem::factory()->create([
        'order_id' => $order->id,
        'fulfillment_status' => 'awaiting_schedule',
        'fulfillment_assigned_to' => null,
    ]);

    $this->actingAs($support)->get('/admin/bookings?assigned_to=me')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('items.data', 1)
            ->where('items.data.0.id', $item->id)
        );

    $this->actingAs($admin)->get('/admin/bookings?assigned_to=unassigned')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('items.data', 1)
            ->where('items.data.0.id', $otherItem->id)
        );
});
