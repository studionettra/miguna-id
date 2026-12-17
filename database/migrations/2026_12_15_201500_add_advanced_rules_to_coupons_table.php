<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('coupons', function (Blueprint $table) {
            $table->decimal('min_purchase', 12, 2)->nullable()->after('discount_amount');
            $table->unsignedInteger('max_uses_per_user')->nullable()->after('max_uses');
            $table->string('applies_to')->default('all')->after('is_active');
        });

        Schema::table('coupon_usages', function (Blueprint $table) {
            $table->string('customer_email')->nullable()->after('user_id')->index();
        });

        Schema::create('coupon_product', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unique(['coupon_id', 'product_id']);
        });

        Schema::create('coupon_category', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->unique(['coupon_id', 'category_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupon_category');
        Schema::dropIfExists('coupon_product');

        Schema::table('coupon_usages', function (Blueprint $table) {
            $table->dropIndex(['customer_email']);
            $table->dropColumn('customer_email');
        });

        Schema::table('coupons', function (Blueprint $table) {
            $table->dropColumn(['min_purchase', 'max_uses_per_user', 'applies_to']);
        });
    }
};
