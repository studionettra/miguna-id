<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Hash;

use function Pest\Laravel\seed;

test('seeds default site settings, verified admin and member accounts, and four core categories without dummy products', function () {
    seed(DatabaseSeeder::class);

    expect(SiteSetting::get('site_name'))->toBe('Miguna')
        ->and(SiteSetting::get('support_email'))->toBe('support@miguna.id')
        ->and(SiteSetting::get('contact_phone'))->toBe('081234567890');

    $admin = User::where('email', 'admin@miguna.id')->first();
    $member = User::where('email', 'member@miguna.id')->first();

    expect(User::count())->toBe(2)
        ->and($admin)->not->toBeNull()
        ->and($admin->name)->toBe('Admin Miguna')
        ->and($admin->role)->toBe('admin')
        ->and($admin->email_verified_at)->not->toBeNull()
        ->and(Hash::check('password', $admin->password))->toBeTrue()
        ->and($member)->not->toBeNull()
        ->and($member->name)->toBe('Member Test')
        ->and($member->role)->toBe('member')
        ->and($member->email_verified_at)->not->toBeNull()
        ->and(Hash::check('password', $member->password))->toBeTrue();

    $categories = Category::orderBy('slug')->get();

    expect($categories)->toHaveCount(4)
        ->and($categories->pluck('slug')->all())->toBe([
            'canva',
            'google-sheet',
            'web-app',
            'worksheet-anak',
        ])
        ->and($categories->pluck('name')->all())->toBe([
            'Canva',
            'Google Sheet',
            'Web App',
            'Worksheet Anak',
        ])
        ->and($categories->every(fn (Category $category): bool => (bool) $category->is_active && filled($category->description)))->toBeTrue();

    expect(Category::whereIn('slug', ['template-ui', 'plugins'])->exists())->toBeFalse()
        ->and(Product::count())->toBe(0)
        ->and(ProductVariation::count())->toBe(0);
});

test('database seeder is idempotent and preserves customized existing accounts', function () {
    seed(DatabaseSeeder::class);

    $admin = User::where('email', 'admin@miguna.id')->firstOrFail();
    $admin->update([
        'name' => 'Admin Produksi',
        'password' => 'custom-secret-password',
    ]);

    seed(DatabaseSeeder::class);

    $admin->refresh();

    expect(User::count())->toBe(2)
        ->and(Category::count())->toBe(4)
        ->and(Product::count())->toBe(0)
        ->and($admin->name)->toBe('Admin Produksi')
        ->and(Hash::check('custom-secret-password', $admin->password))->toBeTrue();
});
