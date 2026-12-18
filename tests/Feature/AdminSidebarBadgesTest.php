<?php

use App\Models\AdminAlert;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\ProductVariation;
use App\Models\Review;
use App\Models\SupportTicket;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('super admin receives accurate actionable badge counts on admin pages', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    Order::factory()->create(['user_id' => $member->id, 'status' => 'pending']);
    $paidOrder = Order::factory()->create(['user_id' => $member->id, 'status' => 'paid']);
    $firstOrderItem = OrderItem::factory()->create([
        'order_id' => $paidOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);
    $secondOrderItem = OrderItem::factory()->create([
        'order_id' => $paidOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    SupportTicket::create([
        'ticket_number' => 'TKT-0001',
        'user_id' => $member->id,
        'subject' => 'Kendala unduhan',
        'status' => 'open',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);
    SupportTicket::create([
        'ticket_number' => 'TKT-0002',
        'user_id' => $member->id,
        'subject' => 'Sudah terjawab',
        'status' => 'answered',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);

    ProductQuestion::create([
        'product_id' => $product->id,
        'user_id' => $member->id,
        'asker_name' => $member->name,
        'question' => 'Apakah kompatibel dengan PHP 8.3?',
        'answer' => null,
        'is_published' => false,
    ]);
    ProductQuestion::create([
        'product_id' => $product->id,
        'user_id' => $member->id,
        'asker_name' => $member->name,
        'question' => 'Sudah terjawab?',
        'answer' => 'Ya, sudah kompatibel.',
        'answered_by' => $admin->id,
        'answered_at' => now(),
        'is_published' => true,
    ]);

    Review::create([
        'user_id' => $member->id,
        'order_item_id' => $firstOrderItem->id,
        'product_id' => $product->id,
        'customer_name' => $member->name,
        'rating' => 5,
        'comment' => 'Menunggu moderasi',
        'is_approved' => false,
        'is_verified_buyer' => true,
    ]);
    Review::create([
        'user_id' => $member->id,
        'order_item_id' => $secondOrderItem->id,
        'product_id' => $product->id,
        'customer_name' => $member->name,
        'rating' => 5,
        'comment' => 'Sudah disetujui',
        'is_approved' => true,
        'is_verified_buyer' => true,
    ]);

    AdminAlert::create([
        'type' => 'delivery_failure',
        'severity' => 'high',
        'title' => 'Sinkronisasi Drive gagal',
        'message' => 'Gagal membagikan file.',
        'resolved_at' => null,
    ]);
    AdminAlert::create([
        'type' => 'delivery_failure',
        'severity' => 'low',
        'title' => 'Sudah selesai',
        'message' => 'Berhasil dipulihkan.',
        'resolved_at' => now(),
        'resolved_by' => $admin->id,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('admin_badges.orders', 1)
            ->where('admin_badges.tickets', 1)
            ->where('admin_badges.questions', 1)
            ->where('admin_badges.reviews', 1)
            ->where('admin_badges.operations', 1)
        );
});

test('staff without permission receives zero for restricted admin badges', function () {
    $editor = User::factory()->create(['role' => 'content_editor']);
    $member = User::factory()->create(['role' => 'member']);

    Order::factory()->create(['user_id' => $member->id, 'status' => 'pending']);
    AdminAlert::create([
        'type' => 'delivery_failure',
        'severity' => 'high',
        'title' => 'Alert sistem',
        'message' => 'Peringatan aktif.',
        'resolved_at' => null,
    ]);

    $this->actingAs($editor)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('admin_badges.orders', 0)
            ->where('admin_badges.tickets', 0)
            ->where('admin_badges.questions', 0)
            ->where('admin_badges.reviews', 0)
            ->where('admin_badges.operations', 0)
        );
});

test('finance receives pending orders badge but zero tickets badge', function () {
    $finance = User::factory()->create(['role' => 'finance']);
    $support = User::factory()->create(['role' => 'order_support']);
    $member = User::factory()->create(['role' => 'member']);

    Order::factory()->create(['user_id' => $member->id, 'status' => 'pending']);
    SupportTicket::create([
        'ticket_number' => 'TKT-BDG-001',
        'user_id' => $member->id,
        'subject' => 'Tiket terbuka',
        'status' => 'open',
        'priority' => 'normal',
        'last_replied_at' => now(),
    ]);

    $this->actingAs($finance)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('admin_badges.orders', 1)
            ->where('admin_badges.tickets', 0)
        );

    $this->actingAs($support)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('admin_badges.orders', 1)
            ->where('admin_badges.tickets', 1)
        );
});

test('non admin routes do not compute or expose admin badges', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('admin_badges', null)
        );
});
