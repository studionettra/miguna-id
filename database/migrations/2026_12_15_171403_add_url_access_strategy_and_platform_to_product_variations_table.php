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
        Schema::table('product_variations', function (Blueprint $table): void {
            $table->string('delivery_type', 20)->default('url')->change();
            $table->string('platform_type', 32)->default('gdrive')->after('delivery_type');
            $table->string('access_strategy', 32)->default('public_url')->after('platform_type');
            $table->boolean('requires_license_key')->default(false)->after('access_strategy');
            $table->unsignedInteger('max_activations')->default(2)->after('requires_license_key');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('product_variations', function (Blueprint $table): void {
            $table->dropColumn([
                'platform_type',
                'access_strategy',
                'requires_license_key',
                'max_activations',
            ]);
            $table->enum('delivery_type', ['file', 'url'])->default('file')->change();
        });
    }
};
