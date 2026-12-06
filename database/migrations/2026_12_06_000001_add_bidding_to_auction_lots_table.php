<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('auction_lots', function (Blueprint $table) {
            $table->decimal('starting_price', 10, 2)->nullable()->after('price');
            $table->timestamp('ends_at')->nullable()->after('status');
            $table->unsignedInteger('bid_count')->default(0)->after('buyer_id');
        });

        DB::table('auction_lots')->whereNull('starting_price')->update([
            'starting_price' => DB::raw('price'),
        ]);

        DB::table('auction_lots')->whereNull('ends_at')->where('status', 'active')->update([
            'ends_at' => DB::raw('DATE_ADD(created_at, INTERVAL 7 DAY)'),
        ]);

        Schema::create('auction_bids', function (Blueprint $table) {
            $table->id();
            $table->foreignId('auction_lot_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 10, 2);
            $table->timestamps();

            $table->index(['auction_lot_id', 'amount']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('auction_bids');

        Schema::table('auction_lots', function (Blueprint $table) {
            $table->dropColumn(['starting_price', 'ends_at', 'bid_count']);
        });
    }
};
