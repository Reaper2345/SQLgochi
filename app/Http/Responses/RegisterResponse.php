<?php

namespace App\Http\Responses;

use App\Services\EmailVerificationService;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;

class RegisterResponse implements RegisterResponseContract
{
    /**
     * Issues the 6-digit code and sends the player to the verification screen.
     */
    public function toResponse($request)
    {
        $user = $request->user();

        if ($user !== null) {
            app(EmailVerificationService::class)->issue($user);
        }

        return $request->wantsJson()
            ? response()->json(['two_factor' => false], 201)
            : redirect('/email/verify');
    }
}
