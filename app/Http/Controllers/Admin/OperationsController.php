<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAlert;
use App\Models\AdminAuditLog;
use App\Models\Entitlement;
use App\Models\OrderItem;
use App\Services\AdminAuditService;
use App\Support\AdminOperationsPresenter;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class OperationsController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $this->queryString($request, 'tab', 'alerts');
        $alertStatus = $this->queryString($request, 'alert_status');

        $alertsQuery = AdminAlert::with('resolver:id,name')->latest();
        if ($alertStatus === 'unresolved') {
            $alertsQuery->whereNull('resolved_at');
        } elseif ($alertStatus === 'resolved') {
            $alertsQuery->whereNotNull('resolved_at');
        }

        $alerts = $alertsQuery
            ->paginate(15, ['*'], 'alerts_page')
            ->withQueryString()
            ->through(fn (AdminAlert $alert): array => AdminOperationsPresenter::presentAlert($alert));

        $auditQuery = AdminAuditLog::with('admin:id,name,email')->latest('created_at');
        $search = $this->queryString($request, 'search');
        if ($search !== '') {
            $matchedActions = AdminOperationsPresenter::matchingActionsForSearch($search);
            $auditQuery->where(function ($q) use ($search, $matchedActions): void {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%")
                    ->orWhereHas('admin', function ($adminQuery) use ($search): void {
                        $adminQuery->where('name', 'like', "%{$search}%");
                    });

                if ($matchedActions !== []) {
                    $q->orWhereIn('action', $matchedActions);
                }
            });
        }
        $action = $this->queryString($request, 'action');
        if ($action !== '') {
            $auditQuery->where('action', $action);
        }

        $startDateInput = $this->queryString($request, 'start_date');
        if ($startDateInput !== '') {
            try {
                $auditQuery->where('created_at', '>=', CarbonImmutable::parse($startDateInput)->startOfDay());
            } catch (\Throwable) {
                // Ignore invalid start_date input.
            }
        }

        $endDateInput = $this->queryString($request, 'end_date');
        if ($endDateInput !== '') {
            try {
                $auditQuery->where('created_at', '<=', CarbonImmutable::parse($endDateInput)->endOfDay());
            } catch (\Throwable) {
                // Ignore invalid end_date input.
            }
        }

        $auditLogs = $auditQuery
            ->paginate(20, ['*'], 'audit_page')
            ->withQueryString()
            ->through(fn (AdminAuditLog $log): array => AdminOperationsPresenter::presentAuditLog($log));

        $failedJobs = Schema::hasTable('failed_jobs')
            ? DB::table('failed_jobs')
                ->orderByDesc('failed_at')
                ->limit(100)
                ->get(['id', 'uuid', 'connection', 'queue', 'payload', 'exception', 'failed_at'])
                ->map(fn (object $job): array => AdminOperationsPresenter::presentFailedJob($job))
            : collect();

        $distinctActions = AdminAuditLog::query()
            ->select('action')
            ->distinct()
            ->orderBy('action')
            ->pluck('action');

        $actionOptions = AdminOperationsPresenter::actionFilterOptions($distinctActions);

        $suspiciousOrderItems = OrderItem::query()
            ->with(['order:id,order_number,customer_name,customer_email', 'product:id,title'])
            ->whereNotNull('suspicious_flagged_at')
            ->latest('suspicious_flagged_at')
            ->limit(50)
            ->get([
                'id',
                'order_id',
                'product_id',
                'download_count',
                'suspicious_flagged_at',
            ]);

        $suspiciousEntitlements = Entitlement::query()
            ->with(['user:id,name,email', 'product:id,title'])
            ->whereNotNull('suspicious_flagged_at')
            ->latest('suspicious_flagged_at')
            ->limit(50)
            ->get([
                'id',
                'user_id',
                'product_id',
                'download_count',
                'suspicious_flagged_at',
            ]);

        return Inertia::render('Admin/AuditLogs/Index', [
            'tab' => $tab,
            'alerts' => $alerts,
            'auditLogs' => $auditLogs,
            'failedJobs' => $failedJobs,
            'suspiciousOrderItems' => $suspiciousOrderItems,
            'suspiciousEntitlements' => $suspiciousEntitlements,
            'distinctActions' => $distinctActions,
            'actionOptions' => $actionOptions,
            'summary' => [
                'unresolved_alerts' => AdminAlert::whereNull('resolved_at')->count(),
                'failed_jobs' => Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0,
                'suspicious_items' => OrderItem::whereNotNull('suspicious_flagged_at')->count()
                    + Entitlement::whereNotNull('suspicious_flagged_at')->count(),
            ],
            'filters' => $request->only(['tab', 'alert_status', 'search', 'action', 'start_date', 'end_date']),
        ]);
    }

    public function resolveAlert(AdminAlert $alert, AdminAuditService $auditService): RedirectResponse
    {
        if (! $alert->resolved_at) {
            $alert->update([
                'resolved_at' => now(),
                'resolved_by' => auth()->id(),
            ]);

            $auditService->recordAudit(
                'alert.resolve',
                $alert,
                "Menandai peringatan '{$alert->title}' sebagai selesai.",
                ['alert_type' => $alert->type]
            );
        }

        return back()->with('success', 'Peringatan telah ditandai selesai.');
    }

    public function retryFailedJob(string $uuid, AdminAuditService $auditService): RedirectResponse
    {
        $exists = Schema::hasTable('failed_jobs')
            && DB::table('failed_jobs')->where('uuid', $uuid)->exists();

        if (! $exists) {
            return back()->with('error', 'Antrean gagal tidak ditemukan atau sudah diproses.');
        }

        Artisan::call('queue:retry', ['id' => [$uuid]]);

        $auditService->recordAudit(
            'queue.retry',
            null,
            'Menjalankan ulang proses antrean yang gagal.',
            ['uuid' => $uuid]
        );

        return back()->with('success', 'Proses antrean gagal telah dimasukkan kembali ke antrean.');
    }

    public function retryAllFailedJobs(AdminAuditService $auditService): RedirectResponse
    {
        $failedCount = Schema::hasTable('failed_jobs')
            ? DB::table('failed_jobs')->count()
            : 0;

        if ($failedCount === 0) {
            return back()->with('message', 'Tidak ada antrean gagal untuk dijalankan ulang.');
        }

        Artisan::call('queue:retry', ['id' => ['all']]);

        $auditService->recordAudit(
            'queue.retry_all',
            null,
            "Menjalankan ulang seluruh ({$failedCount}) proses antrean yang gagal.",
            ['count' => $failedCount]
        );

        return back()->with('success', "Seluruh {$failedCount} proses antrean gagal telah dimasukkan kembali ke antrean.");
    }

    public function forgetFailedJob(string $uuid, AdminAuditService $auditService): RedirectResponse
    {
        $exists = Schema::hasTable('failed_jobs')
            && DB::table('failed_jobs')->where('uuid', $uuid)->exists();

        if (! $exists) {
            return back()->with('error', 'Antrean gagal tidak ditemukan.');
        }

        Artisan::call('queue:forget', ['id' => $uuid]);

        $auditService->recordAudit(
            'queue.forget',
            null,
            'Menghapus catatan proses antrean yang gagal.',
            ['uuid' => $uuid]
        );

        return back()->with('success', 'Catatan proses antrean gagal telah dihapus.');
    }
}
