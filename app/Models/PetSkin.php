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
        'layer_type',
        'rarity',
        'is_admin_only',
        'image_path',
        'svg_content',
    ];

    protected function casts(): array
    {
        return ['is_admin_only' => 'boolean'];
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_skins')
            ->withPivot('is_equipped');
    }
}
