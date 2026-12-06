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
        'species_id',
        'type',
        'name',
        'hunger',
        'happiness',
        'last_decay_at',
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
            'last_decay_at' => 'datetime',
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

    public function stageLabel(): string
    {
        return match (true) {
            $this->level >= 10 => 'Мастер',
            $this->level >= 6 => 'Взрослый',
            $this->level >= 3 => 'Подросток',
            default => 'Детёныш',
        };
    }

    public function nextStageLevel(): int
    {
        return match (true) {
            $this->level >= 10 => 10,
            $this->level >= 6 => 10,
            $this->level >= 3 => 6,
            default => 3,
        };
    }

    public function species(): BelongsTo
    {
        return $this->belongsTo(PetSpecies::class, 'species_id');
    }

    /**
     * XP needed to reach the next level (matches the dashboard progress bar).
     */
    public function experienceForNextLevel(): int
    {
        return max(1, $this->level) * 250;
    }

    /**
     * Adds experience and levels the pet up as often as the curve allows.
     *
     * @return int number of levels gained
     */
    public function gainExperience(int $amount): int
    {
        $this->experience += max(0, $amount);
        $levels = 0;

        while ($this->experience >= $this->experienceForNextLevel()) {
            $this->experience -= $this->experienceForNextLevel();
            $this->level++;
            $levels++;
        }

        return $levels;
    }
}
