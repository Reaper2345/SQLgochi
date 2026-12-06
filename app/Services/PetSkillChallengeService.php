<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Server-issued, single-use skill-check challenge.
 *
 * The client renders the same target but the resulting pet action is decided
 * here from the submitted angle. A request can no longer just claim
 * "success_level=perfect"; it must present a fresh challenge that was issued
 * to the same user and has not been consumed yet.
 */
class PetSkillChallengeService
{
    private const PREFIX = 'pet-skill:';

    private const PERFECT_PREFIX = 'pet-skill-perfect:';

    public const TTL_SECONDS = 60;

    public const PERFECT_HALF = 12.0;

    public const GOOD_HALF = 30.0;

    public const MAX_PERFECT_PER_WINDOW = 10;

    /**
     * @return array{challenge: string, target: float, direction: string, expires_in: int}
     */
    public function start(User $user, string $action = 'feed'): array
    {
        $id = Str::random(40);
        $target = round(30 + (random_int(0, 30000) / 100), 2);
        $direction = random_int(0, 99) < 25 ? 'ccw' : 'cw';

        Cache::put(
            self::PREFIX.$user->id.':'.$id,
            ['target' => $target, 'action' => $action],
            self::TTL_SECONDS,
        );

        return [
            'challenge' => $id,
            'target' => $target,
            'direction' => $direction,
            'expires_in' => self::TTL_SECONDS,
        ];
    }

    /**
     * @return array{level: string, target: float, angle: float}|null
     */
    public function consume(User $user, string $challenge, float $angle): ?array
    {
        $key = self::PREFIX.$user->id.':'.$challenge;
        $payload = Cache::pull($key);

        if (! is_array($payload) || ! isset($payload['target'])) {
            return null;
        }

        $target = (float) $payload['target'];
        $distance = abs(fmod($angle - $target + 540, 360) - 180);

        if ($distance <= self::PERFECT_HALF) {
            $level = 'perfect';
        } elseif ($distance <= self::GOOD_HALF) {
            $level = 'good';
        } else {
            $level = 'miss';
        }

        // A modified client could always submit the exact target. Cap the
        // number of perfectly-timed feeds in a rolling window so that it
        // cannot turn into a guaranteed source of perfect results.
        if ($level === 'perfect') {
            $perfectKey = self::PERFECT_PREFIX.$user->id;
            $perfects = (int) Cache::get($perfectKey, 0);

            if ($perfects >= self::MAX_PERFECT_PER_WINDOW) {
                $level = 'good';
            } else {
                Cache::put($perfectKey, $perfects + 1, 600);
            }
        }

        return [
            'level' => $level,
            'target' => $target,
            'angle' => $angle,
        ];
    }
}
