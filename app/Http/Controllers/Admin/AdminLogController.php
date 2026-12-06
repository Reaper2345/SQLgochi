<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminLogController extends Controller
{
    public function index(Request $request): Response
    {
        $sort = in_array($request->query('sort'), ['id', 'created_at', 'action'], true)
            ? (string) $request->query('sort')
            : 'id';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';

        $logs = AdminLog::query()
            ->with('admin:id,name')
            ->orderBy($sort, $dir)
            ->paginate(30)
            ->through(fn (AdminLog $log): array => [
                'id' => $log->id,
                'action' => $log->action,
                'description' => $log->description,
                'admin' => $log->admin?->name ?? 'система',
                'target' => $log->target_type === null ? null : [
                    'type' => $log->target_type,
                    'id' => $log->target_id,
                ],
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Logs', [
            'logs' => $logs,
            'sorts' => ['sort' => $sort, 'dir' => $dir],
        ]);
    }
}
