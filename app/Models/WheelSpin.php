<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WheelSpin extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'prize_key',
        'prize_label',
        'prize_type',
        'rarity',
        'cost',
        'payload',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'cost' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
