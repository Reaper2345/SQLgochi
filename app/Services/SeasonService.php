<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class SeasonService
{
    public function startsAt(): Carbon
    {
        return now()->startOfMonth();
    }

    public function endsAt(): Carbon
    {
        return now()->endOfMonth();
    }

    public function label(): string
    {
        return $this->monthLabel((int) now()->month).' '.now()->year;
    }

    private function monthLabel(int $month): string
    {
        return [
            1 => 'январь', 2 => 'февраль', 3 => 'март', 4 => 'апрель',
            5 => 'май', 6 => 'июнь', 7 => 'июль', 8 => 'август',
            9 => 'сентябрь', 10 => 'октябрь', 11 => 'ноябрь', 12 => 'декабрь',
        ][$month] ?? '';
    }

    /**
     * Очки сезона: сумма наград за завершённые заказы в текущем месяце.
     *
     * @return Collection<int, array{id: int, name: string, points: float, completed: int, avatar_url: string|null}>
     */
    public function leaders(int $limit = 10): Collection
    {
        $rows = Order::query()
            ->where('status', 'completed')
            ->whereNotNull('user_id')
            ->whereNotIn('user_id', User::query()->where('is_banned', true)->select('id'))
            ->whereBetween('updated_at', [$this->startsAt(), $this->endsAt()])
            ->selectRaw('user_id, COUNT(*) as completed, SUM(reward) as points')
            ->groupBy('user_id')
            ->orderByDesc('points')
            ->limit($limit)
            ->get();

        $users = User::whereIn('id', $rows->pluck('user_id'))->get(['id', 'name', 'avatar_path'])->keyBy('id');

        return $rows->map(function ($row) use ($users): array {
            $user = $users->get($row->user_id);

            return [
                'id' => (int) $row->user_id,
                'name' => $user?->name ?? 'Архитектор',
                'points' => (float) $row->points,
                'completed' => (int) $row->completed,
                'avatar_url' => $user?->avatar_url,
            ];
        });
    }

    /**
     * Итоги прошлых сезонов (по одному победителю на месяц).
     *
     * @return array<int, array{label: string, points: float, completed: int, winner: string|null}>
     */
    public function history(int $months = 3): array
    {
        $history = [];

        for ($offset = 1; $offset <= $months; $offset++) {
            $start = now()->subMonthsNoOverflow($offset)->startOfMonth();
            $end = $start->copy()->endOfMonth();

            $top = Order::query()
                ->where('status', 'completed')
                ->whereNotNull('user_id')
                ->whereNotIn('user_id', User::query()->where('is_banned', true)->select('id'))
                ->whereBetween('updated_at', [$start, $end])
                ->selectRaw('user_id, COUNT(*) as completed, SUM(reward) as points')
                ->groupBy('user_id')
                ->orderByDesc('points')
                ->first();

            $history[] = [
                'label' => $this->monthLabel((int) $start->month).' '.$start->year,
                'points' => (float) ($top->points ?? 0),
                'completed' => (int) ($top->completed ?? 0),
                'winner' => $top === null ? null : User::find($top->user_id)?->name,
            ];
        }

        return $history;
    }

    /**
     * @return array{points: float, completed: int, place: int|null}
     */
    public function statsFor(User $user): array
    {
        $points = (float) Order::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('updated_at', [$this->startsAt(), $this->endsAt()])
            ->sum('reward');

        $completed = Order::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('updated_at', [$this->startsAt(), $this->endsAt()])
            ->count();

        $place = $this->leaders(100)->search(fn (array $row): bool => $row['id'] === $user->id);

        return [
            'points' => $points,
            'completed' => $completed,
            'place' => $place === false ? null : $place + 1,
        ];
    }
}
