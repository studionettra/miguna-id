<?php

namespace App\Services;

use App\Models\Download;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductDeliveryService
{
    /**
     * Deliver a purchased order item to a guest buyer.
     */
    public function deliverForOrderItem(
        Request $request,
        Order $order,
        OrderItem $item,
        ProductVariation $variation
    ): RedirectResponse|StreamedResponse {
        $productTitle = $item->product->title ?? $variation->product->title ?? 'Produk Digital';

        return $this->deliver(
            request: $request,
            variation: $variation,
            productTitle: $productTitle,
            userId: auth()->id() ? (int) auth()->id() : null,
            orderItem: $item,
            entitlement: null,
            orderId: $order->id
        );
    }

    /**
     * Deliver a purchased or granted entitlement to an authenticated member.
     */
    public function deliverForEntitlement(
        Request $request,
        Entitlement $entitlement,
        User $user,
        ProductVariation $variation
    ): RedirectResponse|StreamedResponse {
        $productTitle = $entitlement->product->title ?? $variation->product->title ?? 'Produk Digital';

        return $this->deliver(
            request: $request,
            variation: $variation,
            productTitle: $productTitle,
            userId: $user->id,
            orderItem: null,
            entitlement: $entitlement,
            orderId: null
        );
    }

    /**
     * Deliver a single variation deliverable (URL redirect, external booking URL, or private local file).
     */
    public function deliverAsset(
        Request $request,
        ProductVariationDeliverable $deliverable,
        ?int $userId,
        ?OrderItem $orderItem,
        ?Entitlement $entitlement,
        ?int $orderId
    ): RedirectResponse|StreamedResponse {
        if (in_array($deliverable->type, [ProductVariationDeliverable::TYPE_URL, ProductVariationDeliverable::TYPE_BOOKING], true)) {
            $targetUrl = (string) $deliverable->target_url;
            if ($targetUrl === '' || ! preg_match('/^https?:\/\//i', $targetUrl)) {
                return back()->with('error', 'Link aset belum tersedia.');
            }

            DB::transaction(function () use ($request, $userId, $orderItem, $entitlement): void {
                $this->recordDownload($request, $userId, $orderItem, $entitlement);
            });

            $this->detectIpAnomaly($orderItem, $entitlement, $userId, $orderId);

            return redirect()->away($targetUrl);
        }

        if ($deliverable->type === ProductVariationDeliverable::TYPE_PRIVATE_FILE) {
            $path = ltrim((string) $deliverable->file_path, '/');
            if ($path === '' || ! str_starts_with($path, 'deliverables/') || str_contains($path, '..')) {
                return back()->with('error', 'File aset belum tersedia.');
            }

            $disk = Storage::disk('local');
            if (! $disk->exists($path)) {
                return back()->with('error', 'File aset tidak ditemukan.');
            }

            $downloadName = $deliverable->file_original_name ?: basename($path);
            $safeName = preg_replace('/[\/\\\\:*?"<>|]/', '-', $downloadName) ?: basename($path);

            DB::transaction(function () use ($request, $userId, $orderItem, $entitlement): void {
                $this->recordDownload($request, $userId, $orderItem, $entitlement);
            });

            $this->detectIpAnomaly($orderItem, $entitlement, $userId, $orderId);

            return response()->stream(function () use ($disk, $path): void {
                $stream = $disk->readStream($path);
                if (is_resource($stream)) {
                    try {
                        fpassthru($stream);
                    } finally {
                        fclose($stream);
                    }
                }
            }, 200, [
                'Content-Type' => 'application/octet-stream',
                'Content-Disposition' => 'attachment; filename="'.addslashes($safeName).'"',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store, max-age=0',
                'X-Robots-Tag' => 'noindex, nofollow, noarchive',
            ]);
        }

        return back()->with('error', 'Jenis aset tidak didukung untuk pengunduhan langsung.');
    }

    private function deliver(
        Request $request,
        ProductVariation $variation,
        string $productTitle,
        ?int $userId,
        ?OrderItem $orderItem,
        ?Entitlement $entitlement,
        ?int $orderId
    ): RedirectResponse|StreamedResponse {
        if ($variation->delivery_type === 'url' && $variation->file_url) {
            DB::transaction(function () use ($request, $userId, $orderItem, $entitlement): void {
                $this->recordDownload($request, $userId, $orderItem, $entitlement);
            });

            $this->detectIpAnomaly($orderItem, $entitlement, $userId, $orderId);

            return redirect()->away($variation->file_url);
        }

        if (! $variation->file_path) {
            return back()->with('error', 'File produk belum tersedia.');
        }

        $fileId = $variation->file_path;
        $disk = Storage::disk('google');
        $stream = null;
        $contextLabel = $entitlement ? 'member' : 'tamu';

        try {
            if (! $disk->exists($fileId)) {
                return back()->with('error', 'File tidak ditemukan di sistem kami.');
            }

            $stream = $disk->readStream($fileId);
            if (! is_resource($stream)) {
                return back()->with('error', 'Gagal membaca file produk.');
            }

            DB::transaction(function () use ($request, $userId, $orderItem, $entitlement): void {
                $this->recordDownload($request, $userId, $orderItem, $entitlement);
            });
        } catch (\Throwable $e) {
            if (is_resource($stream)) {
                fclose($stream);
            }

            Log::error("Gagal mengunduh file Google Drive untuk {$contextLabel}.", [
                'order_id' => $orderId,
                'order_item_id' => $orderItem?->id,
                'entitlement_id' => $entitlement?->id,
                'user_id' => $userId,
                'file_id' => $fileId,
                'error' => $e->getMessage(),
            ]);

            return back()->with('error', 'Terjadi kesalahan saat mengakses file produk. Silakan coba lagi.');
        }

        $this->detectIpAnomaly($orderItem, $entitlement, $userId, $orderId);

        $fileName = $this->resolveDownloadFilename($disk, $fileId, (string) $variation->file_path, $productTitle, $variation->name, $contextLabel);

        return response()->stream(function () use ($stream): void {
            try {
                fpassthru($stream);
            } finally {
                if (is_resource($stream)) {
                    fclose($stream);
                }
            }
        }, 200, [
            'Content-Type' => 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="'.addslashes($fileName).'"',
        ]);
    }

    private function recordDownload(
        Request $request,
        ?int $userId,
        ?OrderItem $orderItem,
        ?Entitlement $entitlement
    ): void {
        if ($orderItem) {
            $lockedItem = OrderItem::where('id', $orderItem->id)->lockForUpdate()->first();
            if (! $lockedItem) {
                return;
            }

            $lockedItem->increment('download_count');

            Download::create([
                'order_item_id' => $lockedItem->id,
                'user_id' => $userId,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'downloaded_at' => now(),
            ]);

            return;
        }

        if ($entitlement) {
            $lockedEntitlement = Entitlement::where('id', $entitlement->id)->lockForUpdate()->first();
            if (! $lockedEntitlement) {
                return;
            }

            $lockedEntitlement->increment('download_count');

            Download::create([
                'entitlement_id' => $lockedEntitlement->id,
                'user_id' => $userId,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'downloaded_at' => now(),
            ]);
        }
    }

    private function detectIpAnomaly(
        ?OrderItem $orderItem,
        ?Entitlement $entitlement,
        ?int $userId,
        ?int $orderId
    ): void {
        $threshold = max(2, (int) config('services.security.suspicious_ip_threshold', 10));

        if ($orderItem) {
            $distinctIpCount = $this->countDistinctIps($orderItem->downloads_reset_at, orderItemId: $orderItem->id);

            if ($distinctIpCount >= $threshold && $orderItem->suspicious_flagged_at === null) {
                $orderItem->update(['suspicious_flagged_at' => now()]);

                Log::warning('Suspicious guest download IP spread detected', [
                    'order_id' => $orderId,
                    'order_item_id' => $orderItem->id,
                    'distinct_ips_24h' => $distinctIpCount,
                    'threshold' => $threshold,
                ]);

                app(AdminAuditService::class)->raiseAlert(
                    type: 'ip_anomaly',
                    severity: 'critical',
                    title: "Aktivitas Unduhan Tidak Wajar pada Pesanan #{$orderId}",
                    message: "Terdeteksi {$distinctIpCount} alamat IP berbeda dalam 24 jam (batas: {$threshold}) pada item pesanan tamu #{$orderItem->id}.",
                    context: [
                        'order_id' => $orderId,
                        'order_item_id' => $orderItem->id,
                        'distinct_ips_24h' => $distinctIpCount,
                        'threshold' => $threshold,
                    ]
                );
            }

            return;
        }

        if ($entitlement) {
            $distinctIpCount = $this->countDistinctIps($entitlement->downloads_reset_at, entitlementId: $entitlement->id);

            if ($distinctIpCount >= $threshold && $entitlement->suspicious_flagged_at === null) {
                $entitlement->update(['suspicious_flagged_at' => now()]);

                Log::warning('Suspicious member download IP spread detected', [
                    'entitlement_id' => $entitlement->id,
                    'user_id' => $userId,
                    'distinct_ips_24h' => $distinctIpCount,
                    'threshold' => $threshold,
                ]);

                app(AdminAuditService::class)->raiseAlert(
                    type: 'ip_anomaly',
                    severity: 'critical',
                    title: "Aktivitas Unduhan Tidak Wajar pada Akun Member #{$userId}",
                    message: "Terdeteksi {$distinctIpCount} alamat IP berbeda dalam 24 jam (batas: {$threshold}) pada akses member #{$userId}.",
                    context: [
                        'entitlement_id' => $entitlement->id,
                        'user_id' => $userId,
                        'distinct_ips_24h' => $distinctIpCount,
                        'threshold' => $threshold,
                    ]
                );
            }
        }
    }

    private function countDistinctIps(?CarbonInterface $resetAt, ?int $orderItemId = null, ?int $entitlementId = null): int
    {
        $cutoff = now()->subHours(24);
        $query = Download::query()->whereNotNull('ip_address');

        if ($orderItemId !== null) {
            $query->where('order_item_id', $orderItemId);
        } elseif ($entitlementId !== null) {
            $query->where('entitlement_id', $entitlementId);
        }

        if ($resetAt !== null && $resetAt->gt($cutoff)) {
            $query->where('downloaded_at', '>', $resetAt);
        } else {
            $query->where('downloaded_at', '>=', $cutoff);
        }

        return $query->distinct('ip_address')->count('ip_address');
    }

    /**
     * Resolve sanitized filename including extension inferred from path or MIME type.
     */
    private function resolveDownloadFilename(
        mixed $disk,
        string $fileId,
        string $filePath,
        string $productTitle,
        string $variationName,
        string $contextLabel
    ): string {
        $ext = pathinfo($filePath, PATHINFO_EXTENSION);
        if (! $ext) {
            try {
                $detectedMime = $disk->mimeType($fileId) ?: '';
            } catch (\Throwable $e) {
                Log::warning("Gagal mendeteksi MIME type berkas Google Drive untuk {$contextLabel}.", [
                    'file_id' => $fileId,
                    'error' => $e->getMessage(),
                ]);
                $detectedMime = '';
            }

            $ext = match ($detectedMime) {
                'application/zip', 'application/x-zip-compressed' => 'zip',
                'application/pdf' => 'pdf',
                'application/vnd.rar', 'application/x-rar-compressed' => 'rar',
                default => '',
            };
        }

        $cleanFileName = preg_replace('/[\\/\\\\:*?"<>|]/', '-', $productTitle.' - '.$variationName);

        return $ext ? "{$cleanFileName}.{$ext}" : (string) $cleanFileName;
    }
}
