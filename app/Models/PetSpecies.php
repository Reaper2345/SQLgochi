<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PetSpecies extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'name',
        'rarity',
        'description',
        'sprite_type',
        'sort_order',
        'is_active',
        'is_admin_only',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_admin_only' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function pets(): HasMany
    {
        return $this->hasMany(Pet::class, 'species_id');
    }
}
