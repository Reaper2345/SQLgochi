<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Symfony\Component\Process\Process;

class RestoreDatabase extends Command
{
    protected $signature = 'db:restore {file : Имя файла из storage/app/backups или полный путь} {--force : Без подтверждения}';

    protected $description = 'Восстанавливает базу из gzip-дампа, созданного db:backup';

    public function handle(): int
    {
        $path = $this->resolvePath((string) $this->argument('file'));

        if ($path === null) {
            $this->error('Файл не найден или не похож на дамп SQLgochi.');

            return self::FAILURE;
        }

        if (! $this->option('force') && ! $this->confirm('Восстановление перезапишет текущую базу. Продолжить?')) {
            $this->warn('Отменено.');

            return self::FAILURE;
        }

        $connection = config('database.connections.mysql');
        $database = (string) ($connection['database'] ?? '');
        $binary = (string) config('backup.mysql_binary', 'mysql');

        $temp = tempnam(sys_get_temp_dir(), 'sqlgochi-restore-');

        if ($temp === false) {
            $this->error('Не удалось создать временный файл.');

            return self::FAILURE;
        }

        $in = gzopen($path, 'rb');
        $out = fopen($temp, 'wb');

        if ($in === false || $out === false) {
            $this->error('Не удалось прочитать дамп.');

            return self::FAILURE;
        }

        while (! gzeof($in)) {
            fwrite($out, (string) gzread($in, 65536));
        }

        gzclose($in);
        fclose($out);

        $process = new Process([
            $binary,
            '--host='.($connection['host'] ?? '127.0.0.1'),
            '--port='.($connection['port'] ?? '3306'),
            '--user='.($connection['username'] ?? 'root'),
            $database,
        ]);
        $process->setInput(fopen($temp, 'rb'));
        $process->setEnv(['MYSQL_PWD' => (string) ($connection['password'] ?? '')]);
        $process->setTimeout(900);
        $process->run();

        @unlink($temp);

        if (! $process->isSuccessful()) {
            $this->error('mysql завершился с ошибкой: '.trim($process->getErrorOutput()));

            return self::FAILURE;
        }

        $this->info('База восстановлена из '.basename($path));

        return self::SUCCESS;
    }

    private function resolvePath(string $file): ?string
    {
        $candidate = str_contains($file, DIRECTORY_SEPARATOR) || str_contains($file, '/')
            ? $file
            : rtrim((string) config('backup.path'), '/\\').DIRECTORY_SEPARATOR.$file;

        $real = realpath($candidate);

        if ($real === false || ! is_file($real)) {
            return null;
        }

        if (! str_ends_with($real, '.sql.gz') || ! str_contains(basename($real), 'sqlgochi-')) {
            return null;
        }

        return $real;
    }
}
