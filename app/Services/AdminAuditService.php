<?php

namespace App\Services;

use App\Mail\AdminAlertMail;
use App\Models\AdminAlert;
use App\Models\AdminAuditLog;
use App\Models\SiteSetting;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;

class AdminAuditService
{
    /**
     * Record a structured admin action in the database.
     *
     * @param  array<string, mixed>  $metadata
     */
    public function recordAudit(
        string $action,
        ?Model $auditable,
        string $description,
        array $metadata = [],
        ?int $adminId = null,
        ?string $ipAddress = null,
    ): ?AdminAuditLog {
        try {
            if (! Schema::hasTable('admin_audit_logs')) {
                return null;
            }

            $request = request();

            return AdminAuditLog::create([
                'admin_id' => $adminId ?? auth()->id(),
                'action' => $action,
                'auditable_type' => $auditable ? class_basename($auditable) : null,
                'auditable_id' => $auditable?->getKey(),
                'description' => $description,
                'metadata' => $metadata !== [] ? $metadata : null,
                'ip_address' => $ipAddress ?? $request?->ip(),
                'created_at' => now(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('Failed to persist admin audit log: '.$e->getMessage());

            return null;
        }
    }

    /**
     * Raise a proactive operational alert for admins and email support_email on critical incidents.
     *
     * @param  array<string, mixed>  $context
     */
    public function raiseAlert(
        string $type,
        string $severity,
        string $title,
        string $message,
        array $context = [],
        bool $notifyEmail = true,
    ): ?AdminAlert {
        try {
            if (! Schema::hasTable('admin_alerts')) {
                return null;
            }

            $alert = AdminAlert::create([
                'type' => $type,
                'severity' => $severity,
                'title' => $title,
                'message' => $message,
                'context' => $context !== [] ? $context : null,
            ]);

            if ($notifyEmail && $severity === 'critical' && Schema::hasTable('site_settings')) {
                $supportEmail = trim((string) SiteSetting::get('support_email', ''));
                if ($supportEmail !== '' && filter_var($supportEmail, FILTER_VALIDATE_EMAIL)) {
                    Mail::to($supportEmail)->queue(new AdminAlertMail($alert));
                }
            }

            return $alert;
        } catch (\Throwable $e) {
            Log::warning('Failed to persist admin alert: '.$e->getMessage());

            return null;
        }
    }
}
