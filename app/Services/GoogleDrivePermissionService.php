<?php

namespace App\Services;

use Google\Client;
use Google\Service\Drive;
use Google\Service\Drive\Permission;
use Illuminate\Support\Facades\Log;

class GoogleDrivePermissionService
{
    public function __construct(
        private readonly ?Drive $drive = null
    ) {}

    /**
     * Extract a Google Drive / Docs / Sheets file or folder ID from a sharing URL.
     */
    public function extractFileId(?string $url): ?string
    {
        if (! is_string($url) || trim($url) === '') {
            return null;
        }

        $patterns = [
            '/\/folders\/([a-zA-Z0-9_-]+)/',
            '/\/file\/d\/([a-zA-Z0-9_-]+)/',
            '/\/(?:spreadsheets|document|presentation)\/d\/([a-zA-Z0-9_-]+)/',
            '/[?&]id=([a-zA-Z0-9_-]+)/',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $url, $matches) === 1 && ! empty($matches[1])) {
                return $matches[1];
            }
        }

        return null;
    }

    /**
     * Grant read-only Google Drive access to a specific buyer email address.
     */
    public function grantReaderAccess(string $fileUrl, string $email): ?string
    {
        $fileId = $this->extractFileId($fileUrl);
        $normalizedEmail = mb_strtolower(trim($email));

        if ($fileId === null || ! filter_var($normalizedEmail, FILTER_VALIDATE_EMAIL)) {
            Log::warning('Cannot grant Google Drive permission: invalid file URL or email.', [
                'file_url' => $fileUrl,
                'email' => $email,
            ]);

            return null;
        }

        $drive = $this->resolveDriveService();
        if (! $drive) {
            Log::warning('Google Drive API credentials are not configured; skipping permission grant.', [
                'file_id' => $fileId,
                'email' => $normalizedEmail,
            ]);

            return null;
        }

        $permission = new Permission([
            'type' => 'user',
            'role' => 'reader',
            'emailAddress' => $normalizedEmail,
        ]);

        $created = $drive->permissions->create($fileId, $permission, [
            'sendNotificationEmail' => false,
            'supportsAllDrives' => true,
        ]);

        return $created->getId();
    }

    /**
     * Revoke a previously granted Google Drive permission.
     */
    public function revokeAccess(string $fileUrl, string $permissionId): bool
    {
        $fileId = $this->extractFileId($fileUrl);

        if ($fileId === null || trim($permissionId) === '') {
            return false;
        }

        $drive = $this->resolveDriveService();
        if (! $drive) {
            return false;
        }

        try {
            $drive->permissions->delete($fileId, $permissionId, [
                'supportsAllDrives' => true,
            ]);

            return true;
        } catch (\Throwable $e) {
            if (str_contains($e->getMessage(), '404') || str_contains(strtolower($e->getMessage()), 'not found')) {
                return true;
            }

            throw $e;
        }
    }

    private function resolveDriveService(): ?Drive
    {
        if ($this->drive !== null) {
            return $this->drive;
        }

        if (app()->bound(Drive::class)) {
            return app(Drive::class);
        }

        $config = config('filesystems.disks.google', []);
        $clientId = $config['clientId'] ?? null;
        $clientSecret = $config['clientSecret'] ?? null;
        $refreshToken = $config['refreshToken'] ?? null;
        $credentialsPath = $config['credentialsPath'] ?? base_path('google-credentials.json');

        $hasOAuth = is_string($clientId) && $clientId !== ''
            && is_string($clientSecret) && $clientSecret !== ''
            && is_string($refreshToken) && $refreshToken !== '';
        $hasServiceAccount = is_string($credentialsPath) && $credentialsPath !== '' && file_exists($credentialsPath);

        if (! $hasOAuth && ! $hasServiceAccount) {
            return null;
        }

        $client = new Client;
        $client->addScope(Drive::DRIVE);

        if ($hasOAuth) {
            $client->setClientId($clientId);
            $client->setClientSecret($clientSecret);
            $client->refreshToken($refreshToken);
        } else {
            $client->setAuthConfig($credentialsPath);
        }

        return new Drive($client);
    }
}
