<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('sandbox_schema')->nullable()->after('user_schema');
        });

        DB::statement(
            "ALTER TABLE orders MODIFY status ENUM('pending','in_progress','ready_for_queries','completed','failed') NOT NULL DEFAULT 'pending'"
        );
    }

    public function down(): void
    {
        DB::statement(
            "ALTER TABLE orders MODIFY status ENUM('pending','in_progress','completed','failed') NOT NULL DEFAULT 'pending'"
        );

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('sandbox_schema');
        });
    }
};
