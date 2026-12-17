<?php

namespace App\Listeners;

use App\Models\CartItem;
use App\Services\EntitlementService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Contracts\Auth\MustVerifyEmail;

class LinkGuestOrdersToUser
{
    /**
     * Create the event listener.
     */
    public function __construct(
        public EntitlementService $entitlementService
    ) {}

    /**
     * Handle the event.
     */
    public function handle(Registered $event): void
    {
        $user = $event->user;

        // Only merge guest orders immediately if email verification is not required or already verified.
        if (! ($user instanceof MustVerifyEmail) || $user->hasVerifiedEmail()) {
            $this->entitlementService->mergeGuestOrders($user);
        }

        // Also merge any guest cart items if they exist
        $sessionId = session()->getId();
        if ($sessionId) {
            $guestItems = CartItem::whereNull('user_id')
                ->where('session_id', $sessionId)
                ->get();

            foreach ($guestItems as $guestItem) {
                $existing = CartItem::where('user_id', $user->id)
                    ->where('product_id', $guestItem->product_id)
                    ->where('product_variation_id', $guestItem->product_variation_id)
                    ->first();

                if ($existing) {
                    if ($guestItem->bundle_id && ! $existing->bundle_id) {
                        $existing->update(['bundle_id' => $guestItem->bundle_id]);
                    }
                    $guestItem->delete();
                } else {
                    $guestItem->update(['user_id' => $user->id]);
                }
            }
        }
    }
}
