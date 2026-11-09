<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        'status',
        'buyer_id',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'item_id' => 'integer',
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

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }
}
