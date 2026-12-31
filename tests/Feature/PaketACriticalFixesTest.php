<?php

use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Models\AdminAuditLog;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductBundle;
use App\Models\ProductVariation;
use App\Models\User;
use App\Models\Wishlist;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

test('member self-deletion preserves orders and active licenses while revoking Google Drive permissions', function () {
    Queue::fake();

    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 125000,
        'delivery_type' => 'url',
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/file/d/drive-file-123/view',
    ]);

    $order = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-DEL-001',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 125000,
        'discount_amount' => 0,
        'total_amount' => 125000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $item = OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 125000,
        'quantity' => 1,
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'order_id' => $order->id,
        'drive_permission_id' => 'perm-xyz-999',
        'drive_access_email' => $member->email,
        'drive_granted_at' => now(),
        'granted_at' => now(),
    ]);

    $license = License::create([
        'order_id' => $order->id,
        'order_item_id' => $item->id,
        'entitlement_id' => $entitlement->id,
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'license_key' => 'MGN-KEEP-ACTIVE-0001',
        'max_activations' => 2,
    ]);

    $this->actingAs($member)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertRedirect(route('home'));

    expect($member->fresh())->toBeNull()
        ->and($order->fresh())->not->toBeNull()
        ->and($order->fresh()->user_id)->toBeNull()
        ->and($order->fresh()->guest_merge_disabled_at)->not->toBeNull()
        ->and($item->fresh())->not->toBeNull()
        ->and($license->fresh())->not->toBeNull()
        ->and($license->fresh()->user_id)->toBeNull()
        ->and($license->fresh()->revoked_at)->not->toBeNull();

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, function (RevokeGoogleDriveAccessJob $job): bool {
        return $job->fileUrl === 'https://drive.google.com/file/d/drive-file-123/view'
            && $job->permissionId === 'perm-xyz-999'
            && $job->entitlementId === null;
    });
});

test('admin deleting member preserves orders, revokes drive access, and records audit log', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 99000,
        'delivery_type' => 'url',
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/file/d/admin-del-file/view',
    ]);

    $order = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-ADMDEL-001',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 99000,
        'discount_amount' => 0,
        'total_amount' => 99000,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'order_id' => $order->id,
        'drive_permission_id' => 'perm-adm-del',
        'drive_access_email' => $member->email,
        'drive_granted_at' => now(),
        'granted_at' => now(),
    ]);

    $this->actingAs($admin)
        ->delete(route('admin.members.destroy', $member))
        ->assertRedirect(route('admin.members.index'));

    expect($member->fresh())->toBeNull()
        ->and($order->fresh())->not->toBeNull()
        ->and($order->fresh()->user_id)->toBeNull()
        ->and(AdminAuditLog::where('action', 'member.delete')->where('admin_id', $admin->id)->exists())->toBeTrue();

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, fn (RevokeGoogleDriveAccessJob $job): bool => $job->permissionId === 'perm-adm-del');
});

test('staff and super admin cannot self-delete via profile settings and receive canDeleteAccount false', function (string $role) {
    $staff = User::factory()->create(['role' => $role]);

    $this->actingAs($staff)
        ->get(route('profile.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('settings/profile')
            ->where('canDeleteAccount', false)
        );

    $this->actingAs($staff)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertForbidden();

    expect($staff->fresh())->not->toBeNull();
})->with(['admin', 'order_support', 'content_editor', 'finance']);

test('non-admin staff roles redirect to admin dashboard on login', function (string $role) {
    $staff = User::factory()->create(['role' => $role]);

    $this->post('/login', [
        'email' => $staff->email,
        'password' => 'password',
    ])->assertRedirect('/admin/dashboard');
})->with(['order_support', 'content_editor', 'finance']);

test('content_editor can preview draft products while finance and member receive 404', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $draftProduct = Product::factory()->create([
        'category_id' => $category->id,
        'slug' => 'draft-secret-product',
        'is_active' => false,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $draftProduct->id,
        'is_active' => false,
    ]);

    $editor = User::factory()->create(['role' => 'content_editor']);
    $finance = User::factory()->create(['role' => 'finance']);
    $member = User::factory()->create(['role' => 'member']);

    $this->actingAs($editor)
        ->get(route('products.show', $draftProduct->slug))
        ->assertOk();

    $this->actingAs($finance)
        ->get(route('products.show', $draftProduct->slug))
        ->assertNotFound();

    $this->actingAs($member)
        ->get(route('products.show', $draftProduct->slug))
        ->assertNotFound();
});

