<?php

use App\Http\Controllers\Api\LicenseVerificationController;
use App\Http\Controllers\ArticleController;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Http\Controllers\BundleController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\CouponController;
use App\Http\Controllers\DeliverableAccessController;
use App\Http\Controllers\DokuWebhookController;
use App\Http\Controllers\GuestDownloadController;
use App\Http\Controllers\GuideAccessController;
use App\Http\Controllers\LegalController;
use App\Http\Controllers\Member\DashboardController;
use App\Http\Controllers\Member\DownloadController;
use App\Http\Controllers\Member\OrderController;
use App\Http\Controllers\Member\ProfileController;
use App\Http\Controllers\Member\TicketController;
use App\Http\Controllers\Member\UpdateController;
use App\Http\Controllers\Member\VariantUpgradeController;
use App\Http\Controllers\OrderTrackingController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductQuestionController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\ServiceBookingController;
use App\Http\Controllers\SitemapController;
use App\Http\Controllers\WishlistController;
use Illuminate\Support\Facades\Route;

Route::get('/', [ProductController::class, 'welcome'])->name('home');

Route::middleware('guest')->group(function () {
    Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect'])->name('auth.google.redirect');
    Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])->name('auth.google.callback');
});

Route::get('/products', [ProductController::class, 'index'])
    ->middleware('throttle:products-index')
    ->name('products.index');
Route::get('/products/{slug}', [ProductController::class, 'show'])->name('products.show');
Route::get('/bundles', [BundleController::class, 'index'])->name('bundles.index');
Route::get('/search/suggestions', [ProductController::class, 'suggestions'])
    ->middleware('throttle:60,1')
    ->name('search.suggestions');

Route::get('/wishlist', [WishlistController::class, 'index'])
    ->middleware('throttle:wishlist')
    ->name('wishlist.index');
Route::post('/wishlist/toggle/{product}', [WishlistController::class, 'toggle'])->name('wishlist.toggle');
Route::post('/wishlist/sync', [WishlistController::class, 'sync'])
    ->middleware('throttle:wishlist')
    ->name('wishlist.sync');
Route::get('/wishlist/ids', [WishlistController::class, 'ids'])->name('wishlist.ids');

Route::get('/articles', [ArticleController::class, 'index'])->name('articles.index');
Route::get('/articles/{slug}', [ArticleController::class, 'show'])->name('articles.show');

Route::get('/refund-policy', [LegalController::class, 'refundPolicy'])->name('legal.refund');
Route::get('/terms', [LegalController::class, 'terms'])->name('legal.terms');
Route::get('/privacy-policy', [LegalController::class, 'privacyPolicy'])->name('legal.privacy');

Route::get('/sitemap.xml', [SitemapController::class, 'index']);
Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');

Route::middleware(['auth', 'verified', 'prevent.back'])->group(function () {
    Route::post('/products/{product}/claim-free', [CheckoutController::class, 'claimFree'])
        ->middleware('throttle:checkout')
        ->name('products.claim-free');

    Route::get('/dashboard', function () {
        if (auth()->user()?->isStaff()) {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('member.dashboard');
    })->name('dashboard');

    Route::prefix('member')->name('member.')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/products', [App\Http\Controllers\Member\ProductController::class, 'index'])->name('products.index');
        Route::get('/products/{id}', [App\Http\Controllers\Member\ProductController::class, 'show'])->name('products.show');
        Route::get('/products/{id}/download', DownloadController::class)
            ->middleware('throttle:downloads')
            ->name('products.download');
        Route::get('/products/{id}/deliverables/{deliverable}', [DeliverableAccessController::class, 'accessForMember'])
            ->middleware('throttle:downloads')
            ->name('products.deliverables.access');
        Route::get('/products/{id}/guides/{guide:slug}', [GuideAccessController::class, 'showForMember'])
            ->middleware('throttle:downloads')
            ->name('products.guides.show');
        Route::get('/products/{id}/guides/{guide:slug}/media', [GuideAccessController::class, 'mediaForMember'])
            ->middleware('throttle:downloads')
            ->name('products.guides.media');
        Route::get('/products/{id}/booking-slots', [ServiceBookingController::class, 'slotsForMember'])
            ->middleware('throttle:downloads')
            ->name('products.booking.slots');
        Route::post('/products/{id}/booking', [ServiceBookingController::class, 'storeForMember'])
            ->middleware('throttle:booking-reserve')
            ->name('products.booking.store');
        Route::get('/products/{id}/booking/ics', [ServiceBookingController::class, 'icsForMember'])
            ->middleware('throttle:downloads')
            ->name('products.booking.ics');
        Route::post('/products/{id}/upgrade', [VariantUpgradeController::class, 'store'])
            ->middleware('throttle:checkout')
            ->name('products.upgrade');
        Route::delete('/licenses/{license}/instances', [App\Http\Controllers\Member\ProductController::class, 'unbindLicenseInstance'])
            ->name('licenses.unbind');

        Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel'])->name('orders.cancel');
        Route::get('/orders/{order}/invoice', [OrderController::class, 'downloadInvoice'])
            ->middleware('throttle:invoices')
            ->name('orders.invoice');

        Route::get('/updates', [UpdateController::class, 'index'])->name('updates.index');

        Route::get('/tickets', [TicketController::class, 'index'])->name('tickets.index');
        Route::post('/tickets', [TicketController::class, 'store'])
            ->middleware('throttle:tickets')
            ->name('tickets.store');
        Route::get('/tickets/{ticket}', [TicketController::class, 'show'])->name('tickets.show');
        Route::post('/tickets/{ticket}/reply', [TicketController::class, 'reply'])->name('tickets.reply');
        Route::post('/tickets/{ticket}/close', [TicketController::class, 'close'])->name('tickets.close');

        Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    });
});

