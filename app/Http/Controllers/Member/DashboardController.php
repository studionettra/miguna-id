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
        $recentEntitlements = $user->entitlements()->with(['product', 'productVariation'])->active()->latest()->take(6)->get();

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

        $recentReferrals = $user->referralsGiven()
            ->with('rewardCoupon:id,code')
            ->latest()
            ->take(10)
            ->get(['id', 'referred_email', 'status', 'reward_coupon_id', 'rewarded_at', 'created_at'])
            ->map(fn ($referral): array => [
                'id' => $referral->id,
                'masked_email' => $this->maskEmail((string) $referral->referred_email),
                'status' => $referral->status,
                'reward_coupon_code' => $referral->rewardCoupon?->code,
                'created_at' => $referral->created_at?->toIso8601String(),
                'rewarded_at' => $referral->rewarded_at?->toIso8601String(),
            ])
            ->values();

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
            'recent_referrals' => $recentReferrals,
        ];

        return Inertia::render('Member/Dashboard', [
            'stats' => $stats,
            'recentOrders' => $recentOrders,
            'recentEntitlements' => $recentEntitlements,
            'referralSummary' => $referralSummary,
        ]);
    }

    private function maskEmail(string $email): string
    {
        $trimmed = trim($email);
        if (! str_contains($trimmed, '@')) {
            return 'Pengguna';
        }

        [$local, $domain] = explode('@', $trimmed, 2);
        $prefixLength = mb_strlen($local) <= 2 ? 1 : 2;

        return mb_substr($local, 0, $prefixLength).'***@'.$domain;
    }
}
