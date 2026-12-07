<?php

namespace App\Actions\Fortify;

use App\Models\User;
use App\Rules\AllowedEmailDomain;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    /**
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        $email = Str::lower(trim((string) ($input['email'] ?? '')));

        Validator::make(
            array_merge($input, ['email' => $email]),
            [
                'name' => ['required', 'string', 'max:255'],
                'email' => [
                    'required',
                    'string',
                    'email',
                    'max:255',
                    Rule::unique(User::class),
                    new AllowedEmailDomain(),
                ],
                'password' => ['required', 'string', 'confirmed', Password::defaults()],
                'rules_accepted' => ['required', 'accepted'],
            ],
            [
                'email.unique' => 'Эта почта уже зарегистрирована.',
                'email.email' => 'Введите корректный email.',
                'password.confirmed' => 'Пароли не совпадают.',
                'rules_accepted.required' => 'Прочитайте и примите правила биржи.',
                'rules_accepted.accepted' => 'Без согласия с правилами регистрация невозможна.',
            ],
        )->validate();

        return User::create([
            'name' => $input['name'],
            'email' => $email,
            'password' => Hash::make($input['password']),
            'balance' => (float) config('economy.starting_balance', 1500),
            'rules_accepted_at' => now(),
        ]);
    }
}