test('guest download link expires after 24h for guests but remains accessible for authenticated member orders', function () {
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 50000,
        'delivery_type' => 'url',
        'access_strategy' => 'public_url',
        'file_url' => 'https://example.com/resource',
    ]);

    $guestOrder = Order::create([
        'user_id' => null,
        'order_number' => 'ORD-GUEST-OLD',
        'access_token' => 'token-guest-old-123',
        'customer_name' => 'Tamu Lama',
        'customer_email' => 'tamu@example.com',
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now()->subHours(30),
    ]);
    $guestItem = OrderItem::create([
        'order_id' => $guestOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);

    $memberOrder = Order::create([
        'user_id' => $member->id,
        'order_number' => 'ORD-MEM-OLD',
        'access_token' => 'token-mem-old-123',
        'customer_name' => $member->name,
        'customer_email' => $member->email,
        'subtotal' => 50000,
        'discount_amount' => 0,
        'total_amount' => 50000,
        'status' => 'paid',
        'paid_at' => now()->subHours(30),
    ]);
    $memberItem = OrderItem::create([
        'order_id' => $memberOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 50000,
        'quantity' => 1,
    ]);
    Entitlement::create([
        'user_id' => $member->id,
        'order_id' => $memberOrder->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now()->subHours(30),
    ]);

    $this->get(route('guest.download', ['order' => $guestOrder, 'item' => $guestItem, 'token' => 'token-guest-old-123']))
        ->assertRedirect()
        ->assertSessionHas('error');

    $this->actingAs($member)
        ->get(route('guest.download', ['order' => $memberOrder, 'item' => $memberItem]))
        ->assertRedirect('https://example.com/resource');
});

test('catalog products index excludes inactive variations from returned product variations', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'Produk Variasi Filter',
        'is_active' => true,
    ]);

    ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Variasi Nonaktif Murah',
        'price' => 10000,
        'is_active' => false,
    ]);
    ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Variasi Aktif Resmi',
        'price' => 95000,
        'is_active' => true,
    ]);

    $this->get(route('products.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Index')
            ->has('products.data', 1)
            ->has('products.data.0.variations', 1)
            ->where('products.data.0.variations.0.name', 'Variasi Aktif Resmi')
        );
});

test('product show hides inactive variations from guests and members while content editor sees them flagged inactive and cart rejects them', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create([
        'category_id' => $category->id,
        'title' => 'MotoCare Pro',
        'slug' => 'motocare-pro-test',
        'is_active' => true,
    ]);

    $inactiveFirst = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Varian Nonaktif',
        'price' => 150000,
        'is_active' => false,
    ]);
    $activeSecond = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'name' => 'Varian Aktif',
        'price' => 95000,
        'is_active' => true,
    ]);

    $member = User::factory()->create(['role' => 'member']);
    $editor = User::factory()->create(['role' => 'content_editor']);

    // Guest sees only active variation
    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Show')
            ->has('product.variations', 1)
            ->where('product.variations.0.id', $activeSecond->id)
            ->where('product.variations.0.is_active', true)
        );

    // Regular member sees only active variation
    $this->actingAs($member)
        ->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Show')
            ->has('product.variations', 1)
            ->where('product.variations.0.id', $activeSecond->id)
        );

    // Content editor preview receives both with accurate is_active flags
    $this->actingAs($editor)
        ->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Show')
            ->has('product.variations', 2)
            ->where('product.variations.0.id', $inactiveFirst->id)
            ->where('product.variations.0.is_active', false)
            ->where('product.variations.1.id', $activeSecond->id)
            ->where('product.variations.1.is_active', true)
        );

    // Cart rejects adding inactive variation
    $this->post(route('cart.add'), [
        'product_id' => $product->id,
        'product_variation_id' => $inactiveFirst->id,
    ])
        ->assertRedirect()
        ->assertSessionHas('error', 'Varian produk yang dipilih sedang tidak aktif.');
});

