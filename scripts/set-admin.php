<?php

require dirname(__DIR__).'/vendor/autoload.php';

$app = require dirname(__DIR__).'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$email = hex2bin((string) ($argv[1] ?? ''));
$password = hex2bin((string) ($argv[2] ?? ''));
$name = hex2bin((string) ($argv[3] ?? ''));

if ($email === false || $password === false || $name === false || $email === '' || $password === '' || $name === '') {
    fwrite(STDERR, "invalid hex arguments\n");
    exit(1);
}

$user = App\Models\User::where('email', 'admin@sqlgochi.local')->first()
    ?? App\Models\User::where('role', 'admin')->orderBy('id')->first();

if ($user === null) {
    fwrite(STDERR, "admin user not found\n");
    exit(1);
}

$other = App\Models\User::where('email', $email)->whereKeyNot($user->id)->first();

if ($other !== null) {
    fwrite(STDERR, "target email is already used by another account\n");
    exit(1);
}

$user->forceFill([
    'name' => $name,
    'email' => $email,
    'password' => Illuminate\Support\Facades\Hash::make($password),
    'role' => 'admin',
    'email_verified_at' => now(),
    'is_banned' => false,
    'ban_reason' => null,
])->save();

file_put_contents(
    '/root/sqlgochi-credentials.txt',
    "ADMIN_EMAIL={$email}\nADMIN_PASSWORD={$password}\nADMIN_NAME={$name}\n",
);
chmod('/root/sqlgochi-credentials.txt', 0600);

echo 'email='.$user->email.PHP_EOL;
echo 'name='.$user->name.PHP_EOL;
echo 'role='.$user->role.PHP_EOL;
echo 'verified='.($user->email_verified_at?->toIso8601String() ?? 'no').PHP_EOL;
echo 'hash='.(Illuminate\Support\Facades\Hash::check($password, $user->password) ? 'OK' : 'FAIL').PHP_EOL;
