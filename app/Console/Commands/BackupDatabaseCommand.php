<?php

namespace App\Console\Commands;

use App\Services\AdminAuditService;
use Google\Client;
use Google\Service\Drive;
use Google\Service\Drive\DriveFile;
use Google\Service\Exception as GoogleServiceException;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PDO;

class BackupDatabaseCommand extends Command
{
    private const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';

    protected $signature = 'miguna:backup-db
        {--keep= : Retention days for local and remote backups (defaults to BACKUP_RETENTION_DAYS or 14)}
        {--skip-upload : Keep backup locally only without uploading to Google Drive}
        {--dry-run : Show what would be backed up without writing or uploading files}';

    protected $description = 'Create a gzipped SQL database backup in private storage and upload it to Google Drive (DRIVE_FILE scope).';

    public function handle(AdminAuditService $auditService): int
    {
        $keepDays = max(1, (int) ($this->option('keep') ?: config('services.google_backup.retention_days', 14)));
        $skipUpload = (bool) $this->option('skip-upload');
        $dryRun = (bool) $this->option('dry-run');

        $connection = DB::connection();
        $driver = $connection->getDriverName();
        $timestamp = Carbon::now('Asia/Jakarta')->format('Ymd-His');
        $filename = "miguna-db-{$timestamp}.sql.gz";
        $backupDir = storage_path('app/private/backups');
        $fullPath = $backupDir.DIRECTORY_SEPARATOR.$filename;

        $configuredFolderId = trim((string) config('services.google_backup.folder_id', ''));
        $folderName = trim((string) config('services.google_backup.folder_name', 'Miguna DB Backups')) ?: 'Miguna DB Backups';

        if ($dryRun) {
            $tables = $this->listTables($connection->getPdo(), $driver);
            $hasCreds = $this->hasDriveBackupCredentials();
            $this->info('Dry run: '.count($tables)." tabel akan dibackup ke {$filename} (retensi {$keepDays} hari, folder Drive: ".($configuredFolderId !== '' ? 'terkonfigurasi' : 'otomatis/belum diisi').', kredensial OAuth backup: '.($hasCreds ? 'siap' : 'belum lengkap').').');

            return self::SUCCESS;
        }

        try {
            if (! is_dir($backupDir) && ! mkdir($backupDir, 0750, true) && ! is_dir($backupDir)) {
                throw new \RuntimeException("Tidak dapat membuat direktori backup privat: {$backupDir}");
            }

            $bytes = $this->exportDatabaseToGzip($connection->getPdo(), $driver, $fullPath);
            if ($bytes <= 0 || ! file_exists($fullPath)) {
                throw new \RuntimeException('File backup kosong atau gagal ditulis.');
            }

            $checksum = hash_file('sha256', $fullPath) ?: '';
            $this->info("Backup lokal selesai: {$filename} ({$bytes} bytes, sha256: ".substr($checksum, 0, 12).'...).');

            $uploadedFileId = null;
            $resolvedFolderId = null;

            if (! $skipUpload) {
                if (! $this->hasDriveBackupCredentials()) {
                    Log::warning('miguna:backup-db: Kredensial Google Drive backup (GOOGLE_BACKUP_REFRESH_TOKEN) belum lengkap; backup hanya disimpan lokal privat.');
                    $this->warn('Kredensial Google Drive untuk backup belum lengkap — backup disimpan lokal privat saja.');
                } else {
                    [$uploadedFileId, $resolvedFolderId] = $this->uploadToGoogleDrive($fullPath, $filename, $configuredFolderId, $folderName, $keepDays);
                    if ($uploadedFileId !== null) {
                        $this->info("Upload Google Drive berhasil (file ID: {$uploadedFileId}, folder ID: {$resolvedFolderId}).");
                    } else {
                        $this->warn('Kredensial Google Drive untuk backup belum lengkap — backup disimpan lokal privat saja.');
                    }
                }
            }

            $prunedLocal = $this->pruneLocalBackups($backupDir, $keepDays);
            if ($prunedLocal > 0) {
                $this->info("Rotasi retensi lokal menghapus {$prunedLocal} arsip lama.");
            }

            Log::info('Database backup completed', [
                'filename' => $filename,
                'bytes' => $bytes,
                'sha256' => $checksum,
                'uploaded_drive_file_id' => $uploadedFileId,
                'resolved_drive_folder_id' => $resolvedFolderId,
                'pruned_local' => $prunedLocal,
            ]);

            return self::SUCCESS;
        } catch (\Throwable $e) {
            if (file_exists($fullPath)) {
                @unlink($fullPath);
            }

            Log::error('miguna:backup-db failed', [
                'error' => $e->getMessage(),
            ]);

            $auditService->raiseAlert(
                type: 'backup_failed',
                severity: 'critical',
                title: 'Backup Database Otomatis Gagal',
                message: 'Perintah miguna:backup-db gagal: '.$e->getMessage(),
                context: [
                    'driver' => $driver,
                    'filename' => $filename,
                ],
                notifyEmail: true,
            );

            $this->error('Backup gagal: '.$e->getMessage());

            return self::FAILURE;
        }
    }

