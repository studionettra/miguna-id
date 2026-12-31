<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->foreignId('upgrade_from_variation_id')
                ->nullable()
                ->after('bump_source_product_id')
                ->constrained('product_variations')
                ->nullOnDelete();
            $table->foreignId('upgrade_from_entitlement_id')
                ->nullable()
                ->after('upgrade_from_variation_id')
                ->constrained('entitlements')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('upgrade_from_entitlement_id');
            $table->dropConstrainedForeignId('upgrade_from_variation_id');
        });
    }
};
