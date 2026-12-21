<?php

namespace App\Services;

use App\Mail\ReferralRewardMail;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Referral;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ReferralService
{
    public const COOKIE_NAME = 'miguna_ref_code';

    /**
     * Read referral program configuration from SiteSetting with safe defaults.
     *
     * @return array{
     *     enabled: bool,
     *     friend_discount_percentage: int,
     *     referrer_discount_percentage: int,
     *     min_purchase: float,
     *     reward_expiry_days: int,
     *     cookie_days: int
     * }
     */
    public function getConfig(): array
    {
        if (! Schema::hasTable('site_settings')) {
            return [
                'enabled' => true,
                'friend_discount_percentage' => 10,
                'referrer_discount_percentage' => 15,
                'min_purchase' => 50000.0,
                'reward_expiry_days' => 60,
                'cookie_days' => 30,
            ];
        }

        return [
            'enabled' => filter_var(SiteSetting::get('referral_enabled', '1'), FILTER_VALIDATE_BOOLEAN),
            'friend_discount_percentage' => max(1, min(90, (int) SiteSetting::get('referral_friend_discount_percentage', '10'))),
            'referrer_discount_percentage' => max(1, min(90, (int) SiteSetting::get('referral_referrer_discount_percentage', '15'))),
            'min_purchase' => max(0.0, (float) SiteSetting::get('referral_min_purchase', '50000')),
            'reward_expiry_days' => max(1, min(365, (int) SiteSetting::get('referral_reward_expiry_days', '60'))),
            'cookie_days' => max(1, min(90, (int) SiteSetting::get('referral_cookie_days', '30'))),
        ];
    }

    /**
     * Ensure a user has a unique referral code and return it.
     */
    public function ensureReferralCode(User $user): string
    {
        if (filled($user->referral_code)) {
            return (string) $user->referral_code;
        }

        do {
            $code = 'REF-'.Str::upper(Str::random(6));
        } while (User::where('referral_code', $code)->exists());

        $user->forceFill(['referral_code' => $code])->save();

        return $code;
    }

    /**
     * Find an active referrer user by referral code (case-insensitive).
     */
    public function findReferrerByCode(string $code): ?User
    {
        $normalized = mb_strtoupper(trim($code));
        if ($normalized === '') {
            return null;
        }

        return User::query()
            ->whereRaw('UPPER(referral_code) = ?', [$normalized])
            ->first();
    }

    /**
     * Validate a friend's referral code against anti-abuse, first-purchase, and minimum-spend rules.
     *
     * @return array{valid: bool, referrer: User|null, code: string|null, discount: float, discount_percentage: int, message: string}
     */
    public function validateFriendReferral(
        string $code,
        float $subtotal,
        ?int $userId = null,
        ?string $customerEmail = null,
        ?string $customerPhone = null
    ): array {
        $config = $this->getConfig();
        $normalizedCode = mb_strtoupper(trim($code));

        if (! $config['enabled']) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Program referral sedang tidak aktif.',
            ];
        }

        $referrer = $this->findReferrerByCode($normalizedCode);
        if (! $referrer) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Kode kupon atau referral tidak ditemukan.',
            ];
        }

        $normalizedEmail = $customerEmail ? mb_strtolower(trim($customerEmail)) : '';
        $referrerEmails = array_filter([
            mb_strtolower(trim((string) $referrer->email)),
            mb_strtolower(trim((string) ($referrer->google_email ?? ''))),
        ]);

        if ($userId !== null && $userId === $referrer->id) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Anda tidak dapat menggunakan kode referral milik Anda sendiri.',
            ];
        }

        if ($normalizedEmail !== '' && in_array($normalizedEmail, $referrerEmails, true)) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Anda tidak dapat menggunakan kode referral milik Anda sendiri.',
            ];
        }

        $normalizedCustomerPhone = $this->normalizePhone($customerPhone);
        $normalizedReferrerPhone = $this->normalizePhone($referrer->phone);
        if ($normalizedCustomerPhone !== '' && $normalizedReferrerPhone !== '' && $normalizedCustomerPhone === $normalizedReferrerPhone) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Kode referral tidak dapat digunakan dengan nomor WhatsApp yang sama dengan pengajak.',
            ];
        }

        if ($this->hasPreviousOrderOrReferral($userId, $normalizedEmail)) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Diskon referral hanya berlaku untuk pembelian pertama di Miguna.',
            ];
        }

        if ($subtotal < $config['min_purchase']) {
            return [
                'valid' => false,
                'referrer' => null,
                'code' => null,
                'discount' => 0.0,
                'discount_percentage' => 0,
                'message' => 'Minimal belanja untuk diskon referral adalah Rp '.number_format($config['min_purchase'], 0, ',', '.').'.',
            ];
        }

        $percentage = $config['friend_discount_percentage'];
        $discount = round($subtotal * ($percentage / 100));

        return [
            'valid' => true,
            'referrer' => $referrer,
            'code' => (string) $referrer->referral_code,
            'discount' => $discount,
            'discount_percentage' => $percentage,
            'message' => "Diskon referral teman ({$percentage}%) berhasil diterapkan.",
        ];
    }

    /**
     * Record a pending referral entry when a checkout order uses a valid referral code.
     */
    public function recordPendingReferral(Order $order, User $referrer, string $code): Referral
    {
        return Referral::firstOrCreate(
            ['referred_order_id' => $order->id],
            [
                'referrer_user_id' => $referrer->id,
                'referred_user_id' => $order->user_id,
                'referred_email' => mb_strtolower(trim((string) $order->customer_email)),
                'referral_code' => mb_strtoupper(trim($code)),
                'status' => 'pending',
            ]
        );
    }

    /**
     * Issue a personal single-use percentage reward coupon to the referrer once the referred order is paid.
     */
    public function issueRewardForOrder(Order $order): ?Coupon
    {
        if ($order->status !== 'paid' || ! $order->referred_by_user_id) {
            return null;
        }

        $config = $this->getConfig();
        $issuedCoupon = null;
        $referrer = null;

        DB::transaction(function () use ($order, $config, &$issuedCoupon, &$referrer): void {
            $referral = Referral::query()
                ->with('referrer')
                ->where('referred_order_id', $order->id)
                ->lockForUpdate()
                ->first();

            if (! $referral || $referral->status !== 'pending' || ! $referral->referrer) {
                return;
            }

            $referredEmail = mb_strtolower(trim((string) $referral->referred_email));
            $alreadyRewarded = Referral::query()
                ->where('id', '!=', $referral->id)
                ->where('status', 'rewarded')
                ->where(function ($query) use ($referral, $referredEmail): void {
                    if ($referral->referred_user_id !== null) {
                        $query->where('referred_user_id', $referral->referred_user_id);
                    }
                    if ($referredEmail !== '') {
                        if ($referral->referred_user_id !== null) {
                            $query->orWhereRaw('LOWER(referred_email) = ?', [$referredEmail]);
                        } else {
                            $query->whereRaw('LOWER(referred_email) = ?', [$referredEmail]);
                        }
                    }
                })
                ->lockForUpdate()
                ->exists();

            if ($alreadyRewarded) {
                $referral->update([
                    'status' => 'cancelled',
                    'revoked_at' => now(),
                ]);

                return;
            }

            $coupon = Coupon::create([
                'code' => $this->generateUniqueRewardCouponCode(),
                'description' => "Reward referral dari pesanan #{$order->order_number}",
                'discount_type' => 'percentage',
                'discount_amount' => $config['referrer_discount_percentage'],
                'min_purchase' => $config['min_purchase'],
                'max_uses' => 1,
                'max_uses_per_user' => 1,
                'used_count' => 0,
                'valid_from' => now(),
                'valid_until' => now()->addDays($config['reward_expiry_days']),
                'is_active' => true,
                'applies_to' => 'all',
                'owner_user_id' => $referral->referrer_user_id,
            ]);

            $referral->update([
                'reward_coupon_id' => $coupon->id,
                'status' => 'rewarded',
                'rewarded_at' => now(),
            ]);

            $issuedCoupon = $coupon;
            $referrer = $referral->referrer;
        });

        if ($issuedCoupon && $referrer && filled($referrer->email)) {
            try {
                Mail::to($referrer->email)->queue(new ReferralRewardMail($referrer, $issuedCoupon, $order));
            } catch (\Throwable $e) {
                Log::error('Gagal mengirim email reward referral.', [
                    'order_id' => $order->id,
                    'referrer_id' => $referrer->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $issuedCoupon;
    }

    /**
     * Revoke referral reward if the referred order is refunded.
     */
    public function revokeRewardForOrder(Order $order): void
    {
        DB::transaction(function () use ($order): void {
            $referral = Referral::query()
                ->where('referred_order_id', $order->id)
                ->lockForUpdate()
                ->first();

            if (! $referral || $referral->status === 'revoked') {
                return;
            }

            $referral->update([
                'status' => 'revoked',
                'revoked_at' => now(),
            ]);

            if ($referral->reward_coupon_id !== null) {
                $coupon = Coupon::query()
                    ->whereKey($referral->reward_coupon_id)
                    ->lockForUpdate()
                    ->first();

                if ($coupon && $coupon->is_active) {
                    $coupon->update(['is_active' => false]);
                }
            }
        });
    }

    /**
     * Cancel any pending referral record when its referred order is cancelled, failed, or expired.
     */
    public function cancelPendingReferralForOrder(Order $order): void
    {
        Referral::query()
            ->where('referred_order_id', $order->id)
            ->where('status', 'pending')
            ->update([
                'status' => 'cancelled',
                'revoked_at' => now(),
            ]);
    }

    private function hasPreviousOrderOrReferral(?int $userId, string $normalizedEmail): bool
    {
        if ($userId === null && $normalizedEmail === '') {
            return false;
        }

        $hasPriorOrder = Order::query()
            ->whereIn('status', ['paid', 'refunded'])
            ->where(function ($query) use ($userId, $normalizedEmail): void {
                if ($userId !== null) {
                    $query->where('user_id', $userId);
                }
                if ($normalizedEmail !== '') {
                    if ($userId !== null) {
                        $query->orWhereRaw('LOWER(customer_email) = ?', [$normalizedEmail]);
                    } else {
                        $query->whereRaw('LOWER(customer_email) = ?', [$normalizedEmail]);
                    }
                }
            })
            ->exists();

        if ($hasPriorOrder) {
            return true;
        }

        return Referral::query()
            ->whereIn('status', ['pending', 'rewarded', 'revoked'])
            ->where(function ($query) use ($userId, $normalizedEmail): void {
                if ($userId !== null) {
                    $query->where('referred_user_id', $userId);
                }
                if ($normalizedEmail !== '') {
                    if ($userId !== null) {
                        $query->orWhereRaw('LOWER(referred_email) = ?', [$normalizedEmail]);
                    } else {
                        $query->whereRaw('LOWER(referred_email) = ?', [$normalizedEmail]);
                    }
                }
            })
            ->exists();
    }

    private function normalizePhone(?string $phone): string
    {
        $digits = preg_replace('/\D/', '', (string) $phone) ?? '';
        if ($digits === '') {
            return '';
        }

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        return $digits;
    }

    private function generateUniqueRewardCouponCode(): string
    {
        do {
            $code = 'MGNREF-'.Str::upper(Str::random(6));
        } while (Coupon::where('code', $code)->exists());

        return $code;
    }
}
