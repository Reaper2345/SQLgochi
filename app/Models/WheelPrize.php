<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WheelPrize extends Model
{
    use HasFactory;

    protected $fillable = [
        'wheel_slug',
        'prize_type',
        'prize_id',
        'amount',
        'weight',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'weight' => 'integer',
            'amount' => 'integer',
        ];
    }

    public function scopeWheel(Builder $query, string $slug): Builder
    {
        return $query->where('wheel_slug', $slug)->where('is_active', true)->where('weight', '>', 0);
    }

    public function skin(): ?PetSkin
    {
        return $this->prize_type === 'skin' ? PetSkin::find($this->prize_id) : null;
    }

    public function species(): ?PetSpecies
    {
        return $this->prize_type === 'pet' ? PetSpecies::find($this->prize_id) : null;
    }
}
