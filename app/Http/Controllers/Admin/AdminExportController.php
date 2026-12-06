<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminExportController extends Controller
{
    /**
     * Neutralise spreadsheet formulas: a display name like "=HYPERLINK(...)"
     * must never execute when an admin opens the export in Excel.
     */
    private function csvValue(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        $trimmed = ltrim($value);

        if ($trimmed !== '' && in_array($trimmed[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }

    public function orders(): StreamedResponse
    {
        return response()->streamDownload(function (): void {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, [
                'ID', 'Пользователь', 'Email', 'Название', 'Сложность',
                'Статус', 'Награда', 'Создан', 'Завершён',
            ], ';');

            Order::query()
                ->with('user:id,name,email')
                ->orderBy('id')
                ->chunk(500, function ($orders) use ($out): void {
                    foreach ($orders as $order) {
                        fputcsv($out, [
                            $order->id,
                            $this->csvValue($order->user?->name ?? '—'),
                            $this->csvValue($order->user?->email ?? '—'),
                            $this->csvValue($order->title),
                            $order->difficulty,
                            $order->status,
                            number_format((float) $order->reward, 2, '.', ''),
                            $order->created_at?->format('Y-m-d H:i'),
                            $order->updated_at?->format('Y-m-d H:i'),
                        ], ';');
                    }
                });

            fclose($out);
        }, 'orders-'.now()->format('Y-m-d').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function users(): StreamedResponse
    {
        return response()->streamDownload(function (): void {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, [
                'ID', 'Имя', 'Email', 'Роль', 'Баланс', 'Питомцев',
                'Заказов завершено', 'Зарегистрирован',
            ], ';');

            User::query()
                ->withCount(['pets', 'orders as completed_orders_count' => fn ($query) => $query->where('status', 'completed')])
                ->orderBy('id')
                ->chunk(500, function ($users) use ($out): void {
                    foreach ($users as $user) {
                        fputcsv($out, [
                            $user->id,
                            $this->csvValue($user->name),
                            $this->csvValue($user->email),
                            $this->csvValue($user->role ?? 'user'),
                            number_format((float) $user->balance, 2, '.', ''),
                            $user->pets_count,
                            $user->completed_orders_count,
                            $user->created_at?->format('Y-m-d H:i'),
                        ], ';');
                    }
                });

            fclose($out);
        }, 'users-'.now()->format('Y-m-d').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
