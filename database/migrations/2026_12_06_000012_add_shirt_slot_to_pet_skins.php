<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE pet_skins MODIFY type ENUM('hat','glasses','collar','shirt') NOT NULL DEFAULT 'hat'");
        DB::statement("ALTER TABLE pet_skins MODIFY layer_type ENUM('hat','glasses','collar','background','shirt') NULL");

        Schema::table('pet_skins', function (Blueprint $table) {
            $table->boolean('is_admin_only')->default(false)->after('rarity');
        });
    }

    public function down(): void
    {
        Schema::table('pet_skins', function (Blueprint $table) {
            $table->dropColumn('is_admin_only');
        });

        DB::statement("ALTER TABLE pet_skins MODIFY type ENUM('hat','glasses','collar') NOT NULL DEFAULT 'hat'");
        DB::statement("ALTER TABLE pet_skins MODIFY layer_type ENUM('hat','glasses','collar','background') NULL");
    }
};
