<?php

use App\Models\AdminAlert;
use App\Models\Order;
use App\Models\SupportTicket;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('content_editor can access content routes but is forbidden from settings, orders, tickets, and operations', function () {
    $editor = User::factory()->create(['role' => 'content_editor']);

    $this->actingAs($editor)->get(route('admin.dashboard'))->assertOk();
    $this->actingAs($editor)->get(route('admin.products.index'))->assertOk();
    $this->actingAs($editor)->get(route('admin.articles.index'))->assertOk();

    $this->actingAs($editor)->get(route('admin.settings.index'))->assertForbidden();
    $this->actingAs($editor)->get(route('admin.orders.index'))->assertForbidden();
    $this->actingAs($editor)->get(route('admin.tickets.index'))->assertForbidden();
    $this->actingAs($editor)->get(route('admin.operations.index'))->assertForbidden();
});

test('order_support can access orders, tickets, members, and reviews but cannot export finance csv, mark paid, refund, or change settings', function () {
    $support = User::factory()->create(['role' => 'order_support']);
    $member = User::factory()->create(['role' => 'member']);
    $order = Order::factory()->create(['user_id' => $member->id, 'status' => 'pending']);

    $this->actingAs($support)->get(route('admin.orders.index'))->assertOk();
    $this->actingAs($support)->get(route('admin.tickets.index'))->assertOk();
    $this->actingAs($support)->get(route('admin.members.index'))->assertOk();
    $this->actingAs($support)->get(route('admin.reviews.index'))->assertOk();

    $this->actingAs($support)->get(route('admin.orders.export'))->assertForbidden();
    $this->actingAs($support)->post(route('admin.orders.mark-paid', $order))->assertForbidden();
    $this->actingAs($support)->post(route('admin.orders.refund', $order))->assertForbidden();
    $this->actingAs($support)->get(route('admin.settings.index'))->assertForbidden();
});

test('finance can view and export orders but cannot access tickets, fulfillment support actions, products, or settings', function () {
    $finance = User::factory()->create(['role' => 'finance']);
    $member = User::factory()->create(['role' => 'member']);
    $order = Order::factory()->create(['user_id' => $member->id, 'status' => 'paid']);
    $ticket = SupportTicket::create([
        'ticket_number' => 'TKT-FIN-001',
        'user_id' => $member->id,
        'subject' => 'Bantuan lisensi',
        'status' => 'open',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);

    $this->actingAs($finance)->get(route('admin.orders.index'))->assertOk();
    $this->actingAs($finance)->get(route('admin.orders.show', $order))->assertOk();
    $this->actingAs($finance)->get(route('admin.orders.export'))->assertOk();

    $this->actingAs($finance)->get(route('admin.tickets.index'))->assertForbidden();
    $this->actingAs($finance)->get(route('admin.tickets.show', $ticket))->assertForbidden();
    $this->actingAs($finance)->post(route('admin.orders.sync-drive', $order))->assertForbidden();
    $this->actingAs($finance)->patch(route('admin.orders.google-email', $order), ['google_email' => 'test@gmail.com'])->assertForbidden();
    $this->actingAs($finance)->post(route('admin.orders.resend-notification', $order))->assertForbidden();
    $this->actingAs($finance)->post(route('admin.orders.resend-meta-capi', $order))->assertForbidden();
    $this->actingAs($finance)->get(route('admin.products.index'))->assertForbidden();
    $this->actingAs($finance)->get(route('admin.settings.index'))->assertForbidden();
});

test('dashboard scopes financial, order, and operational data by role permissions', function () {
    $member = User::factory()->create(['role' => 'member']);
    Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'paid',
        'total_amount' => 150000,
        'subtotal' => 150000,
    ]);
    AdminAlert::create([
        'type' => 'delivery_failure',
        'severity' => 'high',
        'title' => 'Alert sistem',
        'message' => 'Peringatan aktif.',
        'resolved_at' => null,
    ]);

    $finance = User::factory()->create(['role' => 'finance']);
    $this->actingAs($finance)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.revenue', 150000)
            ->where('operationalAlerts', null)
            ->has('recentOrders', 1)
        );

    $support = User::factory()->create(['role' => 'order_support']);
    $this->actingAs($support)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.revenue', null)
            ->where('stats.average_order_value', null)
            ->where('revenueChart', [])
            ->where('operationalAlerts', null)
            ->has('recentOrders', 1)
        );

    $editor = User::factory()->create(['role' => 'content_editor']);
    $this->actingAs($editor)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.revenue', null)
            ->where('stats.status_breakdown', null)
            ->where('revenueChart', [])
            ->where('recentOrders', [])
            ->where('operationalAlerts', null)
        );
});

test('regular member is redirected away from admin panel', function () {
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($member)->get(route('admin.dashboard'))
        ->assertRedirect(route('member.dashboard'));
});
