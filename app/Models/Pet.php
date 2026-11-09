<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pet extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'type',
        'name',
        'hunger',
        'happiness',
        'level',
        'experience',
        'is_active',
        'is_dead',
    ];

    protected function casts(): array
    {
        return [
            'hunger' => 'integer',
            'happiness' => 'integer',
            'level' => 'integer',
            'experience' => 'integer',
            'is_active' => 'boolean',
            'is_dead' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
