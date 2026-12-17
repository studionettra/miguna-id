<?php

use App\Http\Controllers\Admin\ArticleController;
use App\Http\Controllers\Admin\BundleController;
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
use App\Http\Controllers\Admin\ProductUpdateController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\SettingController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin', 'verified', 'prevent.back'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::resource('articles', ArticleController::class);
    Route::resource('products', ProductController::class);
    Route::patch('/products/{product}/toggle-featured', [ProductController::class, 'toggleFeatured'])->name('products.toggle-featured');
    Route::resource('categories', CategoryController::class);
    Route::resource('members', MemberController::class);
    Route::post('/members/{member}/entitlements', [MemberController::class, 'grantEntitlement'])->name('members.entitlements.store');
    Route::patch('/entitlements/{entitlement}/toggle', [MemberController::class, 'toggleEntitlement'])->name('entitlements.toggle');
    Route::post('/entitlements/{entitlement}/sync-drive-access', [MemberController::class, 'syncEntitlementDriveAccess'])->name('entitlements.sync-drive');
    Route::post('/entitlements/{entitlement}/reset-downloads', [MemberController::class, 'resetEntitlementDownloads'])->name('entitlements.reset-downloads');
    Route::patch('/licenses/{license}/toggle', [MemberController::class, 'toggleLicense'])->name('licenses.toggle');
    Route::post('/licenses/{license}/reset-activations', [MemberController::class, 'resetLicenseActivations'])->name('licenses.reset-activations');

    Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/export', [OrderController::class, 'export'])->name('orders.export');
    Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
    Route::post('/orders/{order}/sync-status', [OrderController::class, 'syncStatus'])->name('orders.sync');
    Route::post('/orders/{order}/sync-drive-access', [OrderController::class, 'syncDriveAccess'])->name('orders.sync-drive');
    Route::patch('/orders/{order}/google-email', [OrderController::class, 'updateGoogleEmail'])->name('orders.google-email');
    Route::post('/orders/{order}/mark-paid', [OrderController::class, 'markAsPaid'])->name('orders.mark-paid');
    Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel'])->name('orders.cancel');
    Route::post('/orders/{order}/resend-notification', [OrderController::class, 'resendNotification'])->name('orders.resend-notification');
    Route::post('/orders/{order}/resend-meta-capi', [OrderController::class, 'resendMetaCapi'])->name('orders.resend-meta-capi');
    Route::post('/orders/{order}/items/{item}/reset-downloads', [OrderController::class, 'resetItemDownloads'])->name('orders.items.reset-downloads');

    Route::resource('coupons', CouponController::class)->except(['show']);
    Route::resource('bundles', BundleController::class)->except(['show']);
    Route::resource('product-updates', ProductUpdateController::class)->except(['show']);

    Route::get('/reviews', [ReviewController::class, 'index'])->name('reviews.index');
    Route::patch('/reviews/{review}/toggle', [ReviewController::class, 'toggleApproval'])->name('reviews.toggle');
    Route::delete('/reviews/{review}', [ReviewController::class, 'destroy'])->name('reviews.destroy');

    Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
    Route::post('/settings', [SettingController::class, 'update'])->name('settings.update');
    Route::post('/settings/test-whatsapp', [SettingController::class, 'testWhatsApp'])->name('settings.test-whatsapp');
    Route::post('/settings/test-meta-capi', [SettingController::class, 'testMetaCapi'])->name('settings.test-meta-capi');
    Route::get('/home-content', [HomeContentController::class, 'index'])->name('home-content.index');
    Route::put('/home-content/{section}', [HomeContentController::class, 'update'])->name('home-content.update');
    Route::post('/home-content/{section}/reset', [HomeContentController::class, 'reset'])->name('home-content.reset');
    Route::get('/legal-pages', [LegalPageController::class, 'index'])->name('legal-pages.index');
    Route::put('/legal-pages/{page}', [LegalPageController::class, 'update'])->name('legal-pages.update');
    Route::post('/legal-pages/{page}/reset', [LegalPageController::class, 'reset'])->name('legal-pages.reset');
    Route::post('/editor/uploads', [EditorUploadController::class, 'store'])->name('editor.upload');

    Route::get('/operations', [OperationsController::class, 'index'])->name('operations.index');
    Route::post('/alerts/{alert}/resolve', [OperationsController::class, 'resolveAlert'])->name('operations.alerts.resolve');
    Route::post('/failed-jobs/{uuid}/retry', [OperationsController::class, 'retryFailedJob'])->name('operations.failed-jobs.retry');
    Route::delete('/failed-jobs/{uuid}', [OperationsController::class, 'forgetFailedJob'])->name('operations.failed-jobs.forget');
});
