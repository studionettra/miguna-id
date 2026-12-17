<?php

use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\User;
use App\Services\GoogleDrivePermissionService;
use Illuminate\Support\Facades\Queue;

test('admin can update and delete a member account', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member', 'name' => 'Member Lama']);

    $this->actingAs($admin)
        ->get(route('admin.members.edit', $member))
        ->assertOk();

    $this->actingAs($admin)
        ->put(route('admin.members.update', $member), [
            'name' => 'Member Baru',
            'email' => $member->email,
        ])
        ->assertRedirect(route('admin.members.index'));

    expect($member->fresh()->name)->toBe('Member Baru');

    $this->actingAs($admin)
        ->delete(route('admin.members.destroy', $member))
        ->assertRedirect(route('admin.members.index'));

    $this->assertModelMissing($member);
});

test('admin cannot edit, update, or delete an admin user through member routes', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $otherAdmin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('admin.members.edit', $otherAdmin))
        ->assertNotFound();

    $this->actingAs($admin)
        ->put(route('admin.members.update', $otherAdmin), [
            'name' => 'Hacked Name',
            'email' => $otherAdmin->email,
        ])
        ->assertNotFound();

    $this->actingAs($admin)
        ->delete(route('admin.members.destroy', $otherAdmin))
        ->assertRedirect()
        ->assertSessionHas('error');

    expect(User::find($otherAdmin->id))->not->toBeNull();
});

test('admin can grant, reset downloads, and toggle member entitlements', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);

    $this->actingAs($admin)
        ->post(route('admin.members.entitlements.store', $member), [
            'product_id' => $product->id,
            'product_variation_id' => $variation->id,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $entitlement = Entitlement::where('user_id', $member->id)
        ->where('product_id', $product->id)
        ->where('product_variation_id', $variation->id)
        ->firstOrFail();

    $entitlement->update(['download_count' => 5]);

    $this->actingAs($admin)
        ->post(route('admin.entitlements.reset-downloads', $entitlement))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($entitlement->fresh()->download_count)->toBe(0);

    $this->actingAs($admin)
        ->patch(route('admin.entitlements.toggle', $entitlement))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($entitlement->fresh()->revoked_at)->not->toBeNull();

    $this->actingAs($admin)
        ->patch(route('admin.entitlements.toggle', $entitlement))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($entitlement->fresh()->revoked_at)->toBeNull();
});

test('admin manual entitlement grant issues license and schedules drive access per entitlement', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member', 'email' => 'member@example.com']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'platform_type' => 'gdrive',
        'access_strategy' => 'gdrive_restricted',
        'requires_license_key' => true,
        'max_activations' => 3,
        'file_url' => 'https://drive.google.com/drive/folders/1ManualDriveFolder',
    ]);

    $this->actingAs($admin)
        ->post(route('admin.members.entitlements.store', $member), [
            'product_id' => $product->id,
            'product_variation_id' => $variation->id,
            'google_email' => '  Manual.Gmail@Gmail.COM ',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $entitlement = Entitlement::where('user_id', $member->id)
        ->where('product_id', $product->id)
        ->firstOrFail();

    $license = License::where('entitlement_id', $entitlement->id)->first();

    expect($entitlement->drive_access_email)->toBe('manual.gmail@gmail.com')
        ->and($license)->not->toBeNull()
        ->and($license->order_id)->toBeNull()
        ->and($license->max_activations)->toBe(3);

    Queue::assertPushed(GrantGoogleDriveAccessJob::class, function (GrantGoogleDriveAccessJob $job) use ($entitlement): bool {
        return $job->entitlementId === $entitlement->id && $job->orderId === null;
    });
});

test('revoking entitlement preserves drive_permission_id on failure and clears it after successful revoke job', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'platform_type' => 'gdrive',
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/drive/folders/1RevokeTestFolder',
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'drive_permission_id' => 'perm-keep-until-done',
        'drive_access_email' => 'member@gmail.com',
        'drive_granted_at' => now()->subDay(),
        'granted_at' => now()->subDay(),
    ]);

    Queue::fake();

    $this->actingAs($admin)
        ->patch(route('admin.entitlements.toggle', $entitlement))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($entitlement->fresh()->revoked_at)->not->toBeNull()
        ->and($entitlement->fresh()->drive_permission_id)->toBe('perm-keep-until-done');

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, function (RevokeGoogleDriveAccessJob $job) use ($entitlement): bool {
        return $job->permissionId === 'perm-keep-until-done' && $job->entitlementId === $entitlement->id;
    });

    $mockDrive = Mockery::mock(GoogleDrivePermissionService::class);
    $mockDrive->shouldReceive('revokeAccess')
        ->once()
        ->with('https://drive.google.com/drive/folders/1RevokeTestFolder', 'perm-keep-until-done')
        ->andReturn(true);

    (new RevokeGoogleDriveAccessJob(
        'https://drive.google.com/drive/folders/1RevokeTestFolder',
        'perm-keep-until-done',
        $entitlement->id
    ))->handle($mockDrive);

    expect($entitlement->fresh()->drive_permission_id)->toBeNull()
        ->and($entitlement->fresh()->drive_granted_at)->toBeNull();
});

test('admin can search members and manage member phone number', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->post(route('admin.members.store'), [
            'name' => 'Rina Kartika',
            'email' => 'rina@example.com',
            'phone' => '081234567890',
            'password' => 'Password123!',
        ])
        ->assertRedirect(route('admin.members.index'));

    $member = User::where('email', 'rina@example.com')->firstOrFail();
    expect($member->phone)->toBe('081234567890');

    User::factory()->create(['role' => 'member', 'name' => 'Budi Lain', 'email' => 'budi@example.com']);

    $this->actingAs($admin)
        ->get(route('admin.members.index', ['search' => '0812345']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Members/Index')
            ->has('members.data', 1)
            ->where('members.data.0.email', 'rina@example.com')
        );

    $this->actingAs($admin)
        ->put(route('admin.members.update', $member), [
            'name' => 'Rina Kartika',
            'email' => 'rina@example.com',
            'phone' => '089876543210',
        ])
        ->assertRedirect(route('admin.members.index'));

    expect($member->fresh()->phone)->toBe('089876543210');
});
