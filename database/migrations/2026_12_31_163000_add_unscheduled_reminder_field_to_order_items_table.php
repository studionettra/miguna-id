<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->timestamp('fulfillment_unscheduled_reminded_at')->nullable()->after('fulfillment_reminded_1h_at');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropColumn('fulfillment_unscheduled_reminded_at');
        });
    }
};
