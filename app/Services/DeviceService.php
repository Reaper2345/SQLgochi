<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserDevice;
use Illuminate\Http\Request;

class DeviceService
{
    public const COOKIE = 'sqlgochi_device';

    /**
     * Запоминает устройство текущего пользователя (идемпотентно).
     */
    public function track(User $user, Request $request): ?UserDevice
    {
        $deviceId = (string) $request->cookie(self::COOKIE);

        if ($deviceId === '' || strlen($deviceId) > 64) {
            return null;
        }

        return UserDevice::updateOrCreate(
            ['user_id' => $user->id, 'device_id' => $deviceId],
            [
                'ip' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
                'last_seen_at' => now(),
            ],
        );
    }

    /**
     * Аккаунты считаются связанными, если делят устройство (или IP при включённой опции).
     */
    public function linked(User $first, User $second): bool
    {
        if ($first->id === $second->id) {
            return false;
        }

        $firstDevices = UserDevice::where('user_id', $first->id)->pluck('device_id');

        if ($firstDevices->isEmpty()) {
            return false;
        }

        $sharedDevice = UserDevice::where('user_id', $second->id)
            ->whereIn('device_id', $firstDevices)
            ->exists();

        if ($sharedDevice) {
            return true;
        }

        if (! (bool) config('economy.auction.block_shared_ip', false)) {
            return false;
        }

        $firstIps = UserDevice::where('user_id', $first->id)->whereNotNull('ip')->pluck('ip')->unique();

        return $firstIps->isNotEmpty()
            && UserDevice::where('user_id', $second->id)
                ->whereIn('ip', $firstIps)
                ->exists();
    }

    /**
     * @return array<int, int>
     */
    public function linkedUserIds(User $user): array
    {
        $devices = UserDevice::where('user_id', $user->id)->pluck('device_id');

        if ($devices->isEmpty()) {
            return [];
        }

        return UserDevice::whereIn('device_id', $devices)
            ->where('user_id', '!=', $user->id)
            ->distinct()
            ->pluck('user_id')
            ->map(fn ($id): int => (int) $id)
            ->all();
    }
}
