<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_guides', function (Blueprint $table): void {
            $table->id();
            $table->string('title', 200);
            $table->string('slug', 200)->unique();
            $table->string('subtitle', 255)->nullable();
            $table->string('scope', 20)->default('product');
            $table->unsignedSmallInteger('estimated_minutes')->nullable();
            $table->json('requirements')->nullable();
            $table->text('intro_html')->nullable();
            $table->json('comparison_blocks')->nullable();
            $table->json('steps');
            $table->json('faqs')->nullable();
            $table->string('version_label', 40)->nullable();
            $table->string('footer_note', 255)->nullable();
            $table->boolean('is_published')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['scope', 'is_published']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_guides');
    }
};
