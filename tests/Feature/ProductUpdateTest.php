<?php

use App\Jobs\SendProductUpdateNotification;
use App\Mail\ProductUpdatedEmail;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

it('displays product updates in member product show page', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    $entitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    $update = ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v1.1',
        'changelog' => 'Added new features',
        'published_at' => now()->subDay(),
    ]);

    $this->actingAs($user)
        ->get(route('member.products.show', $entitlement->id))
        ->assertOk()
        ->assertSee('v1.1')
        ->assertSee('Added new features');
});

it('can view updates feed page', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v2.0',
        'changelog' => 'Major update',
        'published_at' => now()->subHour(),
    ]);

    $this->actingAs($user)
        ->get(route('member.updates.index'))
        ->assertOk()
        ->assertSee('v2.0')
        ->assertSee('Major update');
});

it('dispatches job and sends email when notifying users', function () {
    Mail::fake();

    $user = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    $update = ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v3.0',
        'changelog' => 'Email test',
        'email_message' => 'Hello user',
        'published_at' => now(),
    ]);

    $job = new SendProductUpdateNotification($update);
    $job->handle();

    Mail::assertQueued(ProductUpdatedEmail::class, function ($mail) use ($user, $update) {
        return $mail->hasTo($user->email) &&
               $mail->update->id === $update->id;
    });
});

it('renders product update email button with entitlement id and falls back to member products index', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $product = Product::factory()->create(['title' => 'Template Notion']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $entitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    $update = ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v3.1',
        'changelog' => 'Perbaikan layout',
        'email_message' => 'Ada pembaruan baru.',
        'published_at' => now(),
    ]);

    $renderedWithEntitlement = (new ProductUpdatedEmail($update, $user))->render();
    expect($renderedWithEntitlement)->toContain(route('member.products.show', $entitlement->id));

    $renderedWithoutEntitlement = (new ProductUpdatedEmail($update, $otherUser))->render();
    expect($renderedWithoutEntitlement)->toContain(route('member.products.index'))
        ->and($renderedWithoutEntitlement)->not->toContain(route('member.products.show', $product->slug));
});

it('sends product update email to unique paid guest buyers and skips duplicates or unpaid orders', function () {
    Mail::fake();

    $member = User::factory()->create(['email' => 'member@example.com']);
    $product = Product::factory()->create(['title' => 'Template Kasir']);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    // Guest order dengan email sama seperti member (harus di-skip agar tidak dobel)
    $duplicateMemberOrder = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'customer_email' => 'MEMBER@example.com',
        'access_token' => 'token-dup',
        'paid_at' => now()->subDay(),
    ]);
    OrderItem::create([
        'order_id' => $duplicateMemberOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    // Dua order paid untuk guest yang sama: hanya order terbaru yang dikirim
    $olderGuestOrder = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'customer_name' => 'Tamu Lama',
        'customer_email' => 'tamu@example.com',
        'access_token' => 'token-lama',
        'paid_at' => now()->subDays(5),
    ]);
    OrderItem::create([
        'order_id' => $olderGuestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $latestGuestOrder = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'customer_name' => 'Tamu Terbaru',
        'customer_email' => 'Tamu@example.com',
        'access_token' => 'token-terbaru',
        'paid_at' => now()->subDay(),
    ]);
    OrderItem::create([
        'order_id' => $latestGuestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    // Guest order masih pending (tidak boleh dikirimi email)
    $pendingGuestOrder = Order::factory()->create([
        'user_id' => null,
        'status' => 'pending',
        'customer_email' => 'pending@example.com',
        'access_token' => 'token-pending',
    ]);
    OrderItem::create([
        'order_id' => $pendingGuestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $update = ProductUpdate::create([
        'product_id' => $product->id,
        'version' => 'v4.0',
        'changelog' => 'Perbaikan formula',
        'email_message' => 'Pembaruan tersedia.',
        'published_at' => now(),
    ]);

    (new SendProductUpdateNotification($update))->handle();

    Mail::assertQueued(ProductUpdatedEmail::class, 2);
    Mail::assertQueued(ProductUpdatedEmail::class, fn ($mail) => $mail->hasTo('member@example.com') && $mail->user?->id === $member->id);
    Mail::assertQueued(ProductUpdatedEmail::class, fn ($mail) => $mail->hasTo('Tamu@example.com') && $mail->user === null && ($mail->guestRecipient['order_id'] ?? null) === $latestGuestOrder->id);
    Mail::assertNotQueued(ProductUpdatedEmail::class, fn ($mail) => $mail->hasTo('pending@example.com'));

    $renderedGuest = (new ProductUpdatedEmail($update, null, [
        'name' => 'Tamu Terbaru',
        'email' => 'Tamu@example.com',
        'order_id' => $latestGuestOrder->id,
        'access_token' => 'token-terbaru',
    ]))->render();

    expect($renderedGuest)
        ->toContain('Halo Tamu Terbaru')
        ->toContain(route('checkout.status', ['order' => $latestGuestOrder->id, 'token' => 'token-terbaru']));
});
