<?php

namespace App\Services;

use App\Models\Pet;

class PetCareService
{
    /**
     * Ленивое падение сытости и настроения с течением времени.
     * Возвращает true, если состояние изменилось.
     */
    public function decay(Pet $pet): bool
    {
        if ($pet->is_dead) {
            return false;
        }

        $now = now();

        if ($pet->last_decay_at === null) {
            $pet->forceFill(['last_decay_at' => $now])->save();

            return false;
        }

        $hours = min(
            (int) config('economy.care.max_hours', 48),
            (int) floor($pet->last_decay_at->diffInHours($now)),
        );

        if ($hours < 1) {
            return false;
        }

        $hungerLoss = $hours * (int) config('economy.care.hunger_per_hour', 3);
        $happinessLoss = $hours * (int) config('economy.care.happiness_per_hour', 2);

        $pet->forceFill([
            'hunger' => max(0, (int) $pet->hunger - $hungerLoss),
            'happiness' => max(0, (int) $pet->happiness - $happinessLoss),
            'last_decay_at' => $now,
        ])->save();

        return true;
    }

    /**
     * @return array{key: string, label: string, tone: string}
     */
    public function status(Pet $pet): array
    {
        $hunger = (int) $pet->hunger;
        $happiness = (int) $pet->happiness;

        if ($hunger <= 0 || $happiness <= 0) {
            return ['key' => 'critical', 'label' => 'истощён', 'tone' => 'text-[#e0a8a2]'];
        }

        if ($hunger < 20 || $happiness < 20) {
            return ['key' => 'neglected', 'label' => 'запущен', 'tone' => 'text-[#e0cb96]'];
        }

        if ($hunger < 45 || $happiness < 45) {
            return ['key' => 'hungry', 'label' => 'проголодался', 'tone' => 'text-[#cfc3dd]'];
        }

        return ['key' => 'fine', 'label' => 'в порядке', 'tone' => 'text-[#b3c4a6]'];
    }
}
