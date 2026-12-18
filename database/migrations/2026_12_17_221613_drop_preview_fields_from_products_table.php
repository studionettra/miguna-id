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
        $columns = array_values(array_filter(
            ['preview_pdf', 'code_snippet', 'code_snippet_lang'],
            static fn (string $column): bool => Schema::hasColumn('products', $column)
        ));

        if ($columns !== []) {
            Schema::table('products', function (Blueprint $table) use ($columns): void {
                $table->dropColumn($columns);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            if (! Schema::hasColumn('products', 'preview_pdf')) {
                $table->string('preview_pdf')->nullable()->after('demo_url');
            }

            if (! Schema::hasColumn('products', 'code_snippet')) {
                $table->text('code_snippet')->nullable()->after('preview_pdf');
            }

            if (! Schema::hasColumn('products', 'code_snippet_lang')) {
                $table->string('code_snippet_lang', 50)->nullable()->default('php')->after('code_snippet');
            }
        });
    }
};
