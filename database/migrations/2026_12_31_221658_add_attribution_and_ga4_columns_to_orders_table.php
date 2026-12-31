<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->foreignId('share_link_id')->nullable()->after('referral_code')->constrained('share_links')->nullOnDelete();
            $table->string('utm_source', 100)->nullable()->after('share_link_id');
            $table->string('utm_medium', 100)->nullable()->after('utm_source');
            $table->string('utm_campaign', 100)->nullable()->after('utm_medium');
            $table->string('ga_client_id', 100)->nullable()->after('meta_fbc');
            $table->timestamp('ga4_purchase_sent_at')->nullable()->after('meta_capi_sent_at');

            $table->index(['utm_source', 'utm_medium'], 'orders_attribution_source_medium_index');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex('orders_attribution_source_medium_index');
            $table->dropConstrainedForeignId('share_link_id');
            $table->dropColumn([
                'utm_source',
                'utm_medium',
                'utm_campaign',
                'ga_client_id',
                'ga4_purchase_sent_at',
            ]);
        });
    }
};
