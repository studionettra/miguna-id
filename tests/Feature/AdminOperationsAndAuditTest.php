<?php

use App\Jobs\GrantGoogleDriveAccessJob;
use App\Jobs\RevokeGoogleDriveAccessJob;
use App\Mail\AdminAlertMail;
use App\Models\AdminAlert;
use App\Models\AdminAuditLog;
use App\Models\Category;
use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

test('admin sensitive actions write structured audit logs and dashboard shows unresolved alerts', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $category = Category::factory()->create();
    $product = Product::factory()->create(['category_id' => $category->id]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'price' => 100000,
        'requires_license_key' => true,
        'max_activations' => 2,
    ]);

    $order = Order::factory()->create([
        'user_id' => $member->id,
        'status' => 'pending',
        'total_amount' => 100000,
        'subtotal' => 100000,
    ]);
    OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'price' => 100000,
    ]);

    Mail::fake();
    Queue::fake();

    $this->actingAs($admin)
        ->post(route('admin.orders.mark-paid', $order))
        ->assertRedirect();

    expect(AdminAuditLog::where('action', 'order.mark_paid')->where('auditable_id', $order->id)->exists())->toBeTrue();

    $license = License::where('order_id', $order->id)->firstOrFail();
    $license->update(['bound_instances' => ['sheet-1']]);

    $this->actingAs($admin)
        ->post(route('admin.licenses.reset-activations', $license))
        ->assertRedirect();

    expect(AdminAuditLog::where('action', 'license.reset_activations')->where('auditable_id', $license->id)->exists())->toBeTrue();

    $alert = AdminAlert::create([
        'type' => 'drive_grant_failed',
        'severity' => 'critical',
        'title' => 'Test Alert',
        'message' => 'Drive error',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('operationalAlerts.unresolved_alerts', 1)
        );

    $this->actingAs($admin)
        ->post(route('admin.operations.alerts.resolve', $alert))
        ->assertRedirect();

    expect($alert->fresh()->resolved_at)->not->toBeNull()
        ->and(AdminAuditLog::where('action', 'alert.resolve')->exists())->toBeTrue();
});

test('failed drive job and ip anomaly create proactive admin alerts and email support_email', function () {
    Mail::fake();
    SiteSetting::set('support_email', 'ops@miguna.test');

    (new GrantGoogleDriveAccessJob(orderId: 999))->failed(new RuntimeException('Drive timeout'));

    expect(AdminAlert::where('type', 'drive_grant_failed')->where('severity', 'critical')->exists())->toBeTrue();
    Mail::assertQueued(AdminAlertMail::class, fn ($mail) => $mail->hasTo('ops@miguna.test'));

    Config::set('services.security.suspicious_ip_threshold', 2);

    $user = User::factory()->create();
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/resource',
    ]);
    $entitlement = Entitlement::create([
        'user_id' => $user->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.11'])
        ->actingAs($user)
        ->get(route('member.products.download', $entitlement->id))
        ->assertRedirect('https://example.com/resource');

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.12'])
        ->actingAs($user)
        ->get(route('member.products.download', $entitlement->id))
        ->assertRedirect('https://example.com/resource');

    expect(AdminAlert::where('type', 'ip_anomaly')->where('severity', 'critical')->exists())->toBeTrue();
});

test('admin can view and manage failed jobs on operations page', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $uuid = (string) Str::uuid();

    DB::table('failed_jobs')->insert([
        'uuid' => $uuid,
        'connection' => 'database',
        'queue' => 'default',
        'payload' => json_encode(['displayName' => 'App\\Jobs\\GrantGoogleDriveAccessJob']),
        'exception' => 'Exception: Sample failure',
        'failed_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.operations.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/AuditLogs/Index')
            ->has('failedJobs', 1)
            ->where('summary.failed_jobs', 1)
        );

    $this->actingAs($admin)
        ->delete(route('admin.operations.failed-jobs.forget', $uuid))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(DB::table('failed_jobs')->where('uuid', $uuid)->exists())->toBeFalse();
});

test('admin can update order google_email and reschedule drive permission grant', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $product = Product::factory()->create();
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'platform_type' => 'gdrive',
        'access_strategy' => 'gdrive_restricted',
        'file_url' => 'https://drive.google.com/drive/folders/abc123',
    ]);

    $order = Order::factory()->create([
        'user_id' => null,
        'status' => 'paid',
        'customer_email' => 'buyer@example.com',
        'google_email' => 'old@gmail.com',
    ]);
    $item = OrderItem::factory()->create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'drive_permission_id' => 'perm-old-1',
        'drive_access_email' => 'old@gmail.com',
        'drive_granted_at' => now(),
    ]);

    $this->actingAs($admin)
        ->patch(route('admin.orders.google-email', $order), [
            'google_email' => 'Baru.User@Gmail.com',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($order->fresh()->google_email)->toBe('baru.user@gmail.com')
        ->and($item->fresh()->drive_access_email)->toBe('baru.user@gmail.com')
        ->and($item->fresh()->drive_permission_id)->toBeNull();

    Queue::assertPushed(RevokeGoogleDriveAccessJob::class, fn ($job) => $job->permissionId === 'perm-old-1');
    Queue::assertPushed(GrantGoogleDriveAccessJob::class, fn ($job) => $job->orderId === $order->id);
    expect(AdminAuditLog::where('action', 'order.update_google_email')->where('auditable_id', $order->id)->exists())->toBeTrue();
});

