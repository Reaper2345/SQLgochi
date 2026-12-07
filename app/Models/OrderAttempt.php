<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderAttempt extends Model
{
    protected $fillable = [
        'order_id',
        'user_id',
        'user_schema',
        'sandbox_schema',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'user_schema' => 'array',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
