<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_questions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('asker_name', 120);
            $table->text('question');
            $table->text('answer')->nullable();
            $table->foreignId('answered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('answered_at')->nullable();
            $table->boolean('is_published')->default(false);
            $table->timestamps();
        });

        Schema::create('support_tickets', function (Blueprint $table): void {
            $table->id();
            $table->string('ticket_number', 32)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('subject', 255);
            $table->string('status', 20)->default('open'); // open, answered, closed
            $table->string('priority', 20)->default('normal'); // normal, high
            $table->timestamp('last_replied_at')->nullable();
            $table->timestamps();
        });

        Schema::create('support_ticket_replies', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('support_ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('message');
            $table->boolean('is_staff')->default(false);
            $table->timestamps();
        });

        Schema::create('marketing_campaigns', function (Blueprint $table): void {
            $table->id();
            $table->string('title', 255);
            $table->string('subject', 255);
            $table->text('body');
            $table->string('channel', 20)->default('email'); // email, whatsapp, both
            $table->string('segment_type', 40)->default('all_members'); // all_members, category_buyers, product_buyers, wishlist_product
            $table->unsignedBigInteger('segment_target_id')->nullable();
            $table->unsignedInteger('recipients_count')->default(0);
            $table->unsignedInteger('sent_count')->default(0);
            $table->string('status', 20)->default('draft'); // draft, queued, sent
            $table->timestamp('sent_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::table('wishlists', function (Blueprint $table): void {
            $table->timestamp('price_drop_notified_at')->nullable()->after('product_id');
        });
    }

    public function down(): void
    {
        Schema::table('wishlists', function (Blueprint $table): void {
            $table->dropColumn('price_drop_notified_at');
        });

        Schema::dropIfExists('marketing_campaigns');
        Schema::dropIfExists('support_ticket_replies');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('product_questions');
    }
};
