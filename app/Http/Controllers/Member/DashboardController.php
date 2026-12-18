<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Services\ReferralService;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the member dashboard.
     */
    public function index(ReferralService $referralService): Response
    {
        $user = Auth::user();
        $referralConfig = $referralService->getConfig();
        $referralCode = $referralService->ensureReferralCode($user);

        $stats = [
            'total_orders' => $user->orders()->count(),
            'total_products' => $user->entitlements()->active()->count(),
            'latest_order' => $user->orders()->latest()->first(),
        ];

        $recentOrders = $user->orders()->with(['items.product', 'items.productVariation'])->latest()->take(5)->get();
        $recentEntitlements = $user->entitlements()->with(['product', 'productVariation'])->active()->latest()->take(5)->get();

        $activeRewardCoupons = $user->ownedCoupons()
            ->where('is_active', true)
            ->where(function ($q): void {
                $q->whereNull('max_uses')->orWhereColumn('used_count', '<', 'max_uses');
            })
            ->where(function ($q): void {
                $q->whereNull('valid_until')->orWhere('valid_until', '>=', now());
            })
            ->latest()
            ->get(['id', 'code', 'discount_amount', 'min_purchase', 'valid_until']);

        $referralSummary = [
            'enabled' => $referralConfig['enabled'],
            'code' => $referralCode,
            'share_url' => route('products.index', ['ref' => $referralCode]),
            'friend_discount_percentage' => $referralConfig['friend_discount_percentage'],
            'referrer_discount_percentage' => $referralConfig['referrer_discount_percentage'],
            'min_purchase' => $referralConfig['min_purchase'],
            'rewarded_count' => $user->referralsGiven()->where('status', 'rewarded')->count(),
            'pending_count' => $user->referralsGiven()->where('status', 'pending')->count(),
            'reward_coupons' => $activeRewardCoupons,
        ];

        return Inertia::render('Member/Dashboard', [
            'stats' => $stats,
            'recentOrders' => $recentOrders,
            'recentEntitlements' => $recentEntitlements,
            'referralSummary' => $referralSummary,
        ]);
    }
}
