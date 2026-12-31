<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->timestamp('fulfillment_notified_at')->nullable()->after('fulfillment_notes');
            $table->timestamp('fulfillment_reminded_24h_at')->nullable()->after('fulfillment_notified_at');
            $table->timestamp('fulfillment_reminded_1h_at')->nullable()->after('fulfillment_reminded_24h_at');
            $table->foreignId('fulfillment_assigned_to')
                ->nullable()
                ->after('fulfillment_reminded_1h_at')
                ->constrained('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('fulfillment_assigned_to');
            $table->dropColumn([
                'fulfillment_notified_at',
                'fulfillment_reminded_24h_at',
                'fulfillment_reminded_1h_at',
            ]);
        });
    }
};
