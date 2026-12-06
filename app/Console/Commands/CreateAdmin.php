<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Validator;

class CreateAdmin extends Command
{
    protected $signature = 'admin:create
        {email : Email администратора}
        {--name= : Отображаемое имя}
        {--password= : Пароль (если не указан — будет сгенерирован)}';

    protected $description = 'Создаёт подтверждённого администратора без демо-пароля';

    public function handle(): int
    {
        $email = Str::lower(trim((string) $this->argument('email')));
        $name = trim((string) ($this->option('name') ?: 'Administrator'));
        $password = (string) ($this->option('password') ?: Str::password(20));

        $validator = Validator::make(
            ['email' => $email, 'name' => $name, 'password' => $password],
            [
                'email' => ['required', 'email', 'max:255'],
                'name' => ['required', 'string', 'max:255'],
                'password' => ['required', 'string', 'min:12'],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        if (User::where('email', $email)->exists()) {
            $this->error('Пользователь с таким email уже существует.');

            return self::FAILURE;
        }

        $user = new User();
        $user->forceFill([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make($password),
            'role' => 'admin',
            'email_verified_at' => now(),
            'balance' => 0,
        ])->save();

        $this->info('Администратор создан.');
        $this->line('Email: '.$email);

        if ($this->option('password') === null) {
            $this->warn('Сгенерированный пароль (сохраните сейчас): '.$password);
        }

        return self::SUCCESS;
    }
}
