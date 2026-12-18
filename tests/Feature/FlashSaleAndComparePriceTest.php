<?php

use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('admin can save compare_at_price on product variations and rejects compare_at_price lower than price', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Template Kasir UMKM',
        'category_id' => $category->id,
        'description' => 'Deskripsi produk',
        'cover_image' => UploadedFile::fake()->image('cover.png'),
        'variations' => [
            [
                'name' => 'Lisensi Personal',
                'price' => 150000,
                'compare_at_price' => 100000,
                'file_url' => 'https://drive.google.com/file/d/123456/view',
            ],
        ],
    ])->assertSessionHasErrors('variations.0.compare_at_price');

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Template Kasir UMKM',
        'category_id' => $category->id,
        'description' => 'Deskripsi produk',
        'cover_image' => UploadedFile::fake()->image('cover.png'),
        'variations' => [
            [
                'name' => 'Lisensi Personal',
                'price' => 150000,
                'compare_at_price' => 250000,
                'file_url' => 'https://drive.google.com/file/d/123456/view',
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::with('variations')->where('title', 'Template Kasir UMKM')->firstOrFail();

    expect($product->variations->first()->compare_at_price)->toBe(250000.0);
});

test('admin settings shares flash_sale_auto_apply and validates flash sale coupon status', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    Coupon::create([
        'code' => 'HEMAT30',
        'discount_type' => 'percentage',
        'discount_amount' => 30,
        'max_uses' => 50,
        'used_count' => 10,
        'is_active' => true,
        'valid_from' => now()->subDay(),
        'valid_until' => now()->addDays(5),
    ]);

    $this->actingAs($admin)->post(route('admin.settings.update'), [
        'site_name' => 'Miguna',
        'support_email' => 'support@miguna.id',
        'flash_sale_active' => true,
        'flash_sale_title' => 'Flash Sale Akhir Bulan',
        'flash_sale_ends_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
        'flash_sale_discount_percentage' => 30,
        'flash_sale_coupon_code' => 'hemat30',
        'flash_sale_auto_apply' => true,
    ])->assertRedirect();

    expect(SiteSetting::get('flash_sale_auto_apply'))->toBe('1');

    $this->actingAs($admin)->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('settings.flash_sale_auto_apply', true)
            ->where('settings.flash_sale_coupon_status.exists', true)
            ->where('settings.flash_sale_coupon_status.is_valid', true)
            ->where('settings.flash_sale_coupon_status.remaining_uses', 40)
        );

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('site_settings.flash_sale.auto_apply', true)
            ->where('site_settings.flash_sale.coupon_code', 'HEMAT30')
        );
});
