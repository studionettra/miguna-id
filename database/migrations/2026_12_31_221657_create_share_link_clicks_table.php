<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('share_link_clicks', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('share_link_id')->constrained('share_links')->cascadeOnDelete();
            $table->char('visitor_hash', 64);
            $table->string('referrer_host', 191)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['share_link_id', 'created_at']);
            $table->index(['share_link_id', 'visitor_hash', 'created_at'], 'share_link_clicks_visitor_day_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('share_link_clicks');
    }
};
