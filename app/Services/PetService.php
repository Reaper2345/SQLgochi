<?php

namespace App\Services;

use App\Models\Pet;

/**
 * The care loop: every pet action resolves to a stat delta.
 *
 * `hunger` is satiety — a higher number means a fuller pet.
 */
class PetService
{
    public const ACTIONS = ['feed', 'play', 'wash'];

    public const LEVELS = ['perfect', 'good', 'miss'];

    /**
     * @return array{action: string, level: string, hunger: int, happiness: int, hunger_delta: int, happiness_delta: int, message: string}
     */
    public function apply(Pet $pet, string $action, string $level = 'good'): array
    {
        [$hungerDelta, $happinessDelta, $message] = $this->effects($action, $level);

        $beforeHunger = $pet->hunger;
        $beforeHappiness = $pet->happiness;

        $pet->hunger = $this->clamp($pet->hunger + $hungerDelta);
        $pet->happiness = $this->clamp($pet->happiness + $happinessDelta);
        $pet->save();

        return [
            'action' => $action,
            'level' => $level,
            'hunger' => $pet->hunger,
            'happiness' => $pet->happiness,
            'hunger_delta' => $pet->hunger - $beforeHunger,
            'happiness_delta' => $pet->happiness - $beforeHappiness,
            'message' => $message,
        ];
    }

    /**
     * @return array{0: int, 1: int, 2: string}
     */
    private function effects(string $action, string $level): array
    {
        if ($action === 'feed') {
            return match ($level) {
                'perfect' => [30, 10, 'Идеальное кормление! Голод +30, настроение +10.'],
                'good' => [15, 0, 'Неплохо: кот поел, голод +15.'],
                default => [5, -10, 'Кот обиделся! Голод +5, настроение −10.'],
            };
        }

        if ($action === 'play') {
            return [-10, 20, 'Кот поиграл: настроение +20, голод −10.'];
        }

        return [-5, 15, 'Кот помыт: настроение +15, голод −5.'];
    }

    private function clamp(int $value): int
    {
        return max(0, min(100, $value));
    }
}
