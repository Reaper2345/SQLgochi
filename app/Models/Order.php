<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        'status',
        'difficulty',
    ];

    protected function casts(): array
    {
        return [
            'reward' => 'decimal:2',
            'target_schema' => 'array',
            'trap_blocks' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
