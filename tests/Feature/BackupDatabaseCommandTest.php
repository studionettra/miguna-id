<?php

use App\Models\Product;
use Google\Service\Drive;
use Google\Service\Drive\DriveFile;
use Google\Service\Drive\FileList;
use Google\Service\Drive\Resource\Files as DriveFilesResource;
use Google\Service\Exception as GoogleServiceException;
use Illuminate\Support\Facades\File;

test('backup command exports valid gzipped sql dump and rotates old local backups', function () {
    $backupDir = storage_path('app/private/backups');
    File::ensureDirectoryExists($backupDir);

    // Clean any test artifacts before running.
    foreach (glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [] as $existing) {
        @unlink($existing);
    }

    Product::factory()->create(['title' => 'Produk Backup Test']);

    $oldFile = $backupDir.DIRECTORY_SEPARATOR.'miguna-db-20200101-010101.sql.gz';
    file_put_contents($oldFile, gzencode('-- old backup'));
    touch($oldFile, now()->subDays(30)->getTimestamp());

    $this->artisan('miguna:backup-db', ['--skip-upload' => true, '--keep' => 14])
        ->assertSuccessful();

    $files = glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [];
    expect(file_exists($oldFile))->toBeFalse()
        ->and(count($files))->toBe(1);

    $sql = gzdecode((string) file_get_contents($files[0]));
    expect($sql)->toBeString()
        ->toContain('CREATE TABLE')
        ->toContain('INSERT INTO')
        ->toContain('Produk Backup Test');

    // Clean up created backup archive.
    foreach ($files as $created) {
        @unlink($created);
    }
});

test('backup command dry-run succeeds without creating files', function () {
    $this->artisan('miguna:backup-db', ['--dry-run' => true])
        ->assertSuccessful();
});

test('backup command keeps local backup without falling back to buyer service account when backup refresh token is missing', function () {
    $backupDir = storage_path('app/private/backups');
    File::ensureDirectoryExists($backupDir);

    foreach (glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [] as $existing) {
        @unlink($existing);
    }

    config()->set('services.google_backup.refresh_token', '');
    config()->set('services.google_backup.use_service_account', false);
    config()->set('services.google_backup.folder_id', 'manual-folder-id');
    config()->set('filesystems.disks.google.folder', 'buyer-product-folder-id');

    $this->artisan('miguna:backup-db')
        ->expectsOutputToContain('Kredensial Google Drive untuk backup belum lengkap')
        ->assertSuccessful();

    $files = glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [];
    expect(count($files))->toBe(1);

    foreach ($files as $created) {
        @unlink($created);
    }
});

test('backup command falls back to app-owned folder when manual folder returns 404 under drive.file scope and prunes stale remote files', function () {
    $backupDir = storage_path('app/private/backups');
    File::ensureDirectoryExists($backupDir);

    foreach (glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [] as $existing) {
        @unlink($existing);
    }

    config()->set('services.google_backup.folder_id', '1Zlgj7qw12wrCkzYtUwfRb2K54NHgPJtT');
    config()->set('services.google_backup.folder_name', 'Miguna DB Backups');

    $filesResource = Mockery::mock(DriveFilesResource::class);

    $filesResource->shouldReceive('get')
        ->once()
        ->with('1Zlgj7qw12wrCkzYtUwfRb2K54NHgPJtT', Mockery::type('array'))
        ->andThrow(new GoogleServiceException('File not found', 404));

    $emptyFolderList = new FileList;
    $emptyFolderList->setFiles([]);
    $filesResource->shouldReceive('listFiles')
        ->once()
        ->with(Mockery::on(fn (array $params): bool => str_contains((string) ($params['q'] ?? ''), 'application/vnd.google-apps.folder')))
        ->andReturn($emptyFolderList);

    $createdFolder = new DriveFile(['id' => 'app-owned-folder-123']);
    $filesResource->shouldReceive('create')
        ->once()
        ->with(
            Mockery::on(fn (DriveFile $f): bool => $f->getMimeType() === 'application/vnd.google-apps.folder' && $f->getName() === 'Miguna DB Backups'),
            Mockery::type('array')
        )
        ->andReturn($createdFolder);

    $uploadedArchive = new DriveFile(['id' => 'uploaded-backup-999']);
    $filesResource->shouldReceive('create')
        ->once()
        ->with(
            Mockery::on(fn (DriveFile $f): bool => $f->getParents() === ['app-owned-folder-123'] && str_starts_with((string) $f->getName(), 'miguna-db-')),
            Mockery::on(fn (array $opts): bool => ($opts['mimeType'] ?? '') === 'application/gzip')
        )
        ->andReturn($uploadedArchive);

    $staleRemote = new DriveFile(['id' => 'stale-remote-111', 'name' => 'miguna-db-20250101-023000.sql.gz']);
    $staleList = new FileList;
    $staleList->setFiles([$staleRemote]);
    $filesResource->shouldReceive('listFiles')
        ->once()
        ->with(Mockery::on(fn (array $params): bool => str_contains((string) ($params['q'] ?? ''), "'app-owned-folder-123' in parents")))
        ->andReturn($staleList);

    $filesResource->shouldReceive('delete')
        ->once()
        ->with('stale-remote-111', ['supportsAllDrives' => true]);

    $driveMock = Mockery::mock(Drive::class);
    $driveMock->files = $filesResource;
    app()->instance(Drive::class, $driveMock);

    try {
        $this->artisan('miguna:backup-db')
            ->expectsOutputToContain('app-owned-folder-123')
            ->expectsOutputToContain('uploaded-backup-999')
            ->assertSuccessful();
    } finally {
        app()->offsetUnset(Drive::class);
        foreach (glob($backupDir.DIRECTORY_SEPARATOR.'miguna-db-*.sql.gz') ?: [] as $created) {
            @unlink($created);
        }
    }
});
