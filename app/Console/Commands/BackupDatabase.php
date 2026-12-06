<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Console\Command;
use Symfony\Component\Process\Process;

class BackupDatabase extends Command
{
    protected $signature = 'db:backup {--keep= : Сколько последних дампов оставить}';

    protected $description = 'Создаёт gzip-дамп базы данных и удаляет старые копии';

    public function handle(): int
    {
        $connection = config('database.connections.mysql');
        $binary = (string) config('backup.dump_binary');
        $directory = (string) config('backup.path');
        $keep = max(1, (int) ($this->option('keep') ?: config('backup.keep', 7)));

        if (! is_dir($directory) && ! mkdir($directory, 0755, true) && ! is_dir($directory)) {
            $this->error("Не удалось создать каталог {$directory}");
            $this->notifyAdmins("Не удалось создать каталог бэкапов: {$directory}");

            return self::FAILURE;
        }

        $database = (string) ($connection['database'] ?? '');
        $file = rtrim($directory, '/\\').DIRECTORY_SEPARATOR.'sqlgochi-'.now()->format('Ymd-His').'.sql.gz';

        $command = [
            $binary,
            '--host='.($connection['host'] ?? '127.0.0.1'),
            '--port='.($connection['port'] ?? '3306'),
            '--user='.($connection['username'] ?? 'root'),
            '--single-transaction',
            '--quick',
            '--skip-lock-tables',
            '--routines',
            '--no-tablespaces',
            $database,
        ];

        $process = new Process($command);
        $process->setTimeout(600);
        $process->setEnv(['MYSQL_PWD' => (string) ($connection['password'] ?? '')]);

        $handle = gzopen($file, 'wb9');

        if ($handle === false) {
            $this->error("Не удалось открыть {$file}");

            return self::FAILURE;
        }

        $process->run(function (string $type, string $buffer) use ($handle): void {
            if ($type === Process::OUT) {
                gzwrite($handle, $buffer);
            }
        });

        gzclose($handle);

        if (! $process->isSuccessful()) {
            @unlink($file);
            $message = trim($process->getErrorOutput()) ?: 'неизвестная ошибка';
            $this->error('mysqldump завершился с ошибкой: '.$message);
            $this->notifyAdmins('Бэкап БД не создан: '.$message);

            return self::FAILURE;
        }

        $this->prune($directory, $keep);

        $size = is_file($file) ? round(filesize($file) / 1024, 1) : 0;
        $this->info("Бэкап готов: {$file} ({$size} КБ)");

        return self::SUCCESS;
    }

    private function notifyAdmins(string $message): void
    {
        try {
            User::query()->where('role', 'admin')->limit(5)->get()->each(
                fn (User $admin) => app(NotificationService::class)->push(
                    $admin->id,
                    'backup_failed',
                    'Бэкап БД не создан',
                    $message,
                ),
            );
        } catch (\Throwable) {
            // Алерт не должен скрывать исходную ошибку.
        }
    }

    private function prune(string $directory, int $keep): void
    {
        $files = glob(rtrim($directory, '/\\').DIRECTORY_SEPARATOR.'sqlgochi-*.sql.gz') ?: [];
        usort($files, fn (string $a, string $b): int => filemtime($b) <=> filemtime($a));

        foreach (array_slice($files, $keep) as $old) {
            @unlink($old);
        }
    }
}
