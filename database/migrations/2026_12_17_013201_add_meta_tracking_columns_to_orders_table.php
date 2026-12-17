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
        Schema::table('orders', function (Blueprint $table) {
            $table->string('meta_fbp', 255)->nullable()->after('payment_reminder_sent_at');
            $table->string('meta_fbc', 255)->nullable()->after('meta_fbp');
            $table->string('meta_client_ip', 45)->nullable()->after('meta_fbc');
            $table->text('meta_user_agent')->nullable()->after('meta_client_ip');
            $table->boolean('meta_consent_granted')->default(false)->after('meta_user_agent');
            $table->timestamp('meta_capi_sent_at')->nullable()->after('meta_consent_granted');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'meta_fbp',
                'meta_fbc',
                'meta_client_ip',
                'meta_user_agent',
                'meta_consent_granted',
                'meta_capi_sent_at',
            ]);
        });
    }
};
