<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasTable('site_settings')) {
            return;
        }

        DB::table('site_settings')
            ->where('key', 'site_name')
            ->whereIn('value', ['Digital Insani', 'digital.insani.id', 'digital.insani'])
            ->update(['value' => 'Miguna', 'updated_at' => now()]);

        DB::table('site_settings')
            ->where('key', 'support_email')
            ->whereIn('value', ['support@digitalinsani.com', 'support@digital.insani.id', 'support@digitalinsani.id'])
            ->update(['value' => 'support@miguna.id', 'updated_at' => now()]);

        Cache::forget('site_setting.site_name');
        Cache::forget('site_setting.support_email');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
