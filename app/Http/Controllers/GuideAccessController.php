<?php

namespace App\Http\Controllers;

use App\Models\Entitlement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductGuide;
use App\Models\ProductVariation;
use App\Models\ProductVariationDeliverable;
use App\Models\SiteSetting;
use App\Services\GuidePlaceholderService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class GuideAccessController extends Controller
{
    public function __construct(
        private readonly GuidePlaceholderService $placeholderService,
    ) {}

    public function showForMember(Request $request, int|string $id, ProductGuide $guide): Response
    {
        $entitlement = Entitlement::query()
            ->with([
                'product',
                'productVariation.deliverables.guide:id,title,slug,is_published',
                'order',
                'license',
            ])
            ->where('user_id', $request->user()->id)
            ->where('id', $id)
            ->active()
            ->firstOrFail();

        $variation = $entitlement->productVariation;
        abort_unless($variation !== null, 404);

        $this->authorizeGuideOnVariation($variation, $guide);

        $primaryUrl = route('member.products.download', $entitlement->id);
        $presented = $this->placeholderService->present(
            $guide,
            [
                'product_title' => $entitlement->product->title ?? 'Produk Digital',
                'variation_name' => $variation->name,
                'buyer_name' => (string) $request->user()->name,
                'buyer_email' => (string) ($entitlement->drive_access_email ?: $entitlement->order->google_email ?: $request->user()->email),
                'order_number' => (string) ($entitlement->order->order_number ?? '-'),
                'license_key' => (string) ($entitlement->license->license_key ?? '-'),
                'primary_url' => $primaryUrl,
            ],
            fn (string $path): string => route('member.products.guides.media', [
                'id' => $entitlement->id,
                'guide' => $guide->slug,
                'path' => $path,
            ]),
        );

        $nextGuide = $this->resolveNextGuide(
            $variation,
            $guide,
            fn (string $slug): string => route('member.products.guides.show', [
                'id' => $entitlement->id,
                'guide' => $slug,
            ])
        );

        $response = Inertia::render('Guides/Show', [
            'guide' => $presented,
            'productTitle' => $entitlement->product->title ?? 'Produk Digital',
            'variationName' => $variation->name,
            'backUrl' => route('member.products.show', $entitlement->id),
            'backLabel' => 'Kembali ke Akses Produk',
            'supportUrl' => route('member.tickets.index', array_filter([
                'order_id' => $entitlement->order_id,
                'subject' => 'Bantuan Panduan: '.($entitlement->product->title ?? 'Produk'),
            ])),
            'whatsappUrl' => $this->buildSupportWhatsAppUrl($entitlement->product->title ?? 'Produk', $guide->title, $entitlement->order->order_number),
            'nextGuide' => $nextGuide,
            'progressKey' => "member_{$entitlement->id}_guide_{$guide->id}",
            'isPreview' => false,
        ])->toResponse($request);

        return $this->applyPrivateHeaders($response);
    }

    public function mediaForMember(Request $request, int|string $id, ProductGuide $guide): StreamedResponse
    {
        $entitlement = Entitlement::query()
            ->with(['productVariation.deliverables'])
            ->where('user_id', $request->user()->id)
            ->where('id', $id)
            ->active()
            ->firstOrFail();

        $variation = $entitlement->productVariation;
        abort_unless($variation !== null, 404);

        $this->authorizeGuideOnVariation($variation, $guide);

        return $this->streamPrivateImage($guide, (string) $request->query('path', ''));
    }

    public function showForGuest(Request $request, Order $order, OrderItem $item, ProductGuide $guide): Response
    {
        $this->authorizeGuestOrderItem($request, $order, $item);

        $variation = $item->productVariation;
        abort_unless($variation !== null, 404);

        $variation->loadMissing(['deliverables.guide:id,title,slug,is_published']);
        $this->authorizeGuideOnVariation($variation, $guide);

        $tokenQuery = $order->access_token ? ['token' => $order->access_token] : [];
        $primaryUrl = route('guest.download', [
            'order' => $order->id,
            'item' => $item->id,
            ...$tokenQuery,
        ]);

        $presented = $this->placeholderService->present(
            $guide,
            [
                'product_title' => $item->product->title ?? 'Produk Digital',
                'variation_name' => $variation->name,
                'buyer_name' => (string) ($order->customer_name ?: 'Pelanggan'),
                'buyer_email' => (string) ($item->drive_access_email ?: $order->google_email ?: $order->customer_email),
                'order_number' => (string) $order->order_number,
                'license_key' => (string) ($item->license->license_key ?? '-'),
                'primary_url' => $primaryUrl,
            ],
            fn (string $path): string => route('guest.guides.media', [
                'order' => $order->id,
                'item' => $item->id,
                'guide' => $guide->slug,
                'path' => $path,
                ...$tokenQuery,
            ]),
        );

        $nextGuide = $this->resolveNextGuide(
            $variation,
            $guide,
            fn (string $slug): string => route('guest.guides.show', [
                'order' => $order->id,
                'item' => $item->id,
                'guide' => $slug,
                ...$tokenQuery,
            ])
        );

        $response = Inertia::render('Guides/Show', [
            'guide' => $presented,
            'productTitle' => $item->product->title ?? 'Produk Digital',
            'variationName' => $variation->name,
            'backUrl' => route('checkout.status', [
                'order' => $order->id,
                'token' => $order->access_token ?: null,
            ]),
            'backLabel' => 'Kembali ke Status Pesanan',
            'supportUrl' => null,
            'whatsappUrl' => $this->buildSupportWhatsAppUrl($item->product->title ?? 'Produk', $guide->title, $order->order_number),
            'nextGuide' => $nextGuide,
            'progressKey' => "order_{$order->id}_item_{$item->id}_guide_{$guide->id}",
            'isPreview' => false,
        ])->toResponse($request);

        return $this->applyPrivateHeaders($response);
    }

    public function mediaForGuest(Request $request, Order $order, OrderItem $item, ProductGuide $guide): StreamedResponse
    {
        $this->authorizeGuestOrderItem($request, $order, $item);

        $variation = $item->productVariation;
        abort_unless($variation !== null, 404);

        $variation->loadMissing('deliverables');
        $this->authorizeGuideOnVariation($variation, $guide);

        return $this->streamPrivateImage($guide, (string) $request->query('path', ''));
    }

    private function authorizeGuideOnVariation(ProductVariation $variation, ProductGuide $guide): void
    {
        abort_unless($guide->is_published, 404);

        $isAttached = $variation->deliverables
            ->contains(fn (ProductVariationDeliverable $d): bool => $d->is_active
                && $d->type === ProductVariationDeliverable::TYPE_GUIDE
                && (int) $d->product_guide_id === (int) $guide->id
            );

        abort_unless($isAttached, 403, 'Panduan ini tidak termasuk dalam varian produk yang Anda miliki.');
    }

    private function authorizeGuestOrderItem(Request $request, Order $order, OrderItem $item): void
    {
        abort_unless($item->order_id === $order->id, 404, 'Item tidak ditemukan dalam pesanan ini.');

        if ($order->user_id !== null) {
            $isOwner = $request->user() !== null && (int) $request->user()->id === (int) $order->user_id;
            abort_unless($isOwner, 403, 'Akses ditolak. Silakan masuk dengan akun pemilik pesanan.');
        } else {
            $providedToken = $request->query('token');
            $sessionToken = $request->session()->get("guest_order_access.{$order->id}");

            $hasValidQueryToken = ! empty($order->access_token)
                && is_string($providedToken)
                && $providedToken !== ''
                && hash_equals($order->access_token, $providedToken);
            $hasValidSessionToken = ! empty($order->access_token)
                && is_string($sessionToken)
                && $sessionToken !== ''
                && hash_equals($order->access_token, $sessionToken);
            $hasMatchingGuestSession = ! empty($order->session_id)
                && $request->session()->getId() === $order->session_id;

            abort_unless(
                $hasValidQueryToken || $hasValidSessionToken || $hasMatchingGuestSession,
                403,
                'Akses ditolak. Token tidak valid.'
            );
        }

        abort_unless($order->status === 'paid', 403, 'Pesanan belum lunas atau telah dikembalikan dananya.');

        if ($order->user_id !== null) {
            $hasActiveEntitlement = Entitlement::query()
                ->where('user_id', $order->user_id)
                ->where('product_id', $item->product_id)
                ->where('product_variation_id', $item->product_variation_id)
                ->active()
                ->exists();

            abort_unless($hasActiveEntitlement, 403, 'Hak akses produk ini telah dicabut atau tidak aktif.');
        } elseif ($order->paid_at && $order->paid_at->diffInHours(now()) >= 24) {
            abort(403, 'Tautan akses tamu telah kedaluwarsa (lebih dari 24 jam). Silakan masuk atau daftar akun dengan email yang sama untuk akses permanen.');
        }
    }

    private function streamPrivateImage(ProductGuide $guide, string $rawPath): StreamedResponse
    {
        $path = ltrim(trim($rawPath), '/');
        abort_unless(
            $path !== '' && str_starts_with($path, 'guide-media/') && ! str_contains($path, '..'),
            404
        );

        $allowedPaths = $this->placeholderService->extractImagePaths($guide);
        abort_unless(in_array($path, $allowedPaths, true), 403);

        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);

        $mime = $disk->mimeType($path) ?: 'application/octet-stream';

        return response()->stream(function () use ($disk, $path): void {
            $stream = $disk->readStream($path);
            if (is_resource($stream)) {
                fpassthru($stream);
                fclose($stream);
            }
        }, 200, [
            'Content-Type' => $mime,
            'Content-Disposition' => 'inline',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Robots-Tag' => 'noindex, nofollow, noarchive',
        ]);
    }

    /**
     * @param  callable(string): string  $urlResolver
     * @return array{title: string, url: string}|null
     */
    private function resolveNextGuide(ProductVariation $variation, ProductGuide $currentGuide, callable $urlResolver): ?array
    {
        $guideDeliverables = $variation->deliverables
            ->where('is_active', true)
            ->where('type', ProductVariationDeliverable::TYPE_GUIDE)
            ->sortBy([['sort_order', 'asc'], ['id', 'asc']])
            ->values();

        $foundCurrent = false;
        foreach ($guideDeliverables as $deliverable) {
            $guide = $deliverable->guide;
            if (! $guide || ! $guide->is_published) {
                continue;
            }

            if ($foundCurrent) {
                return [
                    'title' => $deliverable->label ?: $guide->title,
                    'url' => $urlResolver($guide->slug),
                ];
            }

            if ((int) $guide->id === (int) $currentGuide->id) {
                $foundCurrent = true;
            }
        }

        return null;
    }

    private function buildSupportWhatsAppUrl(string $productTitle, string $guideTitle, ?string $orderNumber): ?string
    {
        $rawPhone = preg_replace('/\D+/', '', (string) (SiteSetting::get('contact_phone', '') ?: ''));
        if ($rawPhone === null || $rawPhone === '') {
            return null;
        }

        if (str_starts_with($rawPhone, '0')) {
            $rawPhone = '62'.substr($rawPhone, 1);
        }

        $orderRef = $orderNumber ? " (#{$orderNumber})" : '';
        $message = "Halo Tim Miguna, saya membutuhkan bantuan saat mengikuti *{$guideTitle}* untuk produk *{$productTitle}*{$orderRef}.";

        return 'https://wa.me/'.$rawPhone.'?text='.rawurlencode($message);
    }

    private function applyPrivateHeaders(Response $response): Response
    {
        $response->headers->set('Cache-Control', 'private, no-store, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow, noarchive');

        return $response;
    }
}
