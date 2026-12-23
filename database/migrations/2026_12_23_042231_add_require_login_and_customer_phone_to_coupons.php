<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('coupons', function (Blueprint $table) {
            $table->boolean('require_login')->default(false)->after('is_active');
        });

        Schema::table('coupon_usages', function (Blueprint $table) {
            $table->string('customer_phone', 32)->nullable()->after('customer_email')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('coupon_usages', function (Blueprint $table) {
            $table->dropIndex(['customer_phone']);
            $table->dropColumn('customer_phone');
        });

        Schema::table('coupons', function (Blueprint $table) {
            $table->dropColumn('require_login');
        });
    }
};
