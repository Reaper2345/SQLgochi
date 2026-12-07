<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->boolean('is_competitive')->default(false)->after('difficulty');
            $table->timestamp('spawned_at')->nullable()->after('is_competitive');
            $table->timestamp('expires_at')->nullable()->after('spawned_at');
            $table->foreignId('source_order_id')->nullable()->after('expires_at')
                ->constrained('orders')->nullOnDelete();
        });

        Schema::create('order_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->json('user_schema')->nullable();
            $table->string('sandbox_schema')->nullable();
            $table->enum('status', ['active', 'completed', 'lost', 'abandoned'])->default('active');
            $table->timestamps();

            $table->unique(['order_id', 'user_id']);
            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_attempts');

        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('source_order_id');
            $table->dropColumn(['is_competitive', 'spawned_at', 'expires_at']);
        });
    }
};
