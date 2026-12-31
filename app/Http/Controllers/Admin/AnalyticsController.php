<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AdminAnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    public function index(Request $request, AdminAnalyticsService $analyticsService): Response
    {
        $user = $request->user();
        $canFinance = (bool) $user?->hasPermission('manage-finance');
        $canOrders = (bool) $user?->hasPermission('manage-orders');
        $canMembers = (bool) $user?->hasPermission('manage-members');
        $canOperations = (bool) $user?->hasPermission('manage-operations');
        $canContent = (bool) $user?->hasPermission('manage-content');
        $canManageSettings = (bool) $user?->hasPermission('manage-settings');

        $allowedTabs = [];
        if ($canOrders || $canFinance) {
            $allowedTabs[] = 'sales';
        }
        if ($canOrders || $canFinance || $canContent) {
            $allowedTabs[] = 'marketing_seo';
        }
        if ($canOrders || $canFinance || $canMembers) {
            $allowedTabs[] = 'referral_recovery';
        }
        $allowedTabs[] = 'products_downloads';
        if ($canOrders || $canFinance || $canOperations) {
            $allowedTabs[] = 'tracking_gateway';
        }

        $requestedTab = $this->queryString($request, 'tab', $allowedTabs[0]);
        $activeTab = in_array($requestedTab, $allowedTabs, true) ? $requestedTab : $allowedTabs[0];

        $range = $this->queryString($request, 'range', '30d');
        $startDateInput = $this->queryString($request, 'start_date');
        $endDateInput = $this->queryString($request, 'end_date');
        [$startDate, $endDate, $activeRange] = $analyticsService->resolveDateRange($range, $startDateInput, $endDateInput);

        $salesAnalytics = $activeTab === 'sales'
            ? $analyticsService->salesBreakdownAnalytics($startDate, $endDate, $canFinance)
            : null;

        $marketingSeoAnalytics = $activeTab === 'marketing_seo'
            ? $analyticsService->marketingAndSeoAnalytics($startDate, $endDate, $activeRange, $canFinance, $canManageSettings)
            : null;

        $referralRecoveryAnalytics = $activeTab === 'referral_recovery'
            ? $analyticsService->referralAndRecoveryAnalytics($startDate, $endDate, $canFinance)
            : null;

        $productDownloadAnalytics = $activeTab === 'products_downloads'
            ? $analyticsService->downloadAndWishlistAnalytics($startDate, $endDate, $canMembers || $canOrders)
            : null;

        $trackingWebhookAnalytics = $activeTab === 'tracking_gateway'
            ? $analyticsService->trackingAndWebhookAnalytics($startDate, $endDate)
            : null;

        return Inertia::render('Admin/Analytics/Index', [
            'tab' => $activeTab,
            'allowedTabs' => $allowedTabs,
            'salesAnalytics' => $salesAnalytics,
            'marketingSeoAnalytics' => $marketingSeoAnalytics,
            'referralRecoveryAnalytics' => $referralRecoveryAnalytics,
            'productDownloadAnalytics' => $productDownloadAnalytics,
            'trackingWebhookAnalytics' => $trackingWebhookAnalytics,
            'filters' => [
                'range' => $activeRange,
                'start_date' => $startDate ? $startDate->toDateString() : '',
                'end_date' => $endDate ? $endDate->toDateString() : '',
            ],
        ]);
    }
}
