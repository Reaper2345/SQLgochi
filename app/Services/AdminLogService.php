<?php

namespace App\Services;

use App\Models\AdminLog;
use App\Models\User;

class AdminLogService
{
    public function record(
        ?User $admin,
        string $action,
        string $description,
        ?string $targetType = null,
        ?int $targetId = null,
        array $meta = [],
    ): AdminLog {
        return AdminLog::create([
            'admin_id' => $admin?->id,
            'action' => $action,
            'description' => $description,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'meta' => $meta === [] ? null : $meta,
            'created_at' => now(),
        ]);
    }
}
