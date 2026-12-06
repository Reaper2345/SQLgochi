<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE pets MODIFY type ENUM('kitten','cat','matted_cat','hamster','dog','adm_ham_egp') NOT NULL DEFAULT 'kitten'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE pets MODIFY type ENUM('kitten','cat','matted_cat','hamster','dog') NOT NULL DEFAULT 'kitten'");
    }
};