test('operations page presents audit logs, alerts, and failed jobs with human-readable Indonesian labels', function () {
    $admin = User::factory()->create(['role' => 'admin', 'name' => 'Admin Miguna']);

    AdminAuditLog::create([
        'admin_id' => $admin->id,
        'action' => 'home_content.updated',
        'description' => 'Memperbarui bagian konten beranda: hero',
        'metadata' => ['section' => 'hero', 'key' => 'home_hero'],
        'ip_address' => '127.0.0.1',
        'created_at' => now()->subMinute(),
    ]);

    AdminAuditLog::create([
        'admin_id' => $admin->id,
        'action' => 'order.sync_status',
        'description' => 'Menyinkronkan status pesanan #ORD-1001 dari pending menjadi paid.',
        'metadata' => [
            'order_number' => 'ORD-1001',
            'previous_status' => 'pending',
            'current_status' => 'paid',
        ],
        'ip_address' => '203.0.113.10',
        'created_at' => now(),
    ]);

    AdminAlert::create([
        'type' => 'drive_grant_failed',
        'severity' => 'critical',
        'title' => 'Pemberian Akses Google Drive Gagal',
        'message' => 'Akses Drive gagal diberikan.',
        'context' => [
            'order_id' => 42,
            'order_number' => 'ORD-1001',
            'error' => 'Timeout',
        ],
    ]);

    DB::table('failed_jobs')->insert([
        'uuid' => (string) Str::uuid(),
        'connection' => 'database',
        'queue' => 'default',
        'payload' => json_encode(['displayName' => 'App\\Jobs\\GrantGoogleDriveAccessJob']),
        'exception' => "RuntimeException: Drive timeout in /var/www/app/Jobs/GrantGoogleDriveAccessJob.php:42\nStack trace:\n#0 ...",
        'failed_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.operations.index', ['tab' => 'audit']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/AuditLogs/Index')
            ->where('auditLogs.data.0.action_label', 'Sinkron Status Pesanan')
            ->where('auditLogs.data.0.action_category', 'Pesanan')
            ->where('auditLogs.data.0.description', 'Menyinkronkan status pesanan #ORD-1001 dari Menunggu menjadi Lunas.')
            ->where('auditLogs.data.0.ip_label', '203.0.113.10')
            ->where('auditLogs.data.1.action_label', 'Ubah Konten Beranda')
            ->where('auditLogs.data.1.action_category', 'Konten Beranda')
            ->where('auditLogs.data.1.description', 'Memperbarui konten beranda bagian Hero & Mockup.')
            ->where('auditLogs.data.1.ip_label', 'Lokal (127.0.0.1)')
            ->where('actionOptions.0.value', 'home_content.updated')
            ->where('actionOptions.0.label', 'Ubah Konten Beranda')
            ->where('alerts.data.0.severity_label', 'Kritis')
            ->where('alerts.data.0.type_label', 'Akses Google Drive')
            ->where('alerts.data.0.context_items.0.label', 'Nomor Pesanan')
            ->where('alerts.data.0.context_items.0.value', 'ORD-1001')
            ->where('failedJobs.0.job_label', 'Pemberian Akses Google Drive')
            ->where('failedJobs.0.queue_label', 'Antrean Utama')
            ->where('failedJobs.0.error_summary', 'RuntimeException: Drive timeout')
        );

    $this->actingAs($admin)
        ->get(route('admin.operations.index', ['tab' => 'audit', 'search' => 'Ubah Konten Beranda']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('auditLogs.data', 1)
            ->where('auditLogs.data.0.action', 'home_content.updated')
        );
});

test('resetting download stats sets downloads_reset_at so older downloads do not immediately re-flag ip anomaly', function () {
    Config::set('services.security.suspicious_ip_threshold', 2);

    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create(['role' => 'member']);
    $product = Product::factory()->create(['is_active' => true]);
    $variation = ProductVariation::factory()->create([
        'product_id' => $product->id,
        'delivery_type' => 'url',
        'file_url' => 'https://example.com/file',
    ]);

    $entitlement = Entitlement::create([
        'user_id' => $member->id,
        'product_id' => $product->id,
        'product_variation_id' => $variation->id,
        'granted_at' => now(),
    ]);

    // Trigger IP anomaly with 2 distinct IPs
    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.1'])->actingAs($member)->get(route('member.products.download', $entitlement->id))->assertRedirect();
    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.2'])->actingAs($member)->get(route('member.products.download', $entitlement->id))->assertRedirect();

    expect($entitlement->fresh()->suspicious_flagged_at)->not->toBeNull();

    // Admin resets entitlement downloads
    $this->actingAs($admin)
        ->post(route('admin.entitlements.reset-downloads', $entitlement))
        ->assertRedirect();

    $entitlement->refresh();
    expect($entitlement->suspicious_flagged_at)->toBeNull()
        ->and($entitlement->downloads_reset_at)->not->toBeNull();

    // Single subsequent download within 24h should NOT re-flag using pre-reset IPs
    $this->travel(2)->seconds();
    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.3'])->actingAs($member)->get(route('member.products.download', $entitlement->id))->assertRedirect();

    expect($entitlement->fresh()->suspicious_flagged_at)->toBeNull();
});

test('operations page filters audit logs by date range', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    AdminAuditLog::create([
        'admin_id' => $admin->id,
        'action' => 'setting.update',
        'description' => 'Log lama',
        'created_at' => now()->subDays(10),
    ]);

    AdminAuditLog::create([
        'admin_id' => $admin->id,
        'action' => 'product.create',
        'description' => 'Log hari ini',
        'created_at' => now(),
    ]);

    $today = now()->toDateString();

    $this->actingAs($admin)
        ->get(route('admin.operations.index', [
            'tab' => 'audit',
            'start_date' => $today,
            'end_date' => $today,
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('auditLogs.data', 1)
            ->where('auditLogs.data.0.description', 'Log hari ini')
        );
});
