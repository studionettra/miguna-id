<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('share_links', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 160);
            $table->string('target_type', 24);
            $table->unsignedBigInteger('target_id')->nullable();
            $table->string('target_url', 500)->default('/');
            $table->string('platform', 32);
            $table->string('placement', 32);
            $table->string('promo_name', 100)->nullable();
            $table->unsignedBigInteger('clicks_count')->default(0);
            $table->unsignedBigInteger('unique_clicks_count')->default(0);
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['is_active', 'platform']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('share_links');
    }
};
