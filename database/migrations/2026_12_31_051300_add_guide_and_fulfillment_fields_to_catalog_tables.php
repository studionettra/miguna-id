<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('product_variations', function (Blueprint $table): void {
            $table->string('summary', 200)->nullable()->after('name');
            $table->json('features')->nullable()->after('summary');
            $table->text('post_purchase_note')->nullable()->after('features');
        });

        Schema::table('product_updates', function (Blueprint $table): void {
            $table->foreignId('product_variation_id')
                ->nullable()
                ->after('product_id')
                ->constrained('product_variations')
                ->nullOnDelete();
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->string('fulfillment_status', 30)->nullable()->after('downloads_reset_at');
            $table->timestamp('fulfillment_scheduled_at')->nullable()->after('fulfillment_status');
            $table->string('fulfillment_meeting_url', 2048)->nullable()->after('fulfillment_scheduled_at');
            $table->text('fulfillment_notes')->nullable()->after('fulfillment_meeting_url');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropColumn([
                'fulfillment_status',
                'fulfillment_scheduled_at',
                'fulfillment_meeting_url',
                'fulfillment_notes',
            ]);
        });

        Schema::table('product_updates', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('product_variation_id');
        });

        Schema::table('product_variations', function (Blueprint $table): void {
            $table->dropColumn([
                'summary',
                'features',
                'post_purchase_note',
            ]);
        });
    }
};
