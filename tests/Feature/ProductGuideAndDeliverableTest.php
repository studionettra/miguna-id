<?php

use App\Jobs\SendProductUpdateNotification;
use App\Mail\ProductUpdatedEmail;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductGuide;
use App\Models\ProductUpdate;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\User;
use App\Services\OrderFulfillmentService;
use Database\Seeders\MotoCareGuideSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can create, duplicate, preview, sanitize, and protect in-use product guides', function () {
    Storage::fake('local');

    $admin = User::factory()->create(['role' => 'admin']);

    $uploadResponse = $this->actingAs($admin)->post(route('admin.guides.upload-image'), [
        'file' => UploadedFile::fake()->image('step.png', 800, 600),
    ]);

    $uploadResponse->assertCreated()
        ->assertJsonStructure(['path', 'url']);

    $imagePath = (string) $uploadResponse->json('path');
    expect($imagePath)->toStartWith('guide-media/')
        ->and(Storage::disk('local')->exists($imagePath))->toBeTrue();

    $createResponse = $this->actingAs($admin)->post(route('admin.guides.store'), [
        'title' => 'Panduan Uji Aman',
        'slug' => 'panduan-uji-aman',
        'subtitle' => 'Langkah cepat untuk {product_title}',
        'scope' => 'product',
        'estimated_minutes' => 4,
        'version_label' => 'v1.0',
        'is_published' => true,
        'intro_html' => '<p>Halo <strong>pembeli</strong></p><script>alert(1)</script>',
        'requirements' => ['Akun Google'],
        'comparison_blocks' => [],
        'steps' => [
            [
                'id' => 'step-1',
                'title' => 'Langkah Pertama',
                'body_html' => '<p>Klik salin</p><img src=x onerror=alert(2)>',
                'image_path' => $imagePath,
                'image_alt' => 'Tampilan langkah',
                'code_blocks' => [],
                'key_values' => [],
                'callouts' => [],
            ],
        ],
        'faqs' => [],
    ]);

    $createResponse->assertRedirect(route('admin.guides.index'));

    $guide = ProductGuide::query()->where('slug', 'panduan-uji-aman')->firstOrFail();
    expect($guide->intro_html)->not->toContain('<script>')
        ->and($guide->intro_html)->toContain('<strong>pembeli</strong>')
        ->and($guide->steps[0]['body_html'])->not->toContain('onerror');

    $previewResponse = $this->actingAs($admin)->get(route('admin.guides.preview', $guide));
    $previewResponse->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
        ->assertInertia(fn (Assert $page) => $page
            ->component('Guides/Show')
            ->where('isPreview', true)
            ->where('guide.title', 'Panduan Uji Aman')
        );

    $this->actingAs($admin)->post(route('admin.guides.duplicate', $guide))
        ->assertRedirect();

    expect(ProductGuide::query()->count())->toBe(2);

    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    ProductVariationDeliverable::factory()->guide($guide)->create([
        'product_variation_id' => $variation->id,
    ]);

    $this->actingAs($admin)->delete(route('admin.guides.destroy', $guide))
        ->assertRedirect()
        ->assertSessionHas('error');

    expect(ProductGuide::query()->whereKey($guide->id)->exists())->toBeTrue();
});

