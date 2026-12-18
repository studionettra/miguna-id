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
        Schema::table('cart_items', function (Blueprint $table): void {
            $table->index('session_id');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->index('status');
            $table->index('paid_at');
            $table->index('customer_email');
            $table->index('access_token');
        });

        Schema::table('payment_webhook_events', function (Blueprint $table): void {
            $table->index('external_id');
        });

        Schema::table('downloads', function (Blueprint $table): void {
            $table->index('downloaded_at');
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->index('suspicious_flagged_at');
        });

        Schema::table('entitlements', function (Blueprint $table): void {
            $table->index('suspicious_flagged_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cart_items', function (Blueprint $table): void {
            $table->dropIndex(['session_id']);
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex(['status']);
            $table->dropIndex(['paid_at']);
            $table->dropIndex(['customer_email']);
            $table->dropIndex(['access_token']);
        });

        Schema::table('payment_webhook_events', function (Blueprint $table): void {
            $table->dropIndex(['external_id']);
        });

        Schema::table('downloads', function (Blueprint $table): void {
            $table->dropIndex(['downloaded_at']);
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropIndex(['suspicious_flagged_at']);
        });

        Schema::table('entitlements', function (Blueprint $table): void {
            $table->dropIndex(['suspicious_flagged_at']);
        });
    }
};
