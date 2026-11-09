<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class PetSkin extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'type',
        'rarity',
        'image_path',
    ];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_skins')
            ->withPivot('is_equipped');
    }
}
