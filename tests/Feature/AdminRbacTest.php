<?php

use App\Models\User;

test('content_editor can access content routes but is forbidden from settings, orders, and operations', function () {
    $editor = User::factory()->create(['role' => 'content_editor']);

    $this->actingAs($editor)->get(route('admin.dashboard'))->assertOk();
    $this->actingAs($editor)->get(route('admin.products.index'))->assertOk();
    $this->actingAs($editor)->get(route('admin.articles.index'))->assertOk();

    $this->actingAs($editor)->get(route('admin.settings.index'))->assertForbidden();
    $this->actingAs($editor)->get(route('admin.orders.index'))->assertForbidden();
    $this->actingAs($editor)->get(route('admin.operations.index'))->assertForbidden();
});

test('order_support can access orders, members, and reviews but cannot export finance csv or change settings', function () {
    $support = User::factory()->create(['role' => 'order_support']);

    $this->actingAs($support)->get(route('admin.orders.index'))->assertOk();
    $this->actingAs($support)->get(route('admin.members.index'))->assertOk();
    $this->actingAs($support)->get(route('admin.reviews.index'))->assertOk();

    $this->actingAs($support)->get(route('admin.orders.export'))->assertForbidden();
    $this->actingAs($support)->get(route('admin.settings.index'))->assertForbidden();
});

test('finance can view and export orders but cannot edit products or settings', function () {
    $finance = User::factory()->create(['role' => 'finance']);

    $this->actingAs($finance)->get(route('admin.orders.index'))->assertOk();
    $this->actingAs($finance)->get(route('admin.orders.export'))->assertOk();

    $this->actingAs($finance)->get(route('admin.products.index'))->assertForbidden();
    $this->actingAs($finance)->get(route('admin.settings.index'))->assertForbidden();
});

test('regular member is redirected away from admin panel', function () {
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($member)->get(route('admin.dashboard'))
        ->assertRedirect(route('member.dashboard'));
});
