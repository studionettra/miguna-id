<?php

use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Admin\ArticleController;
use App\Http\Controllers\Admin\BookingController;
use App\Http\Controllers\Admin\BundleController;
use App\Http\Controllers\Admin\CampaignController;
use App\Http\Controllers\Admin\CatalogLookupController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\CouponController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\EditorUploadController;
use App\Http\Controllers\Admin\HomeContentController;
use App\Http\Controllers\Admin\LegalPageController;
use App\Http\Controllers\Admin\MemberController;
use App\Http\Controllers\Admin\OperationsController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\ProductGuideController;
use App\Http\Controllers\Admin\ProductQuestionController;
use App\Http\Controllers\Admin\ProductUpdateController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\ShareLinkController;
use App\Http\Controllers\Admin\StaffController;
use App\Http\Controllers\Admin\TicketController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin', 'verified', 'prevent.back'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])
        ->middleware('can:view-admin-dashboard')
        ->name('dashboard');
    Route::get('/analytics', [AnalyticsController::class, 'index'])
        ->middleware('can:view-admin-dashboard')
        ->name('analytics.index');
    Route::get('/lookups/products', [CatalogLookupController::class, 'products'])
        ->name('lookups.products');

    Route::middleware('can:manage-content')->group(function () {
        Route::resource('articles', ArticleController::class)->except(['show']);
        Route::resource('products', ProductController::class)->except(['show']);
        Route::patch('/products/{product}/toggle-featured', [ProductController::class, 'toggleFeatured'])->name('products.toggle-featured');
        Route::post('/products/{product}/order-bumps', [ProductController::class, 'storeOrderBump'])->name('products.order-bumps.store');
        Route::delete('/products/{product}/order-bumps/{bump}', [ProductController::class, 'destroyOrderBump'])->name('products.order-bumps.destroy');
        Route::resource('categories', CategoryController::class)->except(['show']);
        Route::resource('coupons', CouponController::class)->except(['show']);
        Route::resource('bundles', BundleController::class)->except(['show']);
        Route::resource('product-updates', ProductUpdateController::class)->except(['show']);
        Route::get('/guides/media', [ProductGuideController::class, 'media'])->name('guides.media');
        Route::post('/guides/upload-image', [ProductGuideController::class, 'uploadImage'])->name('guides.upload-image');
        Route::get('/guides/{guide}/preview', [ProductGuideController::class, 'preview'])->name('guides.preview');
        Route::post('/guides/{guide}/duplicate', [ProductGuideController::class, 'duplicate'])->name('guides.duplicate');
        Route::resource('guides', ProductGuideController::class)->except(['show']);
        Route::get('/campaigns', [CampaignController::class, 'index'])->name('campaigns.index');
        Route::get('/campaigns/create', [CampaignController::class, 'create'])->name('campaigns.create');
        Route::get('/campaigns/preview-count', [CampaignController::class, 'previewCount'])->name('campaigns.preview-count');
        Route::post('/campaigns', [CampaignController::class, 'store'])->name('campaigns.store');
        Route::get('/share-links', [ShareLinkController::class, 'index'])->name('share-links.index');
        Route::get('/share-links/create', [ShareLinkController::class, 'create'])->name('share-links.create');
        Route::get('/share-links/targets', [ShareLinkController::class, 'searchTargets'])->name('share-links.targets');
        Route::get('/share-links/duplicates', [ShareLinkController::class, 'checkDuplicates'])->name('share-links.duplicates');
        Route::post('/share-links', [ShareLinkController::class, 'store'])->name('share-links.store');
        Route::get('/share-links/{shareLink}/edit', [ShareLinkController::class, 'edit'])->name('share-links.edit');
        Route::put('/share-links/{shareLink}', [ShareLinkController::class, 'update'])->name('share-links.update');
        Route::patch('/share-links/{shareLink}/toggle', [ShareLinkController::class, 'toggle'])->name('share-links.toggle');
        Route::delete('/share-links/{shareLink}', [ShareLinkController::class, 'destroy'])->name('share-links.destroy');
        Route::get('/home-content', [HomeContentController::class, 'index'])->name('home-content.index');
        Route::put('/home-content/{section}', [HomeContentController::class, 'update'])->name('home-content.update');
        Route::post('/home-content/{section}/reset', [HomeContentController::class, 'reset'])->name('home-content.reset');
        Route::get('/legal-pages', [LegalPageController::class, 'index'])->name('legal-pages.index');
        Route::put('/legal-pages/{page}', [LegalPageController::class, 'update'])->name('legal-pages.update');
        Route::post('/legal-pages/{page}/reset', [LegalPageController::class, 'reset'])->name('legal-pages.reset');
        Route::post('/editor/uploads', [EditorUploadController::class, 'store'])->name('editor.upload');
    });

    Route::middleware('can:manage-members')->group(function () {
        Route::resource('members', MemberController::class)->except(['show']);
        Route::post('/members/{member}/entitlements', [MemberController::class, 'grantEntitlement'])->name('members.entitlements.store');
        Route::patch('/entitlements/{entitlement}/toggle', [MemberController::class, 'toggleEntitlement'])->name('entitlements.toggle');
        Route::post('/entitlements/{entitlement}/sync-drive-access', [MemberController::class, 'syncEntitlementDriveAccess'])->name('entitlements.sync-drive');
        Route::post('/entitlements/{entitlement}/reset-downloads', [MemberController::class, 'resetEntitlementDownloads'])->name('entitlements.reset-downloads');
        Route::patch('/licenses/{license}/toggle', [MemberController::class, 'toggleLicense'])->name('licenses.toggle');
        Route::post('/licenses/{license}/reset-activations', [MemberController::class, 'resetLicenseActivations'])->name('licenses.reset-activations');
    });

    Route::middleware('can:manage-finance')->group(function () {
        Route::get('/orders/export', [OrderController::class, 'export'])->name('orders.export');
        Route::post('/orders/{order}/mark-paid', [OrderController::class, 'markAsPaid'])->name('orders.mark-paid');
        Route::post('/orders/{order}/refund', [OrderController::class, 'refund'])->name('orders.refund');
    });

    Route::middleware('can:manage-orders')->group(function () {
        Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::get('/orders/{order}/invoice', [OrderController::class, 'downloadInvoice'])->name('orders.invoice');
        Route::post('/orders/{order}/sync-status', [OrderController::class, 'syncStatus'])->name('orders.sync');
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel'])->name('orders.cancel');
    });

    Route::middleware('can:manage-order-fulfillment')->group(function () {
        Route::post('/orders/{order}/sync-drive-access', [OrderController::class, 'syncDriveAccess'])->name('orders.sync-drive');
        Route::patch('/orders/{order}/google-email', [OrderController::class, 'updateGoogleEmail'])->name('orders.google-email');
        Route::post('/orders/{order}/resend-notification', [OrderController::class, 'resendNotification'])->name('orders.resend-notification');
        Route::post('/orders/{order}/resend-meta-capi', [OrderController::class, 'resendMetaCapi'])->name('orders.resend-meta-capi');
        Route::post('/orders/{order}/resend-ga4-purchase', [OrderController::class, 'resendGa4Purchase'])->name('orders.resend-ga4-purchase');
        Route::post('/orders/{order}/items/{item}/reset-downloads', [OrderController::class, 'resetItemDownloads'])->name('orders.items.reset-downloads');
        Route::patch('/orders/{order}/items/{item}/fulfillment', [OrderController::class, 'updateItemFulfillment'])->name('orders.items.fulfillment');
        Route::get('/bookings', [BookingController::class, 'index'])->name('bookings.index');
        Route::put('/bookings/rules', [BookingController::class, 'saveRules'])->name('bookings.rules.save');
        Route::patch('/bookings/settings', [BookingController::class, 'updateSettings'])->name('bookings.settings.update');
        Route::post('/bookings/blackouts', [BookingController::class, 'storeBlackout'])->name('bookings.blackouts.store');
        Route::delete('/bookings/blackouts/{blackout}', [BookingController::class, 'destroyBlackout'])->name('bookings.blackouts.destroy');
        Route::middleware('can:manage-settings')->group(function () {
            Route::get('/bookings/gcal/connect', [BookingController::class, 'gcalConnect'])->name('bookings.gcal.connect');
            Route::get('/bookings/gcal/callback', [BookingController::class, 'gcalCallback'])->name('bookings.gcal.callback');
            Route::patch('/bookings/gcal/settings', [BookingController::class, 'gcalUpdateSettings'])->name('bookings.gcal.settings');
            Route::post('/bookings/gcal/sync', [BookingController::class, 'gcalSyncNow'])->name('bookings.gcal.sync');
            Route::delete('/bookings/gcal/disconnect', [BookingController::class, 'gcalDisconnect'])->name('bookings.gcal.disconnect');
        });
    });

    Route::middleware('can:manage-tickets')->group(function () {
        Route::get('/tickets', [TicketController::class, 'index'])->name('tickets.index');
        Route::get('/tickets/{ticket}', [TicketController::class, 'show'])->name('tickets.show');
        Route::post('/tickets/{ticket}/reply', [TicketController::class, 'reply'])->name('tickets.reply');
        Route::patch('/tickets/{ticket}/status', [TicketController::class, 'updateStatus'])->name('tickets.status');
    });

    Route::middleware('can:manage-reviews')->group(function () {
        Route::get('/reviews', [ReviewController::class, 'index'])->name('reviews.index');
        Route::patch('/reviews/{review}/toggle', [ReviewController::class, 'toggleApproval'])->name('reviews.toggle');
        Route::patch('/reviews/{review}/reply', [ReviewController::class, 'reply'])->name('reviews.reply');
        Route::delete('/reviews/{review}', [ReviewController::class, 'destroy'])->name('reviews.destroy');
        Route::get('/questions', [ProductQuestionController::class, 'index'])->name('questions.index');
        Route::patch('/questions/{question}/answer', [ProductQuestionController::class, 'answer'])->name('questions.answer');
        Route::patch('/questions/{question}/toggle', [ProductQuestionController::class, 'togglePublish'])->name('questions.toggle');
        Route::delete('/questions/{question}', [ProductQuestionController::class, 'destroy'])->name('questions.destroy');
    });

    Route::middleware('can:manage-settings')->group(function () {
        Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
        Route::post('/settings', [SettingController::class, 'update'])->name('settings.update');
        Route::post('/settings/test-whatsapp', [SettingController::class, 'testWhatsApp'])->name('settings.test-whatsapp');
        Route::post('/settings/test-meta-capi', [SettingController::class, 'testMetaCapi'])->name('settings.test-meta-capi');
        Route::post('/settings/test-ga4', [SettingController::class, 'testGa4'])->name('settings.test-ga4');
        Route::get('/settings/google-insights/connect', [SettingController::class, 'connectGoogleInsights'])->name('settings.google-insights.connect');
        Route::get('/settings/google-insights/callback', [SettingController::class, 'callbackGoogleInsights'])->name('settings.google-insights.callback');
        Route::post('/settings/google-insights/sync', [SettingController::class, 'syncGoogleInsights'])->name('settings.google-insights.sync');
        Route::delete('/settings/google-insights/disconnect', [SettingController::class, 'disconnectGoogleInsights'])->name('settings.google-insights.disconnect');
        Route::post('/settings/maintenance/rotate-preview-token', [SettingController::class, 'rotateMaintenancePreviewToken'])
            ->name('settings.maintenance.rotate-preview-token');
        Route::get('/staff', [StaffController::class, 'index'])->name('staff.index');
        Route::middleware('password.confirm')->group(function () {
            Route::post('/staff', [StaffController::class, 'store'])->name('staff.store');
            Route::patch('/staff/{staff}', [StaffController::class, 'update'])->name('staff.update');
            Route::patch('/staff/{staff}/role', [StaffController::class, 'updateRole'])->name('staff.update-role');
            Route::delete('/staff/{staff}', [StaffController::class, 'destroy'])->name('staff.destroy');
        });
    });

    Route::middleware('can:manage-operations')->group(function () {
        Route::get('/operations', [OperationsController::class, 'index'])->name('operations.index');
        Route::post('/alerts/{alert}/resolve', [OperationsController::class, 'resolveAlert'])->name('operations.alerts.resolve');
        Route::post('/failed-jobs/retry-all', [OperationsController::class, 'retryAllFailedJobs'])->name('operations.failed-jobs.retry-all');
        Route::post('/failed-jobs/{uuid}/retry', [OperationsController::class, 'retryFailedJob'])->name('operations.failed-jobs.retry');
        Route::delete('/failed-jobs/{uuid}', [OperationsController::class, 'forgetFailedJob'])->name('operations.failed-jobs.forget');
    });
});
