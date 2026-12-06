<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pet_skins', function (Blueprint $table) {
            $table->enum('layer_type', ['hat', 'glasses', 'collar', 'background'])
                ->nullable()
                ->after('type');
            $table->text('svg_content')->nullable()->after('image_path');
        });
    }

    public function down(): void
    {
        Schema::table('pet_skins', function (Blueprint $table) {
            $table->dropColumn(['layer_type', 'svg_content']);
        });
    }
};