test('member authorization enforces per-variation isolation and escapes dynamic placeholders', function () {
    Storage::fake('local');
    Storage::disk('local')->put('guide-media/secret.png', 'fake-png-bytes');

    $product = Product::factory()->create([
        'title' => '<script>alert("xss")</script>MotoCare',
    ]);
    $varA = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Instal Mandiri']);
    $varB = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Dengan Panduan']);

    $guideB = ProductGuide::factory()->create([
        'title' => 'Panduan Khusus B',
        'slug' => 'panduan-khusus-b',
        'intro_html' => '<p>Selamat datang {buyer_name} di {product_title}</p>',
        'steps' => [
            [
                'id' => 's1',
                'title' => 'Langkah 1',
                'body_html' => '<p>Isi langkah</p>',
                'image_path' => 'guide-media/secret.png',
                'image_alt' => 'Screenshot',
                'code_blocks' => [],
                'key_values' => [],
                'callouts' => [],
            ],
        ],
    ]);

    $deliverableB = ProductVariationDeliverable::factory()->guide($guideB)->create([
        'product_variation_id' => $varB->id,
    ]);

    $buyerA = User::factory()->create(['name' => '<b>A</b>']);
    $buyerB = User::factory()->create(['name' => '<b>B</b>']);

    $orderA = Order::factory()->create(['user_id' => $buyerA->id, 'status' => 'paid']);
    $orderB = Order::factory()->create(['user_id' => $buyerB->id, 'status' => 'paid']);

    $entA = Entitlement::create([
        'user_id' => $buyerA->id,
        'order_id' => $orderA->id,
        'product_id' => $product->id,
        'product_variation_id' => $varA->id,
        'granted_at' => now(),
    ]);

    $entB = Entitlement::create([
        'user_id' => $buyerB->id,
        'order_id' => $orderB->id,
        'product_id' => $product->id,
        'product_variation_id' => $varB->id,
        'granted_at' => now(),
    ]);

    $this->actingAs($buyerA)
        ->get(route('member.products.guides.show', ['id' => $entA->id, 'guide' => $guideB->slug]))
        ->assertForbidden();

    $this->actingAs($buyerA)
        ->get(route('member.products.guides.media', ['id' => $entA->id, 'guide' => $guideB->slug, 'path' => 'guide-media/secret.png']))
        ->assertForbidden();

    $this->actingAs($buyerA)
        ->get(route('member.products.deliverables.access', ['id' => $entA->id, 'deliverable' => $deliverableB->id]))
        ->assertForbidden();

    $okGuide = $this->actingAs($buyerB)
        ->get(route('member.products.guides.show', ['id' => $entB->id, 'guide' => $guideB->slug]));

    $okGuide->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
        ->assertInertia(fn (Assert $page) => $page
            ->component('Guides/Show')
            ->where('guide.intro_html', fn (string $html): bool => ! str_contains($html, '<script>') && str_contains($html, '&lt;script&gt;') && str_contains($html, '&lt;b&gt;B&lt;/b&gt;'))
        );

    expect((string) $okGuide->headers->get('Cache-Control'))
        ->toContain('private')
        ->toContain('no-store');

    $this->actingAs($buyerB)
        ->get(route('member.products.guides.media', ['id' => $entB->id, 'guide' => $guideB->slug, 'path' => 'guide-media/secret.png']))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $entB->update(['revoked_at' => now()]);

    $this->actingAs($buyerB)
        ->get(route('member.products.guides.show', ['id' => $entB->id, 'guide' => $guideB->slug]))
        ->assertNotFound();
});

test('guest guide access requires valid token within 24 hours and private file streams safely', function () {
    Storage::fake('local');
    Storage::disk('local')->put('deliverables/bonus.txt', 'hello private');

    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id]);
    $guide = ProductGuide::factory()->create(['slug' => 'panduan-tamu']);
    ProductVariationDeliverable::factory()->guide($guide)->create([
        'product_variation_id' => $variation->id,
    ]);
    $privateFile = ProductVariationDeliverable::factory()->create([
        'product_variation_id' => $variation->id,
        'type' => ProductVariationDeliverable::TYPE_PRIVATE_FILE,
        'label' => 'Unduh Bonus',
        'target_url' => null,
        'file_path' => 'deliverables/bonus.txt',
        'file_original_name' => 'bonus.txt',
        'file_size_bytes' => strlen('hello private'),
    ]);

    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'paid_at' => now()->subHours(2),
        'access_token' => 'valid-guest-token-123456',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    $this->get(route('guest.guides.show', ['order' => $order->id, 'item' => $item->id, 'guide' => $guide->slug, 'token' => 'wrong']))
        ->assertForbidden();

    $this->get(route('guest.guides.show', ['order' => $order->id, 'item' => $item->id, 'guide' => $guide->slug, 'token' => $order->access_token]))
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

    $this->get(route('guest.deliverables.access', ['order' => $order->id, 'item' => $item->id, 'deliverable' => $privateFile->id, 'token' => $order->access_token]))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $order->update(['paid_at' => now()->subHours(25)]);

    $this->get(route('guest.guides.show', ['order' => $order->id, 'item' => $item->id, 'guide' => $guide->slug, 'token' => $order->access_token]))
        ->assertForbidden();
});

