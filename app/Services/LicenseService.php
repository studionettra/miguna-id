<?php

namespace App\Services;

use App\Models\Entitlement;
use App\Models\License;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class LicenseService
{
    /**
     * Issue unique license keys for paid order items whose variations require licensing.
     */
    public function issueForOrder(Order $order): void
    {
        if ($order->status !== 'paid') {
            return;
        }

        $order->loadMissing('items.productVariation');

        foreach ($order->items as $item) {
            $variation = $item->productVariation;
            if (! $variation || ! $variation->requires_license_key) {
                continue;
            }

            $entitlementId = null;
            if ($order->user_id) {
                $entitlementId = Entitlement::query()
                    ->where('user_id', $order->user_id)
                    ->where('product_id', $item->product_id)
                    ->where('product_variation_id', $item->product_variation_id)
                    ->value('id');
            }

            $license = License::query()->where('order_item_id', $item->id)->first();

            if ($license) {
                $updates = [];
                if ($order->user_id && ! $license->user_id) {
                    $updates['user_id'] = $order->user_id;
                }
                if ($entitlementId && ! $license->entitlement_id) {
                    $updates['entitlement_id'] = $entitlementId;
                }
                if ($updates !== []) {
                    $license->update($updates);
                }

                continue;
            }

            License::create([
                'order_id' => $order->id,
                'order_item_id' => $item->id,
                'entitlement_id' => $entitlementId,
                'user_id' => $order->user_id,
                'product_id' => $item->product_id,
                'product_variation_id' => $item->product_variation_id,
                'license_key' => $this->generateUniqueKey(),
                'max_activations' => max(1, (int) ($variation->max_activations ?: 2)),
                'bound_instances' => [],
            ]);
        }
    }

    /**
     * Issue a license key directly for a manually granted or existing entitlement.
     */
    public function issueForEntitlement(Entitlement $entitlement): ?License
    {
        $entitlement->loadMissing('productVariation');
        $variation = $entitlement->productVariation;

        if (! $variation || ! $variation->requires_license_key) {
            return null;
        }

        $existing = License::query()
            ->where('entitlement_id', $entitlement->id)
            ->first();

        if ($existing) {
            return $existing;
        }

        return License::create([
            'order_id' => $entitlement->order_id,
            'order_item_id' => null,
            'entitlement_id' => $entitlement->id,
            'user_id' => $entitlement->user_id,
            'product_id' => $entitlement->product_id,
            'product_variation_id' => $entitlement->product_variation_id,
            'license_key' => $this->generateUniqueKey(),
            'max_activations' => max(1, (int) ($variation->max_activations ?: 2)),
            'bound_instances' => [],
        ]);
    }

    /**
     * Attach guest order licenses to a registered/verified user account.
     */
    public function attachToMember(Order $order, User $user): void
    {
        $licenses = License::where('order_id', $order->id)->get();

        foreach ($licenses as $license) {
            $entitlementId = Entitlement::query()
                ->where('user_id', $user->id)
                ->where('product_id', $license->product_id)
                ->where('product_variation_id', $license->product_variation_id)
                ->value('id');

            $license->update([
                'user_id' => $user->id,
                'entitlement_id' => $entitlementId ?: $license->entitlement_id,
            ]);
        }
    }

    /**
     * Verify a license key and bind an instance identifier (e.g. Google Spreadsheet ID or domain).
     *
     * @return array{valid: bool, status: int, message: string, activations_used?: int, max_activations?: int, product_id?: int, product_variation_id?: int|null}
     */
    public function verifyAndBind(string $licenseKey, string $instanceId, ?int $productId = null): array
    {
        $normalizedKey = strtoupper(trim($licenseKey));
        $normalizedInstance = trim($instanceId);

        if ($normalizedKey === '' || $normalizedInstance === '') {
            return [
                'valid' => false,
                'status' => 422,
                'message' => 'Kunci lisensi dan kode perangkat wajib diisi.',
            ];
        }

        return DB::transaction(function () use ($normalizedKey, $normalizedInstance, $productId): array {
            $license = License::query()
                ->with(['order:id,status', 'entitlement:id,revoked_at'])
                ->where('license_key', $normalizedKey)
                ->lockForUpdate()
                ->first();

            if (! $license) {
                return [
                    'valid' => false,
                    'status' => 404,
                    'message' => 'Kunci lisensi tidak ditemukan.',
                ];
            }

            if ($productId !== null && $license->product_id !== $productId) {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Kunci lisensi ini tidak berlaku untuk produk tersebut.',
                ];
            }

            if (! $license->is_active || ($license->entitlement && $license->entitlement->revoked_at !== null)) {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Lisensi ini telah dicabut dan tidak lagi aktif.',
                ];
            }

            if ($license->order && $license->order->status !== 'paid') {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Pesanan untuk lisensi ini belum lunas.',
                ];
            }

            $instances = is_array($license->bound_instances) ? $license->bound_instances : [];

            if (in_array($normalizedInstance, $instances, true)) {
                $license->update(['last_verified_at' => now()]);

                return [
                    'valid' => true,
                    'status' => 200,
                    'message' => 'Lisensi aktif dan terverifikasi.',
                    'activations_used' => count($instances),
                    'max_activations' => $license->max_activations,
                    'product_id' => $license->product_id,
                    'product_variation_id' => $license->product_variation_id,
                ];
            }

            if (count($instances) >= $license->max_activations) {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Batas maksimal aktivasi lisensi telah tercapai.',
                    'activations_used' => count($instances),
                    'max_activations' => $license->max_activations,
                ];
            }

            $instances[] = $normalizedInstance;

            $license->update([
                'bound_instances' => array_values($instances),
                'last_verified_at' => now(),
            ]);

            return [
                'valid' => true,
                'status' => 200,
                'message' => 'Lisensi berhasil diaktivasi.',
                'activations_used' => count($instances),
                'max_activations' => $license->max_activations,
                'product_id' => $license->product_id,
                'product_variation_id' => $license->product_variation_id,
            ];
        });
    }

    /**
     * Deactivate / unbind an instance from a license key via API.
     *
     * @return array{valid: bool, status: int, message: string, activations_used?: int, max_activations?: int, product_id?: int, product_variation_id?: int|null}
     */
    public function deactivate(string $licenseKey, string $instanceId, ?int $productId = null): array
    {
        $normalizedKey = strtoupper(trim($licenseKey));
        $normalizedInstance = trim($instanceId);

        if ($normalizedKey === '' || $normalizedInstance === '') {
            return [
                'valid' => false,
                'status' => 422,
                'message' => 'Kunci lisensi dan kode perangkat wajib diisi.',
            ];
        }

        return DB::transaction(function () use ($normalizedKey, $normalizedInstance, $productId): array {
            $license = License::query()
                ->with(['order:id,status', 'entitlement:id,revoked_at'])
                ->where('license_key', $normalizedKey)
                ->lockForUpdate()
                ->first();

            if (! $license) {
                return [
                    'valid' => false,
                    'status' => 404,
                    'message' => 'Kunci lisensi tidak ditemukan.',
                ];
            }

            if ($productId !== null && $license->product_id !== $productId) {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Kunci lisensi ini tidak berlaku untuk produk tersebut.',
                ];
            }

            if (! $license->is_active || ($license->entitlement && $license->entitlement->revoked_at !== null)) {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Lisensi ini telah dicabut dan tidak lagi aktif.',
                ];
            }

            if ($license->order && $license->order->status !== 'paid') {
                return [
                    'valid' => false,
                    'status' => 403,
                    'message' => 'Pesanan untuk lisensi ini belum lunas.',
                ];
            }

            $instances = is_array($license->bound_instances) ? $license->bound_instances : [];

            if (! in_array($normalizedInstance, $instances, true)) {
                return [
                    'valid' => false,
                    'status' => 404,
                    'message' => 'Kode perangkat tidak ditemukan pada lisensi ini.',
                    'activations_used' => count($instances),
                    'max_activations' => $license->max_activations,
                ];
            }

            $remaining = array_values(array_filter(
                $instances,
                static fn (string $instance): bool => $instance !== $normalizedInstance
            ));

            $license->update([
                'bound_instances' => $remaining,
                'last_verified_at' => now(),
            ]);

            Log::info('License instance deactivated via API', [
                'license_id' => $license->id,
                'product_id' => $license->product_id,
                'instance_id' => $normalizedInstance,
                'remaining_count' => count($remaining),
            ]);

            return [
                'valid' => true,
                'status' => 200,
                'message' => 'Aktivasi perangkat berhasil dilepas.',
                'activations_used' => count($remaining),
                'max_activations' => $license->max_activations,
                'product_id' => $license->product_id,
                'product_variation_id' => $license->product_variation_id,
            ];
        });
    }

    /**
     * Unbind a single instance from a license record (member self-service).
     */
    public function unbindInstance(License $license, string $instanceId): bool
    {
        $normalizedInstance = trim($instanceId);
        if ($normalizedInstance === '') {
            return false;
        }

        return DB::transaction(function () use ($license, $normalizedInstance): bool {
            $locked = License::query()
                ->where('id', $license->id)
                ->lockForUpdate()
                ->first();

            if (! $locked) {
                return false;
            }

            $instances = is_array($locked->bound_instances) ? $locked->bound_instances : [];
            if (! in_array($normalizedInstance, $instances, true)) {
                return false;
            }

            $remaining = array_values(array_filter(
                $instances,
                static fn (string $instance): bool => $instance !== $normalizedInstance
            ));

            $locked->update(['bound_instances' => $remaining]);

            Log::info('License instance unbound', [
                'license_id' => $locked->id,
                'license_key' => $locked->license_key,
                'instance_id' => $normalizedInstance,
                'remaining_count' => count($remaining),
                'actor_user_id' => auth()->id(),
            ]);

            return true;
        });
    }

    private function generateUniqueKey(): string
    {
        do {
            $key = sprintf(
                'MGN-%s-%s-%s',
                Str::upper(Str::random(4)),
                Str::upper(Str::random(4)),
                Str::upper(Str::random(4))
            );
        } while (License::where('license_key', $key)->exists());

        return $key;
    }
}