Route::middleware(['web'])->group(function () {
    Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
    Route::post('/cart', [CartController::class, 'add'])->name('cart.add');
    Route::post('/cart/bundle', [CartController::class, 'addBundle'])->name('cart.bundle');
    Route::post('/cart/order-bump/{bump}', [CartController::class, 'addOrderBump'])->name('cart.order-bump.add');
    Route::patch('/cart/{cartItem}', [CartController::class, 'updateQuantity'])->name('cart.update');
    Route::delete('/cart/{cartItem}', [CartController::class, 'remove'])->name('cart.remove');

    Route::post('/checkout', [CheckoutController::class, 'store'])
        ->middleware('throttle:checkout')
        ->name('checkout.store');
    Route::get('/checkout/{order}/status/{token?}', [CheckoutController::class, 'status'])
        ->middleware('throttle:checkout-status')
        ->name('checkout.status');
    Route::post('/checkout/{order}/cancel/{token?}', [CheckoutController::class, 'cancel'])->name('checkout.cancel');
    Route::get('/checkout/{order}/invoice/{token?}', [CheckoutController::class, 'downloadInvoice'])
        ->middleware('throttle:invoices')
        ->name('checkout.invoice');
    Route::delete('/checkout/{order}/licenses/{license}/instances/{token?}', [CheckoutController::class, 'unbindLicenseInstance'])->name('checkout.licenses.unbind');
    Route::get('/orders/{order}/download/{item}', GuestDownloadController::class)
        ->middleware('throttle:downloads')
        ->name('guest.download');
    Route::get('/orders/{order}/items/{item}/deliverables/{deliverable}', [DeliverableAccessController::class, 'accessForGuest'])
        ->withoutScopedBindings()
        ->middleware('throttle:downloads')
        ->name('guest.deliverables.access');
    Route::get('/orders/{order}/items/{item}/guides/{guide:slug}', [GuideAccessController::class, 'showForGuest'])
        ->withoutScopedBindings()
        ->middleware('throttle:downloads')
        ->name('guest.guides.show');
    Route::get('/orders/{order}/items/{item}/guides/{guide:slug}/media', [GuideAccessController::class, 'mediaForGuest'])
        ->withoutScopedBindings()
        ->middleware('throttle:downloads')
        ->name('guest.guides.media');
    Route::get('/orders/{order}/items/{item}/booking-slots', [ServiceBookingController::class, 'slotsForGuest'])
        ->withoutScopedBindings()
        ->middleware('throttle:downloads')
        ->name('guest.booking.slots');
    Route::post('/orders/{order}/items/{item}/booking', [ServiceBookingController::class, 'storeForGuest'])
        ->withoutScopedBindings()
        ->middleware('throttle:booking-reserve')
        ->name('guest.booking.store');
    Route::get('/orders/{order}/items/{item}/booking/ics', [ServiceBookingController::class, 'icsForGuest'])
        ->withoutScopedBindings()
        ->middleware('throttle:downloads')
        ->name('guest.booking.ics');
    Route::post('/coupon/validate', [CouponController::class, 'validateCoupon'])
        ->middleware('throttle:coupon-validate')
        ->name('coupon.validate');
    Route::post('/reviews', [ReviewController::class, 'store'])
        ->middleware('throttle:reviews')
        ->name('reviews.store');
    Route::post('/products/{product}/questions', [ProductQuestionController::class, 'store'])
        ->middleware('throttle:reviews')
        ->name('products.questions.store');

    Route::get('/track-order', [OrderTrackingController::class, 'index'])->name('orders.track');
    Route::post('/track-order', [OrderTrackingController::class, 'lookup'])
        ->middleware('throttle:track-order')
        ->name('orders.track.lookup');
});

Route::post('/webhook/doku', [DokuWebhookController::class, 'handle'])
    ->middleware('throttle:doku-webhook')
    ->name('webhook.doku');

Route::post('/api/licenses/verify', [LicenseVerificationController::class, 'verify'])
    ->middleware('throttle:license-verify')
    ->name('api.licenses.verify');
Route::post('/api/licenses/deactivate', [LicenseVerificationController::class, 'deactivate'])
    ->middleware('throttle:license-verify')
    ->name('api.licenses.deactivate');

require __DIR__.'/settings.php';
