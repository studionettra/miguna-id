<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_order_bumps', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('source_product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('bump_product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('bump_product_variation_id')->constrained('product_variations')->cascadeOnDelete();
            $table->decimal('bump_price', 15, 2)->nullable();
            $table->string('headline', 255);
            $table->string('description', 500)->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::table('cart_items', function (Blueprint $table): void {
            $table->boolean('is_order_bump')->default(false)->after('bundle_id');
            $table->foreignId('bump_source_product_id')->nullable()->after('is_order_bump')->constrained('products')->nullOnDelete();
            $table->decimal('bump_price', 15, 2)->nullable()->after('bump_source_product_id');
            $table->timestamp('abandoned_reminder_sent_at')->nullable()->after('quantity');
        });
    }

    public function down(): void
    {
        Schema::table('cart_items', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('bump_source_product_id');
            $table->dropColumn(['is_order_bump', 'bump_price', 'abandoned_reminder_sent_at']);
        });

        Schema::dropIfExists('product_order_bumps');
    }
};