test('gsheet allows gdrive_restricted strategy only for google urls and public show hides sensitive fields', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create();

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Sheet Invalid URL',
        'category_id' => $category->id,
        'description' => '<p>Deskripsi</p>',
        'cover_image' => UploadedFile::fake()->image('cover1.jpg'),
        'variations' => [
            [
                'name' => 'V1',
                'price' => 50000,
                'delivery_type' => 'url',
                'platform_type' => 'gsheet',
                'access_strategy' => 'gdrive_restricted',
                'file_url' => 'https://example.com/not-google',
            ],
        ],
    ])->assertSessionHasErrors(['variations.0.file_url']);

    $this->actingAs($admin)->post(route('admin.products.store'), [
        'title' => 'Sheet Restricted Valid',
        'category_id' => $category->id,
        'description' => '<p>Deskripsi</p>',
        'cover_image' => UploadedFile::fake()->image('cover2.jpg'),
        'variations' => [
            [
                'name' => 'Dengan Panduan',
                'price' => 75000,
                'delivery_type' => 'url',
                'platform_type' => 'gsheet',
                'access_strategy' => 'gdrive_restricted',
                'file_url' => 'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/copy',
                'summary' => 'Template + Panduan Setup',
                'features' => ['Akses template MotoCare', 'Panduan aktivasi native'],
            ],
        ],
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::query()->where('title', 'Sheet Restricted Valid')->firstOrFail();
    $variation = $product->variations()->firstOrFail();
    ProductVariationDeliverable::factory()->create([
        'product_variation_id' => $variation->id,
        'type' => 'url',
        'target_url' => 'https://secret.example.com/hidden',
    ]);

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Products/Show')
            ->where('product.variations.0.summary', 'Template + Panduan Setup')
            ->where('product.variations.0.features', ['Akses template MotoCare', 'Panduan aktivasi native'])
            ->missing('product.variations.0.file_url')
            ->missing('product.variations.0.deliverables')
        );
});

test('product update filtered by variation only notifies and displays to matching variation owners', function () {
    Mail::fake();

    $product = Product::factory()->create();
    $varA = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Mandiri']);
    $varB = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Custom URL']);

    $userA = User::factory()->create();
    $userB = User::factory()->create();

    $orderA = Order::factory()->create(['user_id' => $userA->id, 'status' => 'paid']);
    $orderB = Order::factory()->create(['user_id' => $userB->id, 'status' => 'paid']);

    $entA = Entitlement::create([
        'user_id' => $userA->id,
        'order_id' => $orderA->id,
        'product_id' => $product->id,
        'product_variation_id' => $varA->id,
        'granted_at' => now(),
    ]);
    $entB = Entitlement::create([
        'user_id' => $userB->id,
        'order_id' => $orderB->id,
        'product_id' => $product->id,
        'product_variation_id' => $varB->id,
        'granted_at' => now(),
    ]);

    $update = ProductUpdate::query()->create([
        'product_id' => $product->id,
        'product_variation_id' => $varB->id,
        'version' => '2.0.0-custom',
        'changelog' => 'Khusus pembeli varian Custom URL',
        'notify_users' => true,
        'published_at' => now()->subMinute(),
    ]);

    (new SendProductUpdateNotification($update))->handle();

    Mail::assertQueued(ProductUpdatedEmail::class, fn (ProductUpdatedEmail $mail): bool => $mail->hasTo($userB->email));
    Mail::assertNotQueued(ProductUpdatedEmail::class, fn (ProductUpdatedEmail $mail): bool => $mail->hasTo($userA->email));

    $this->actingAs($userA)
        ->get(route('member.products.show', $entA->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('product.updates', [])
        );

    $this->actingAs($userB)
        ->get(route('member.products.show', $entB->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('product.updates', 1)
        );
});

test('order fulfillment auto-sets awaiting_schedule for booking items and admin can update status', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $buyer = User::factory()->create();
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create(['product_id' => $product->id, 'name' => 'Dibantu Deploy']);

    ProductVariationDeliverable::factory()->booking()->create([
        'product_variation_id' => $variation->id,
    ]);

    $order = Order::factory()->create([
        'user_id' => $buyer->id,
        'status' => 'pending',
        'payment_method' => 'DOKU_QRIS',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
    ]);

    app(OrderFulfillmentService::class)->markAsPaid($order->fresh());

    $item->refresh();
    expect($item->fulfillment_status)->toBe('awaiting_schedule');

    $this->actingAs($admin)->patch(
        route('admin.orders.items.fulfillment', ['order' => $order->id, 'item' => $item->id]),
        [
            'fulfillment_status' => 'scheduled',
            'fulfillment_scheduled_at' => '2026-12-31T08:00:00Z',
            'fulfillment_meeting_url' => 'https://meet.google.com/abc-defg-hij',
            'fulfillment_notes' => 'Siapkan akun Google Anda tanpa membagikan kata sandi.',
        ]
    )->assertRedirect()->assertSessionHas('success');

    $item->refresh();
    expect($item->fulfillment_status)->toBe('scheduled')
        ->and($item->fulfillment_meeting_url)->toBe('https://meet.google.com/abc-defg-hij');
});

test('motocare guide seeder is idempotent and seeds both guides', function () {
    $this->seed(MotoCareGuideSeeder::class);
    $this->seed(MotoCareGuideSeeder::class);

    expect(ProductGuide::query()->count())->toBe(2)
        ->and(ProductGuide::query()->where('slug', 'panduan-aktivasi-motocare-pro')->exists())->toBeTrue()
        ->and(ProductGuide::query()->where('slug', 'panduan-custom-url-google-sites')->exists())->toBeTrue();
});
