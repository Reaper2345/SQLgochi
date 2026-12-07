<?php

namespace App\Http\Controllers;

use App\Models\PushSubscription;
use App\Rules\SafePushEndpoint;
use App\Services\PushService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    public function store(Request $request, PushService $push): RedirectResponse
    {
        abort_if($push->publicKey() === null, 409, 'Push-уведомления не настроены на сервере.');

        $data = $request->validate([
            'endpoint' => ['required', 'string', 'max:2000', new SafePushEndpoint()],
            'public_key' => ['required', 'string', 'max:255'],
            'auth_token' => ['required', 'string', 'max:255'],
            'content_encoding' => ['nullable', 'string', 'in:aesgcm,aes128gcm'],
        ]);

        $user = $request->user();

        // The browser subscription belongs to the account that is signed in now.
        // Reassigning it prevents a previous account from receiving the new
        // account's push notifications on a shared browser profile.
        PushSubscription::query()
            ->where('endpoint', $data['endpoint'])
            ->where('user_id', '!=', $user->id)
            ->delete();

        $user->pushSubscriptions()->updateOrCreate(
            ['endpoint' => $data['endpoint']],
            [
                'public_key' => $data['public_key'],
                'auth_token' => $data['auth_token'],
                'content_encoding' => $data['content_encoding'] ?? 'aesgcm',
            ],
        );

        return back()->with('success', 'Push-уведомления включены.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'endpoint' => ['required', 'string', 'max:2000'],
        ]);

        $request->user()->pushSubscriptions()->where('endpoint', $data['endpoint'])->delete();

        return back()->with('success', 'Push-уведомления отключены.');
    }
}
