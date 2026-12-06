<?php

require dirname(__DIR__).'/vendor/autoload.php';

$app = require dirname(__DIR__).'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$email = (string) ($argv[1] ?? '');
$password = (string) ($argv[2] ?? '');
$user = App\Models\User::where('email', $email)->first();

if (($argv[3] ?? '') === 'reset' && $user !== null) {
    $user->forceFill(['password' => Illuminate\Support\Facades\Hash::make($password)])->save();
    $user->refresh();
    echo 'reset=OK'.PHP_EOL;
}

echo 'db='.config('database.connections.mysql.database').PHP_EOL;
echo 'env='.app()->environment().PHP_EOL;
echo 'user='.($user?->email ?? 'missing').PHP_EOL;
echo 'role='.($user?->role ?? '-').PHP_EOL;
echo 'banned='.(int) ($user?->is_banned ?? 0).PHP_EOL;
echo 'verified='.($user?->email_verified_at?->toIso8601String() ?? 'no').PHP_EOL;
echo 'hash='.($user !== null && Illuminate\Support\Facades\Hash::check($password, $user->password) ? 'OK' : 'FAIL').PHP_EOL;
echo 'password_verify='.($user !== null && password_verify($password, $user->password) ? 'OK' : 'FAIL').PHP_EOL;

$fresh = Illuminate\Support\Facades\Hash::make('testpassword123');
echo 'make_check='.(Illuminate\Support\Facades\Hash::check('testpassword123', $fresh) ? 'OK' : 'FAIL').PHP_EOL;
echo 'stored_prefix='.($user !== null ? substr((string) $user->password, 0, 20) : '-').PHP_EOL;
