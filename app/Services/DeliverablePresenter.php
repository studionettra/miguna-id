<?php

namespace App\Services;

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\SiteSetting;

class DeliverablePresenter
{
    /**
     * @var array<string, string>
     */
    public const FULFILLMENT_STATUS_LABELS = [
        'awaiting_schedule' => 'Menunggu Jadwal',
        'scheduled' => 'Terjadwal',
        'completed' => 'Selesai',
    ];

    /**
     * Build safe, authorized action cards for a member entitlement.
     *
     * @return array<int, array<string, mixed>>
     */
    public function forEntitlement(Entitlement $entitlement): array
    {
        $variation = $entitlement->productVariation;
        if (! $variation) {
            return [];
        }

        $variation->loadMissing(['deliverables.guide:id,title,slug,subtitle,estimated_minutes,version_label,is_published']);
        $product = $entitlement->product;
        $orderNumber = $entitlement->order?->order_number;

        return $this->buildDeliverables(
            variation: $variation,
            product: $product,
            orderNumber: $orderNumber,
            primaryFallbackUrl: route('member.products.download', $entitlement->id),
            deliverableUrlResolver: fn (ProductVariationDeliverable $d): string => route('member.products.deliverables.access', [
                'id' => $entitlement->id,
                'deliverable' => $d->id,
            ]),
            guideUrlResolver: fn (string $slug): string => route('member.products.guides.show', [
                'id' => $entitlement->id,
                'guide' => $slug,
            ]),
            ticketUrl: route('member.tickets.index', array_filter([
                'order_id' => $entitlement->order_id,
                'subject' => 'Jadwal Pendampingan: '.($product->title ?? 'Produk').' ('.$variation->name.')',
            ])),
            isMember: true,
        );
    }

    /**
     * Build safe, authorized action cards for a guest order item.
     *
     * @return array<int, array<string, mixed>>
     */
    public function forOrderItem(Order $order, OrderItem $item): array
    {
        $variation = $item->productVariation;
        if (! $variation) {
            return [];
        }

        $variation->loadMissing(['deliverables.guide:id,title,slug,subtitle,estimated_minutes,version_label,is_published']);
        $tokenQuery = $order->access_token ? ['token' => $order->access_token] : [];

        $primaryFallbackUrl = route('guest.download', [
            'order' => $order->id,
            'item' => $item->id,
            ...$tokenQuery,
        ]);

        return $this->buildDeliverables(
            variation: $variation,
            product: $item->product,
            orderNumber: $order->order_number,
            primaryFallbackUrl: $primaryFallbackUrl,
            deliverableUrlResolver: fn (ProductVariationDeliverable $d): string => route('guest.deliverables.access', [
                'order' => $order->id,
                'item' => $item->id,
                'deliverable' => $d->id,
                ...$tokenQuery,
            ]),
            guideUrlResolver: fn (string $slug): string => route('guest.guides.show', [
                'order' => $order->id,
                'item' => $item->id,
                'guide' => $slug,
                ...$tokenQuery,
            ]),
            ticketUrl: null,
            isMember: false,
        );
    }

    /**
     * Determine whether a variation includes any active booking deliverable.
     */
    public function hasBookingDeliverable(?ProductVariation $variation): bool
    {
        if (! $variation) {
            return false;
        }

        if ($variation->relationLoaded('deliverables')) {
            return $variation->deliverables
                ->contains(fn (ProductVariationDeliverable $d): bool => $d->is_active && $d->type === ProductVariationDeliverable::TYPE_BOOKING);
        }

        return $variation->deliverables()
            ->active()
            ->where('type', ProductVariationDeliverable::TYPE_BOOKING)
            ->exists();
    }

    public static function statusLabel(?string $status): string
    {
        if ($status === null || $status === '') {
            return 'Belum Diatur';
        }

        return self::FULFILLMENT_STATUS_LABELS[$status] ?? ucfirst($status);
    }

