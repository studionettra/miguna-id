<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_variation_deliverables', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_variation_id')->constrained('product_variations')->cascadeOnDelete();
            $table->string('type', 30);
            $table->string('label', 160);
            $table->string('description', 500)->nullable();
            $table->string('target_url', 2048)->nullable();
            $table->foreignId('product_guide_id')->nullable()->constrained('product_guides')->nullOnDelete();
            $table->string('file_path', 500)->nullable();
            $table->string('file_original_name', 255)->nullable();
            $table->unsignedBigInteger('file_size_bytes')->nullable();
            $table->string('booking_channel', 20)->nullable();
            $table->text('booking_instructions')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['product_variation_id', 'is_active', 'sort_order'], 'pvd_variation_active_sort_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_variation_deliverables');
    }
};
