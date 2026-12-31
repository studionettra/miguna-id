<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_bookings', function (Blueprint $table): void {
            $table->string('google_event_id', 255)->nullable()->after('cancelled_by')->index();
            $table->timestamp('google_synced_at')->nullable()->after('google_event_id');
        });

        Schema::table('booking_blackouts', function (Blueprint $table): void {
            $table->string('source', 32)->default('manual')->after('reason');
            $table->string('external_event_id', 255)->nullable()->after('source');
            $table->unique(['source', 'external_event_id'], 'booking_blackouts_source_external_unique');
        });
    }

    public function down(): void
    {
        Schema::table('booking_blackouts', function (Blueprint $table): void {
            $table->dropUnique('booking_blackouts_source_external_unique');
            $table->dropColumn(['source', 'external_event_id']);
        });

        Schema::table('service_bookings', function (Blueprint $table): void {
            $table->dropColumn(['google_event_id', 'google_synced_at']);
        });
    }
};