    /**
     * Pure-PHP PDO streaming SQL exporter into a gzip file (works on shared hosting without exec/mysqldump).
     */
    private function exportDatabaseToGzip(PDO $pdo, string $driver, string $destinationPath): int
    {
        $gz = gzopen($destinationPath, 'wb6');
        if ($gz === false) {
            throw new \RuntimeException("Gagal membuka stream gzip: {$destinationPath}");
        }

        try {
            $header = "-- Miguna Database Backup\n-- Generated at: ".now()->utc()->toIso8601String()."\n-- Driver: {$driver}\n\n";
            gzwrite($gz, $header);

            if ($driver === 'mysql') {
                gzwrite($gz, "SET FOREIGN_KEY_CHECKS=0;\n\n");
            } elseif ($driver === 'sqlite') {
                gzwrite($gz, "PRAGMA foreign_keys=OFF;\n\n");
            }

            $tables = $this->listTables($pdo, $driver);
            foreach ($tables as $table) {
                $quotedTable = $this->quoteIdentifier($table, $driver);
                gzwrite($gz, "-- Table: {$table}\n");
                gzwrite($gz, "DROP TABLE IF EXISTS {$quotedTable};\n");

                $createSql = $this->createTableSql($pdo, $table, $driver);
                if ($createSql !== null) {
                    gzwrite($gz, rtrim($createSql, ';').";\n\n");
                }

                $stmt = $pdo->query("SELECT * FROM {$quotedTable}");
                if ($stmt !== false) {
                    while (($row = $stmt->fetch(PDO::FETCH_ASSOC)) !== false) {
                        if ($row === []) {
                            continue;
                        }

                        $columns = array_map(
                            fn (string $col): string => $this->quoteIdentifier($col, $driver),
                            array_keys($row)
                        );
                        $values = array_map(function (mixed $value) use ($pdo): string {
                            if ($value === null) {
                                return 'NULL';
                            }

                            if (is_bool($value)) {
                                return $value ? '1' : '0';
                            }

                            if (is_int($value) || is_float($value)) {
                                return (string) $value;
                            }

                            return $pdo->quote((string) $value);
                        }, array_values($row));

                        gzwrite(
                            $gz,
                            'INSERT INTO '.$quotedTable.' ('.implode(', ', $columns).') VALUES ('.implode(', ', $values).");\n"
                        );
                    }
                    gzwrite($gz, "\n");
                }
            }

            if ($driver === 'mysql') {
                gzwrite($gz, "SET FOREIGN_KEY_CHECKS=1;\n");
            } elseif ($driver === 'sqlite') {
                gzwrite($gz, "PRAGMA foreign_keys=ON;\n");
            }
        } finally {
            gzclose($gz);
        }

        clearstatcache(true, $destinationPath);

        return (int) (filesize($destinationPath) ?: 0);
    }

