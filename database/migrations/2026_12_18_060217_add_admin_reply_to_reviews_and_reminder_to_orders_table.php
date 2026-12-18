<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $table): void {
            $table->text('admin_reply')->nullable()->after('comment');
            $table->timestamp('admin_replied_at')->nullable()->after('admin_reply');
            $table->foreignId('replied_by')->nullable()->after('admin_replied_at')->constrained('users')->nullOnDelete();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->timestamp('review_reminder_sent_at')->nullable()->after('payment_reminder_sent_at');
        });
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('replied_by');
            $table->dropColumn(['admin_reply', 'admin_replied_at']);
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn('review_reminder_sent_at');
        });
    }
};