test('bundle with deactivated product or missing active variation is hidden from homepage and bundles page', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $activeA = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $activeB = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $inactiveC = Product::factory()->create(['category_id' => $category->id, 'is_active' => false]);
    $noActiveVarD = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    ProductVariation::factory()->create(['product_id' => $activeA->id, 'price' => 50000, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $activeB->id, 'price' => 60000, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $inactiveC->id, 'price' => 40000, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $noActiveVarD->id, 'price' => 70000, 'is_active' => false]);

    $brokenByProduct = ProductBundle::create([
        'name' => 'Bundle Produk Nonaktif',
        'slug' => 'bundle-produk-nonaktif',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $brokenByProduct->products()->sync([$activeA->id, $activeB->id, $inactiveC->id]);

    $brokenByVariation = ProductBundle::create([
        'name' => 'Bundle Variasi Nonaktif',
        'slug' => 'bundle-variasi-nonaktif',
        'discount_percentage' => 20,
        'is_active' => true,
    ]);
    $brokenByVariation->products()->sync([$activeA->id, $noActiveVarD->id]);

    $validBundle = ProductBundle::create([
        'name' => 'Bundle Lengkap Aktif',
        'slug' => 'bundle-lengkap-aktif',
        'discount_percentage' => 25,
        'is_active' => true,
    ]);
    $validBundle->products()->sync([$activeA->id, $activeB->id]);

    expect($brokenByProduct->fresh()->isAvailable())->toBeFalse()
        ->and($brokenByVariation->fresh()->isAvailable())->toBeFalse()
        ->and($validBundle->fresh()->isAvailable())->toBeTrue();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('homeBundles', 1)
            ->where('homeBundles.0.slug', 'bundle-lengkap-aktif')
        );

    $this->get(route('bundles.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('bundles', 1)
            ->where('bundles.0.slug', 'bundle-lengkap-aktif')
        );
});

test('wishlist ids and sync only return active products', function () {
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create(['is_active' => true]);
    $activeProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $inactiveProduct = Product::factory()->create(['category_id' => $category->id, 'is_active' => false]);

    Wishlist::create(['user_id' => $member->id, 'product_id' => $activeProduct->id]);
    Wishlist::create(['user_id' => $member->id, 'product_id' => $inactiveProduct->id]);

    $this->actingAs($member)
        ->getJson(route('wishlist.ids'))
        ->assertOk()
        ->assertExactJson(['ids' => [$activeProduct->id]]);

    $this->actingAs($member)
        ->postJson(route('wishlist.sync'), ['ids' => [$activeProduct->id, $inactiveProduct->id]])
        ->assertOk()
        ->assertJson(['count' => 1]);
});

test('dead admin resource show routes are not registered', function () {
    expect(Route::has('admin.articles.show'))->toBeFalse()
        ->and(Route::has('admin.products.show'))->toBeFalse()
        ->and(Route::has('admin.categories.show'))->toBeFalse()
        ->and(Route::has('admin.members.show'))->toBeFalse();
});

test('google oauth user can open security settings, set first password without current_password, or delete via email confirmation', function () {
    config()->set('services.google.client_id', 'test-client-id');
    config()->set('services.google.client_secret', 'test-client-secret');

    $socialiteUser = Mockery::mock(SocialiteUser::class);
    $socialiteUser->user = ['email_verified' => true];
    $socialiteUser->shouldReceive('getId')->andReturn('google-uid-sec-1');
    $socialiteUser->shouldReceive('getEmail')->andReturn('google.user@gmail.com');
    $socialiteUser->shouldReceive('getName')->andReturn('Google User');

    Socialite::shouldReceive('driver->user')->once()->andReturn($socialiteUser);

    $this->get(route('auth.google.callback'))
        ->assertRedirect(route('dashboard'));

    $user = User::where('email', 'google.user@gmail.com')->firstOrFail();
    expect($user->has_password)->toBeFalse();

    // Can access /settings/security without RequirePassword redirect
    $this->actingAs($user)
        ->get(route('security.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('settings/security')
            ->where('hasPassword', false)
        );

    // Can set first password without current_password
    $this->actingAs($user)
        ->from(route('security.edit'))
        ->put(route('user-password.update'), [
            'password' => 'MyNewPass123!',
            'password_confirmation' => 'MyNewPass123!',
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('security.edit'));

    $user->refresh();
    expect($user->has_password)->toBeTrue()
        ->and(Hash::check('MyNewPass123!', $user->password))->toBeTrue();

    // Another Google user without password deletes account via confirm_email
    $googleMemberToDelete = User::factory()->create([
        'role' => 'member',
        'email' => 'delete.google@gmail.com',
        'has_password' => false,
    ]);

    $this->flushSession()
        ->actingAs($googleMemberToDelete)
        ->from(route('profile.edit'))
        ->delete(route('profile.destroy'), ['confirm_email' => 'wrong@gmail.com'])
        ->assertSessionHasErrors('confirm_email');

    expect($googleMemberToDelete->fresh())->not->toBeNull();

    $this->actingAs($googleMemberToDelete)
        ->delete(route('profile.destroy'), ['confirm_email' => 'delete.google@gmail.com'])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('home'));

    expect($googleMemberToDelete->fresh())->toBeNull();
});
