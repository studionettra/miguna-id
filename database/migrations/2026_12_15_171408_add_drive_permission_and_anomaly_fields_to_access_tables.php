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
        Schema::table('order_items', function (Blueprint $table): void {
            $table->string('drive_permission_id')->nullable()->after('download_count');
            $table->string('drive_access_email')->nullable()->after('drive_permission_id');
            $table->timestamp('drive_granted_at')->nullable()->after('drive_access_email');
            $table->timestamp('suspicious_flagged_at')->nullable()->after('drive_granted_at');
        });

        Schema::table('entitlements', function (Blueprint $table): void {
            $table->string('drive_permission_id')->nullable()->after('download_count');
            $table->string('drive_access_email')->nullable()->after('drive_permission_id');
            $table->timestamp('drive_granted_at')->nullable()->after('drive_access_email');
            $table->timestamp('suspicious_flagged_at')->nullable()->after('drive_granted_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropColumn([
                'drive_permission_id',
                'drive_access_email',
                'drive_granted_at',
                'suspicious_flagged_at',
            ]);
        });

        Schema::table('entitlements', function (Blueprint $table): void {
            $table->dropColumn([
                'drive_permission_id',
                'drive_access_email',
                'drive_granted_at',
                'suspicious_flagged_at',
            ]);
        });
    }
};
