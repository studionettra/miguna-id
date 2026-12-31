<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('external_analytics_snapshots', function (Blueprint $table): void {
            $table->id();
            $table->string('provider', 16);
            $table->string('range_key', 16);
            $table->json('payload');
            $table->timestamp('synced_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();

            $table->unique(['provider', 'range_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_analytics_snapshots');
    }
};
