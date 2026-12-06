<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $database = true;

        try {
            DB::select('SELECT 1');
        } catch (\Throwable) {
            $database = false;
        }

        $payload = [
            'status' => $database ? 'ok' : 'degraded',
            'database' => $database,
            'time' => now()->toIso8601String(),
        ];

        // Detailed infrastructure data is for the admin session only.
        if ($request->user()?->role !== 'admin') {
            return response()->json($payload);
        }

        $queue = 0;

        try {
            if (DB::getSchemaBuilder()->hasTable('jobs')) {
                $queue = (int) DB::table('jobs')->count();
            }
        } catch (\Throwable) {
            $queue = -1;
        }

        $backups = glob(rtrim((string) config('backup.path'), '/\\').DIRECTORY_SEPARATOR.'sqlgochi-*.sql.gz') ?: [];
        usort($backups, fn (string $a, string $b): int => filemtime($b) <=> filemtime($a));
        $lastBackup = $backups[0] ?? null;
        $freeBytes = @disk_free_space(storage_path('app')) ?: 0;
        $totalBytes = @disk_total_space(storage_path('app')) ?: 0;

        return response()->json(array_merge($payload, [
            'app' => config('app.name'),
            'environment' => app()->environment(),
            'queue_pending' => $queue,
            'last_backup_at' => $lastBackup !== null ? date(DATE_ATOM, (int) filemtime($lastBackup)) : null,
            'disk_free_mb' => (int) round($freeBytes / 1048576),
            'disk_total_mb' => (int) round($totalBytes / 1048576),
        ]));
    }
}
