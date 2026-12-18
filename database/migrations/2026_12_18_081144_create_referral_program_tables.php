<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('referral_code', 24)->nullable()->unique()->after('google_email');
        });

        Schema::table('coupons', function (Blueprint $table): void {
            $table->foreignId('owner_user_id')->nullable()->after('applies_to')->constrained('users')->nullOnDelete();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->foreignId('referred_by_user_id')->nullable()->after('coupon_code')->constrained('users')->nullOnDelete();
            $table->string('referral_code', 24)->nullable()->after('referred_by_user_id');
        });

        Schema::create('referrals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('referrer_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('referred_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('referred_order_id')->unique()->constrained('orders')->cascadeOnDelete();
            $table->string('referred_email');
            $table->string('referral_code', 24);
            $table->foreignId('reward_coupon_id')->nullable()->constrained('coupons')->nullOnDelete();
            $table->string('status', 20)->default('pending'); // pending, rewarded, revoked
            $table->timestamp('rewarded_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referrals');

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('referred_by_user_id');
            $table->dropColumn('referral_code');
        });

        Schema::table('coupons', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('owner_user_id');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['referral_code']);
            $table->dropColumn('referral_code');
        });
    }
};
