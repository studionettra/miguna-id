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
        Schema::table('order_items', function (Blueprint $table): void {
            $table->boolean('is_order_bump')->default(false)->after('bundle_id');
            $table->foreignId('bump_source_product_id')->nullable()->after('is_order_bump')->constrained('products')->nullOnDelete();
            $table->index('is_order_bump');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->timestamp('abandoned_reminder_sent_at')->nullable()->after('review_reminder_sent_at');
            $table->index('referral_code');
            $table->index('payment_method');
            $table->index('meta_consent_granted');
        });

        Schema::table('referrals', function (Blueprint $table): void {
            $table->index('status');
        });

        Schema::create('abandoned_cart_reminders', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('items_count')->default(0);
            $table->decimal('cart_value', 15, 2)->default(0);
            $table->timestamp('sent_at')->useCurrent();

            $table->index('sent_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('abandoned_cart_reminders');

        Schema::table('referrals', function (Blueprint $table): void {
            $table->dropIndex(['status']);
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex(['referral_code']);
            $table->dropIndex(['payment_method']);
            $table->dropIndex(['meta_consent_granted']);
            $table->dropColumn('abandoned_reminder_sent_at');
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropIndex(['is_order_bump']);
            $table->dropConstrainedForeignId('bump_source_product_id');
            $table->dropColumn('is_order_bump');
        });
    }
};
