<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pet_species', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->enum('rarity', ['common', 'rare', 'epic', 'legendary'])->default('common');
            $table->string('description', 255);
            $table->string('sprite_type', 32)->default('kitten');
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('pets', function (Blueprint $table) {
            $table->foreignId('species_id')
                ->nullable()
                ->after('user_id')
                ->constrained('pet_species')
                ->nullOnDelete();
        });

        // pet_skins gains the legendary tier.
        DB::statement(
            "ALTER TABLE pet_skins MODIFY rarity ENUM('common','rare','epic','legendary') NOT NULL DEFAULT 'common'"
        );

        Schema::create('wheel_prizes', function (Blueprint $table) {
            $table->id();
            $table->string('wheel_slug', 32)->default('main');
            $table->enum('prize_type', ['pet', 'skin', 'currency', 'food']);
            $table->unsignedBigInteger('prize_id')->nullable();
            $table->unsignedInteger('amount')->nullable();
            $table->unsignedInteger('weight')->default(1);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['wheel_slug', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('wheel_prizes');

        DB::statement(
            "ALTER TABLE pet_skins MODIFY rarity ENUM('common','rare','epic') NOT NULL DEFAULT 'common'"
        );

        Schema::table('pets', function (Blueprint $table) {
            $table->dropConstrainedForeignId('species_id');
        });

        Schema::dropIfExists('pet_species');
    }
};
