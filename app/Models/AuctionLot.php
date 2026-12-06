<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AuctionLot extends Model
{
    use HasFactory;

    public const ITEM_PET = 'pet';

    public const ITEM_SKIN = 'skin';

    protected $fillable = [
        'seller_id',
        'item_type',
        'item_id',
        'price',
        'starting_price',
        'status',
        'buyer_id',
        'bid_count',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'starting_price' => 'decimal:2',
            'item_id' => 'integer',
            'bid_count' => 'integer',
            'ends_at' => 'datetime',
        ];
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function bids(): HasMany
    {
        return $this->hasMany(AuctionBid::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    /**
     * Минимально допустимая следующая ставка: для первого шага — стартовая цена,
     * дальше — текущая цена + процент из конфига экономики (но не меньше step_min).
     */
    public function minNextBid(): float
    {
        if ($this->bid_count === 0) {
            return (float) ($this->starting_price ?? $this->price);
        }

        $current = (float) $this->price;
        $percent = (int) config('economy.auction.step_percent', 10);
        $minStep = (int) config('economy.auction.step_min', 100);
        $step = max($minStep, (int) ceil($current * $percent / 100));

        return (float) ceil($current + $step);
    }

    public function isExpired(): bool
    {
        return $this->ends_at !== null && $this->ends_at->isPast();
    }
}
