<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedInteger('wheel_pity')->default(0)->after('last_daily_at');
            $table->unsignedInteger('skins_wheel_pity')->default(0)->after('wheel_pity');
        });

        Schema::create('daily_tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('task_date');
            $table->string('task_key', 32);
            $table->timestamp('completed_at');
            $table->timestamps();

            $table->unique(['user_id', 'task_date', 'task_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_tasks');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['wheel_pity', 'skins_wheel_pity']);
        });
    }
};