    /**
     * @return array<int, string>
     */
    private function listTables(PDO $pdo, string $driver): array
    {
        if ($driver === 'sqlite') {
            $stmt = $pdo->query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
            $rows = $stmt ? $stmt->fetchAll(PDO::FETCH_COLUMN) : [];

            return array_values(array_filter(array_map('strval', $rows), fn (string $t): bool => $t !== ''));
        }

        $stmt = $pdo->query('SHOW FULL TABLES WHERE Table_type = "BASE TABLE"');
        $rows = $stmt ? $stmt->fetchAll(PDO::FETCH_NUM) : [];

        return array_values(array_filter(array_map(fn ($r): string => (string) ($r[0] ?? ''), $rows), fn (string $t): bool => $t !== ''));
    }

    private function createTableSql(PDO $pdo, string $table, string $driver): ?string
    {
        if ($driver === 'sqlite') {
            $stmt = $pdo->prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = :name");
            $stmt->execute(['name' => $table]);
            $sql = $stmt->fetchColumn();

            return is_string($sql) && $sql !== '' ? $sql : null;
        }

        $quoted = $this->quoteIdentifier($table, $driver);
        $stmt = $pdo->query("SHOW CREATE TABLE {$quoted}");
        $row = $stmt ? $stmt->fetch(PDO::FETCH_NUM) : false;

        return is_array($row) && isset($row[1]) && is_string($row[1]) ? $row[1] : null;
    }

    private function quoteIdentifier(string $identifier, string $driver): string
    {
        $escaped = $driver === 'mysql'
            ? str_replace('`', '``', $identifier)
            : str_replace('"', '""', $identifier);

        return $driver === 'mysql' ? "`{$escaped}`" : "\"{$escaped}\"";
    }

