<?php

use App\Models\AdminAuditLog;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Tag;
use App\Models\User;

test('super admin can create staff, change staff role, delete staff, and cannot demote self', function () {
    $superAdmin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($superAdmin)->get(route('admin.staff.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Staff/Index')
            ->has('roleDefinitions', 4)
        );

    $this->actingAs($superAdmin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->post(route('admin.staff.store'), [
            'name' => 'Sari CS',
            'email' => 'sari.cs@miguna.id',
            'role' => 'order_support',
            'password' => 'Password123!',
        ])->assertRedirect()->assertSessionHas('success');

    $staff = User::where('email', 'sari.cs@miguna.id')->firstOrFail();
    expect($staff->role)->toBe('order_support')
        ->and($staff->email_verified_at)->not->toBeNull();

    // Update role to finance
    $this->actingAs($superAdmin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->patch(route('admin.staff.update-role', $staff), [
            'role' => 'finance',
        ])->assertRedirect()->assertSessionHas('success');

    expect($staff->fresh()->role)->toBe('finance')
        ->and(AdminAuditLog::where('action', 'staff.update_role')->exists())->toBeTrue();

    // Cannot demote self
    $this->actingAs($superAdmin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->patch(route('admin.staff.update-role', $superAdmin), [
            'role' => 'finance',
        ])->assertRedirect()->assertSessionHas('error');

    expect($superAdmin->fresh()->role)->toBe('admin');

    // Non-super-admin staff is forbidden
    $this->flushSession()->actingAs($staff->fresh())->get(route('admin.staff.index'))
        ->assertForbidden();

    // Delete staff
    $this->flushSession()
        ->actingAs($superAdmin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->delete(route('admin.staff.destroy', $staff))
        ->assertRedirect()->assertSessionHas('success');

    expect(User::whereKey($staff->id)->exists())->toBeFalse();
});

test('checkout status shares referral invite for paid authenticated order and product show shares tags', function () {
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 80000, 'is_active' => true]);
    $tag = Tag::create(['name' => 'Canva', 'slug' => 'canva']);
    $product->tags()->attach($tag->id);

    $order = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-STAT-REF-1',
        'access_token' => 'tok-stat-1',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 80000,
        'discount_amount' => 0,
        'total_amount' => 80000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $this->actingAs($member)->get(route('checkout.status', ['order' => $order->id]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('referralInvite.code', fn ($code) => is_string($code) && str_starts_with($code, 'REF-'))
        );

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('product.tags', 1)
            ->where('product.tags.0.slug', 'canva')
        );
});
