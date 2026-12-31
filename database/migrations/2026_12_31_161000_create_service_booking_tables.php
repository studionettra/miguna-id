<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('booking_availability_rules', function (Blueprint $table): void {
            $table->id();
            $table->unsignedTinyInteger('day_of_week'); // 0 = Sunday .. 6 = Saturday
            $table->time('start_time'); // Asia/Jakarta local time
            $table->time('end_time');   // Asia/Jakarta local time
            $table->unsignedSmallInteger('slot_duration_minutes')->default(45);
            $table->unsignedSmallInteger('buffer_minutes')->default(15);
            $table->unsignedTinyInteger('max_concurrent_bookings')->default(1);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique('day_of_week');
        });

        Schema::create('booking_blackouts', function (Blueprint $table): void {
            $table->id();
            $table->timestamp('starts_at'); // UTC
            $table->timestamp('ends_at');   // UTC
            $table->string('reason', 255)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['starts_at', 'ends_at']);
        });

        Schema::create('service_bookings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_item_id')->constrained('order_items')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('starts_at'); // UTC
            $table->timestamp('ends_at');   // UTC
            $table->string('timezone', 64)->default('Asia/Jakarta');
            $table->string('status', 32)->default('confirmed'); // confirmed | rescheduled | cancelled | completed
            $table->unsignedInteger('reschedule_sequence')->default(0);
            $table->unsignedTinyInteger('reschedule_count')->default(0);
            $table->text('customer_note')->nullable();
            $table->string('cancelled_by', 32)->nullable(); // customer | admin | system
            $table->timestamps();

            $table->index(['starts_at', 'ends_at', 'status']);
            $table->index(['order_item_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_bookings');
        Schema::dropIfExists('booking_blackouts');
        Schema::dropIfExists('booking_availability_rules');
    }
};
