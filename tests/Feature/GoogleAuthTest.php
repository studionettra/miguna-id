<?php

use App\Models\Category;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

test('google oauth redirect gracefully returns to login when credentials are not configured', function () {
    config()->set('services.google.client_id', null);
    config()->set('services.google.client_secret', null);

    $this->get(route('auth.google.redirect'))
        ->assertRedirect(route('login'))
        ->assertSessionHas('error');
});

test('google oauth callback creates verified member, stores google_email, and merges guest orders', function () {
    config()->set('services.google.client_id', 'test-client-id');
    config()->set('services.google.client_secret', 'test-client-secret');

    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 75000]);

    $guestOrder = Order::create([
        'order_number' => 'ORD-GOOG-001',
        'customer_name' => 'Rina Google',
        'customer_email' => 'rina.google@gmail.com',
        'subtotal' => 75000,
        'discount_amount' => 0,
        'total_amount' => 75000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    OrderItem::create([
        'order_id' => $guestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 75000,
        'quantity' => 1,
    ]);

    $socialiteUser = Mockery::mock(SocialiteUser::class);
    $socialiteUser->user = ['email_verified' => true];
    $socialiteUser->shouldReceive('getId')->andReturn('google-uid-999');
    $socialiteUser->shouldReceive('getEmail')->andReturn('Rina.Google@gmail.com');
    $socialiteUser->shouldReceive('getName')->andReturn('Rina Google');

    Socialite::shouldReceive('driver->user')->once()->andReturn($socialiteUser);

    $this->get(route('auth.google.callback'))
        ->assertRedirect(route('dashboard'));

    $user = User::where('email', 'rina.google@gmail.com')->firstOrFail();

    expect($user->google_id)->toBe('google-uid-999')
        ->and($user->google_email)->toBe('rina.google@gmail.com')
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($guestOrder->fresh()->user_id)->toBe($user->id)
        ->and(Entitlement::where('user_id', $user->id)->where('product_id', $product->id)->exists())->toBeTrue();

    $this->assertAuthenticatedAs($user);
});