    /**
     * @param  callable(ProductVariationDeliverable): string  $deliverableUrlResolver
     * @param  callable(string): string  $guideUrlResolver
     * @return array<int, array<string, mixed>>
     */
    private function buildDeliverables(
        ProductVariation $variation,
        ?Product $product,
        ?string $orderNumber,
        string $primaryFallbackUrl,
        callable $deliverableUrlResolver,
        callable $guideUrlResolver,
        ?string $ticketUrl,
        bool $isMember,
    ): array {
        $items = [];
        $activeDeliverables = $variation->deliverables->where('is_active', true)->sortBy([
            ['sort_order', 'asc'],
            ['id', 'asc'],
        ]);

        $hasExplicitUrlDeliverable = $activeDeliverables->contains(
            fn (ProductVariationDeliverable $d): bool => $d->type === ProductVariationDeliverable::TYPE_URL
        );

        // Keep legacy file_url accessible as the first item when admin hasn't defined an explicit URL deliverable.
        if (! $hasExplicitUrlDeliverable) {
            $items[] = [
                'id' => 'primary-url',
                'type' => ProductVariationDeliverable::TYPE_URL,
                'label' => $variation->delivery_type === 'file' ? 'Unduh File Produk' : 'Buka / Salin Akses Produk',
                'description' => $variation->platform_type === 'gsheet'
                    ? 'Membuka link Google Sheets untuk disalin ke Google Drive Anda.'
                    : 'Akses versi terbaru produk yang Anda beli.',
                'action_url' => $primaryFallbackUrl,
                'action_label' => $variation->delivery_type === 'file' ? 'Unduh File' : 'Buka Akses',
                'open_in_new_tab' => $variation->delivery_type !== 'file',
                'is_primary' => true,
            ];
        }

        foreach ($activeDeliverables as $deliverable) {
            if ($deliverable->type === ProductVariationDeliverable::TYPE_URL) {
                $items[] = [
                    'id' => $deliverable->id,
                    'type' => ProductVariationDeliverable::TYPE_URL,
                    'label' => $deliverable->label,
                    'description' => $deliverable->description,
                    'action_url' => $deliverableUrlResolver($deliverable),
                    'action_label' => 'Buka Link',
                    'open_in_new_tab' => true,
                    'is_primary' => ! $hasExplicitUrlDeliverable ? false : ($items === []),
                ];

                continue;
            }

            if ($deliverable->type === ProductVariationDeliverable::TYPE_GUIDE) {
                $guide = $deliverable->guide;
                if (! $guide || ! $guide->is_published) {
                    continue;
                }

                $items[] = [
                    'id' => $deliverable->id,
                    'type' => ProductVariationDeliverable::TYPE_GUIDE,
                    'label' => $deliverable->label ?: $guide->title,
                    'description' => $deliverable->description ?: $guide->subtitle,
                    'guide_slug' => $guide->slug,
                    'estimated_minutes' => $guide->estimated_minutes,
                    'version_label' => $guide->version_label,
                    'action_url' => $guideUrlResolver($guide->slug),
                    'action_label' => 'Baca Panduan',
                    'open_in_new_tab' => false,
                    'is_primary' => false,
                ];

                continue;
            }

            if ($deliverable->type === ProductVariationDeliverable::TYPE_PRIVATE_FILE) {
                if (! $deliverable->file_path) {
                    continue;
                }

                $items[] = [
                    'id' => $deliverable->id,
                    'type' => ProductVariationDeliverable::TYPE_PRIVATE_FILE,
                    'label' => $deliverable->label,
                    'description' => $deliverable->description,
                    'file_original_name' => $deliverable->file_original_name,
                    'file_size_bytes' => $deliverable->file_size_bytes,
                    'action_url' => $deliverableUrlResolver($deliverable),
                    'action_label' => 'Unduh File',
                    'open_in_new_tab' => false,
                    'is_primary' => false,
                ];

                continue;
            }

            if ($deliverable->type === ProductVariationDeliverable::TYPE_BOOKING) {
                $channel = $deliverable->booking_channel ?: 'whatsapp';
                $actionUrl = null;
                $actionLabel = 'Ajukan Jadwal';
                $openInNewTab = true;

                if ($channel === 'internal_calendar') {
                    $actionUrl = null;
                    $actionLabel = 'Pilih Jadwal';
                    $openInNewTab = false;
                } elseif ($channel === 'ticket' && $isMember && $ticketUrl) {
                    $actionUrl = $ticketUrl;
                    $actionLabel = 'Buka Tiket Jadwal';
                    $openInNewTab = false;
                } elseif ($channel === 'external_url' && $deliverable->target_url) {
                    $actionUrl = $deliverableUrlResolver($deliverable);
                    $actionLabel = 'Pilih Jadwal Sesi';
                    $openInNewTab = true;
                } else {
                    $actionUrl = $this->buildWhatsAppBookingUrl($product->title ?? 'Produk', $variation->name, $orderNumber);
                    $actionLabel = 'Jadwalkan via WhatsApp';
                    $openInNewTab = true;
                }

                $items[] = [
                    'id' => $deliverable->id,
                    'type' => ProductVariationDeliverable::TYPE_BOOKING,
                    'label' => $deliverable->label,
                    'description' => $deliverable->description,
                    'booking_channel' => $channel,
                    'booking_instructions' => $deliverable->booking_instructions,
                    'action_url' => $actionUrl,
                    'action_label' => $actionLabel,
                    'open_in_new_tab' => $openInNewTab,
                    'is_primary' => false,
                ];
            }
        }

        return $items;
    }

    private function buildWhatsAppBookingUrl(string $productTitle, string $variationName, ?string $orderNumber): ?string
    {
        $rawPhone = preg_replace('/\D+/', '', (string) (SiteSetting::get('contact_phone', '') ?: ''));
        if ($rawPhone === null || $rawPhone === '') {
            return null;
        }

        if (str_starts_with($rawPhone, '0')) {
            $rawPhone = '62'.substr($rawPhone, 1);
        }

        $siteName = (string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna');
        $orderRef = $orderNumber ? " (#{$orderNumber})" : '';
        $message = "Halo Tim {$siteName}, saya ingin menjadwalkan sesi pendampingan untuk produk *{$productTitle}* — varian *{$variationName}*{$orderRef}.";

        return 'https://wa.me/'.$rawPhone.'?text='.rawurlencode($message);
    }
}
