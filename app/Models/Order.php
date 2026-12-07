<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'reward',
        'target_schema',
        'trap_blocks',
        'user_schema',
        'sandbox_schema',
        'status',
        'difficulty',
        'is_competitive',
        'spawned_at',
        'expires_at',
        'source_order_id',
    ];

    protected function casts(): array
    {
        return [
            'reward' => 'decimal:2',
            'target_schema' => 'array',
            'trap_blocks' => 'array',
            'user_schema' => 'array',
            'is_competitive' => 'boolean',
            'spawned_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(OrderAttempt::class);
    }

    public function sourceOrder(): BelongsTo
    {
        return $this->belongsTo(self::class, 'source_order_id');
    }
}
