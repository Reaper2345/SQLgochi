<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['kitten', 'cat', 'matted_cat', 'hamster', 'dog']);
            $table->string('name');
            $table->integer('hunger')->default(50);
            $table->integer('happiness')->default(50);
            $table->integer('level')->default(1);
            $table->integer('experience')->default(0);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_dead')->default(false);
            $table->timestamps();

            $table->index(['user_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pets');
    }
};