    /**
     * @return array{0: string|null, 1: string|null}
     */
    private function uploadToGoogleDrive(
        string $fullPath,
        string $filename,
        string $configuredFolderId,
        string $folderName,
        int $keepDays
    ): array {
        $drive = $this->resolveWritableDriveService();
        if (! $drive) {
            return [null, null];
        }

        $targetFolderId = $this->resolveTargetFolderId($drive, $configuredFolderId, $folderName);

        $fileMetadata = new DriveFile([
            'name' => $filename,
            'parents' => [$targetFolderId],
        ]);

        $content = file_get_contents($fullPath);
        if ($content === false) {
            throw new \RuntimeException('Gagal membaca file backup lokal untuk diunggah.');
        }

        $created = $drive->files->create($fileMetadata, [
            'data' => $content,
            'mimeType' => 'application/gzip',
            'uploadType' => 'multipart',
            'supportsAllDrives' => true,
            'fields' => 'id',
        ]);

        $cutoffIso = now()->utc()->subDays($keepDays)->toRfc3339String();
        $staleFiles = $drive->files->listFiles([
            'q' => sprintf("'%s' in parents and name contains 'miguna-db-' and createdTime < '%s' and trashed = false", addslashes($targetFolderId), $cutoffIso),
            'fields' => 'files(id, name)',
            'supportsAllDrives' => true,
            'includeItemsFromAllDrives' => true,
            'pageSize' => 50,
        ]);

        foreach ($staleFiles->getFiles() as $staleFile) {
            try {
                $drive->files->delete($staleFile->getId(), ['supportsAllDrives' => true]);
            } catch (\Throwable $e) {
                Log::warning('Gagal menghapus backup lama di Google Drive', [
                    'file_id' => $staleFile->getId(),
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return [$created->getId(), $targetFolderId];
    }

    private function resolveTargetFolderId(Drive $drive, string $configuredFolderId, string $folderName): string
    {
        if ($configuredFolderId !== '') {
            try {
                $existing = $drive->files->get($configuredFolderId, [
                    'fields' => 'id, name, trashed',
                    'supportsAllDrives' => true,
                ]);

                if (! $existing->getTrashed()) {
                    return (string) ($existing->getId() ?: $configuredFolderId);
                }
            } catch (GoogleServiceException $e) {
                if ($e->getCode() !== 404) {
                    throw $e;
                }

                Log::warning('miguna:backup-db: Configured GOOGLE_BACKUP_FOLDER_ID is not visible under drive.file scope; falling back to app-owned folder.', [
                    'configured_folder_id' => $configuredFolderId,
                    'folder_name' => $folderName,
                ]);
                $this->warn("Folder ID {$configuredFolderId} tidak terlihat oleh scope drive.file (dibuat manual di browser). Beralih ke folder milik aplikasi \"{$folderName}\"...");
            }
        }

        return $this->findOrCreateAppFolder($drive, $folderName);
    }

    private function findOrCreateAppFolder(Drive $drive, string $folderName): string
    {
        $found = $drive->files->listFiles([
            'q' => sprintf(
                "mimeType = '%s' and name = '%s' and trashed = false",
                self::FOLDER_MIME_TYPE,
                addslashes($folderName)
            ),
            'fields' => 'files(id, name)',
            'supportsAllDrives' => true,
            'includeItemsFromAllDrives' => true,
            'pageSize' => 5,
        ]);

        $files = $found->getFiles();
        if ($files !== [] && isset($files[0])) {
            $existingId = (string) $files[0]->getId();
            if ($existingId !== '') {
                return $existingId;
            }
        }

        $folderMeta = new DriveFile([
            'name' => $folderName,
            'mimeType' => self::FOLDER_MIME_TYPE,
        ]);

        $createdFolder = $drive->files->create($folderMeta, [
            'fields' => 'id',
            'supportsAllDrives' => true,
        ]);

        $createdId = (string) $createdFolder->getId();
        if ($createdId === '') {
            throw new \RuntimeException('Gagal membuat folder backup aplikasi di Google Drive.');
        }

        $this->info("Folder backup baru dibuat oleh aplikasi di Google Drive: \"{$folderName}\" (ID: {$createdId}). Salin ID ini ke GOOGLE_BACKUP_FOLDER_ID agar langsung dipakai.");

        return $createdId;
    }

    private function hasDriveBackupCredentials(): bool
    {
        if (app()->bound(Drive::class)) {
            return true;
        }

        $clientId = trim((string) config('services.google_backup.client_id', ''));
        $clientSecret = trim((string) config('services.google_backup.client_secret', ''));
        $refreshToken = trim((string) config('services.google_backup.refresh_token', ''));

        if ($clientId !== '' && $clientSecret !== '' && $refreshToken !== '') {
            return true;
        }

        if ((bool) config('services.google_backup.use_service_account', false)) {
            $credentialsPath = (string) config('services.google_backup.credentials_path', '');

            return $credentialsPath !== '' && file_exists($credentialsPath) && trim((string) config('services.google_backup.folder_id', '')) !== '';
        }

        return false;
    }

    private function resolveWritableDriveService(): ?Drive
    {
        if (app()->bound(Drive::class)) {
            return app(Drive::class);
        }

        $clientId = trim((string) config('services.google_backup.client_id', ''));
        $clientSecret = trim((string) config('services.google_backup.client_secret', ''));
        $refreshToken = trim((string) config('services.google_backup.refresh_token', ''));

        $client = new Client;
        $client->addScope(Drive::DRIVE_FILE);

        if ($clientId !== '' && $clientSecret !== '' && $refreshToken !== '') {
            $client->setClientId($clientId);
            $client->setClientSecret($clientSecret);
            $token = $client->fetchAccessTokenWithRefreshToken($refreshToken);

            if (isset($token['error'])) {
                $errorCode = is_string($token['error']) ? $token['error'] : 'oauth_error';
                $errorDesc = isset($token['error_description']) && is_string($token['error_description'])
                    ? " ({$token['error_description']})"
                    : '';

                throw new \RuntimeException("Gagal memperbarui token OAuth Google Drive Backup: {$errorCode}{$errorDesc}");
            }

            return new Drive($client);
        }

        if ((bool) config('services.google_backup.use_service_account', false)) {
            $credentialsPath = (string) config('services.google_backup.credentials_path', base_path('google-credentials.json'));
            if ($credentialsPath !== '' && file_exists($credentialsPath)) {
                $client->setAuthConfig($credentialsPath);

                return new Drive($client);
            }
        }

        return null;
    }

    private function pruneLocalBackups(string $backupDir, int $keepDays): int
    {
        $cutoff = now()->subDays($keepDays)->getTimestamp();
        $pruned = 0;

        foreach (glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [] as $file) {
            if (is_file($file) && filemtime($file) < $cutoff) {
                if (@unlink($file)) {
                    $pruned++;
                }
            }
        }

        return $pruned;
    }
}
