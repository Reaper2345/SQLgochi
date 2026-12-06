<?php

return [
    // Путь к mysqldump. На Windows/OSPanel укажите полный путь.
    'dump_binary' => env('DB_DUMP_BINARY', 'mysqldump'),

    'mysql_binary' => env('DB_RESTORE_BINARY', 'mysql'),

    'path' => env('DB_BACKUP_PATH', storage_path('app/backups')),

    'keep' => (int) env('DB_BACKUP_KEEP', 7),
];
