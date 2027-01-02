<?php

namespace App\Services;

use App\Models\SiteSetting;
use App\Support\HomeContentDefaults;
use App\Support\TitlebarHelper;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class OpenGraphImageService
{
    public const WIDTH = 1200;

    public const HEIGHT = 630;

    public const DEFAULT_IMAGE_PATH = '/images/og-default.jpg';

    public const DEFAULT_WIDTH = 1200;

    public const DEFAULT_HEIGHT = 630;

    public const DEFAULT_MIME = 'image/jpeg';

    public const OG_DIRECTORY = 'og';

    private const MAX_TARGET_BYTES = 240 * 1024;

    /**
     * Deterministic path on the public disk for a cover image's optimized OG JPEG.
     */
    public function ogPathFor(string $sourcePath): string
    {
        return self::OG_DIRECTORY.'/'.sha1(ltrim($sourcePath, '/')).'.jpg';
    }

    /**
     * Default fallback Open Graph image metadata pointing to public/images/og-default.jpg.
     *
     * @return array{url: string, width: int, height: int, type: string}
     */
    public function defaultImage(): array
    {
        $publicFile = public_path(ltrim(self::DEFAULT_IMAGE_PATH, '/'));
        $version = is_file($publicFile) ? (int) filemtime($publicFile) : null;
        $url = asset(self::DEFAULT_IMAGE_PATH).($version ? '?v='.$version : '');

        $width = self::DEFAULT_WIDTH;
        $height = self::DEFAULT_HEIGHT;
        $mime = self::DEFAULT_MIME;

        if (is_file($publicFile)) {
            $info = @getimagesize($publicFile);
            if (is_array($info) && ($info[0] ?? 0) > 0 && ($info[1] ?? 0) > 0) {
                $width = (int) $info[0];
                $height = (int) $info[1];
                if (! empty($info['mime']) && is_string($info['mime'])) {
                    $mime = $info['mime'];
                }
            }
        }

        return [
            'url' => $url,
            'width' => $width,
            'height' => $height,
            'type' => $mime,
        ];
    }

    /**
     * Resolve Open Graph image metadata for a cover stored on the public disk.
     * Generates a lightweight 1200x630 JPEG thumbnail on demand if missing.
     *
     * @return array{url: string, width: int, height: int, type: string}
     */
    public function resolveForPublicCover(?string $coverPath): array
    {
        $normalized = is_string($coverPath) ? trim($coverPath) : '';
        if ($normalized === '') {
            return $this->defaultImage();
        }

        $disk = Storage::disk('public');
        $ogPath = $this->ogPathFor($normalized);

        if (! $disk->exists($ogPath) && $disk->exists($normalized)) {
            $this->generateFromPublicDisk($normalized);
        }

        if ($disk->exists($ogPath)) {
            return [
                'url' => $this->toAbsoluteUrl($disk->url($ogPath)),
                'width' => self::WIDTH,
                'height' => self::HEIGHT,
                'type' => 'image/jpeg',
            ];
        }

        if ($disk->exists($normalized)) {
            $fullPath = $disk->path($normalized);
            $info = is_file($fullPath) ? @getimagesize($fullPath) : false;

            return [
                'url' => $this->toAbsoluteUrl($disk->url($normalized)),
                'width' => is_array($info) && ($info[0] ?? 0) > 0 ? (int) $info[0] : self::WIDTH,
                'height' => is_array($info) && ($info[1] ?? 0) > 0 ? (int) $info[1] : self::HEIGHT,
                'type' => is_array($info) && ! empty($info['mime']) ? (string) $info['mime'] : 'image/jpeg',
            ];
        }

        return $this->defaultImage();
    }

    /**
     * Generate a 1200x630 compressed JPEG Open Graph image on the public disk.
     */
    public function generateFromPublicDisk(string $sourcePath, bool $force = false): ?string
    {
        $normalized = trim($sourcePath);
        if ($normalized === '' || ! extension_loaded('gd')) {
            return null;
        }

        $disk = Storage::disk('public');
        if (! $disk->exists($normalized)) {
            return null;
        }

        $ogPath = $this->ogPathFor($normalized);
        if (! $force && $disk->exists($ogPath)) {
            return $ogPath;
        }

        try {
            $rawBinary = $disk->get($normalized);
            if (! is_string($rawBinary) || $rawBinary === '') {
                return null;
            }

            $sourceImage = @imagecreatefromstring($rawBinary);
            if ($sourceImage === false) {
                return null;
            }

            $srcWidth = imagesx($sourceImage);
            $srcHeight = imagesy($sourceImage);
            if ($srcWidth <= 0 || $srcHeight <= 0) {
                imagedestroy($sourceImage);

                return null;
            }

            $targetWidth = self::WIDTH;
            $targetHeight = self::HEIGHT;
            $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
            if ($canvas === false) {
                imagedestroy($sourceImage);

                return null;
            }

            // Fill crisp white background for transparent PNG/WebP sources.
            $white = imagecolorallocate($canvas, 255, 255, 255);
            if ($white !== false) {
                imagefill($canvas, 0, 0, $white);
            }

            // Cover-crop centered to exact 1200x630 (1.905:1) without stretching.
            $srcRatio = $srcWidth / $srcHeight;
            $dstRatio = $targetWidth / $targetHeight;

            if ($srcRatio > $dstRatio) {
                $cropHeight = $srcHeight;
                $cropWidth = (int) round($srcHeight * $dstRatio);
                $srcX = (int) round(($srcWidth - $cropWidth) / 2);
                $srcY = 0;
            } else {
                $cropWidth = $srcWidth;
                $cropHeight = (int) round($srcWidth / $dstRatio);
                $srcX = 0;
                $srcY = (int) round(($srcHeight - $cropHeight) / 2);
            }

            imagecopyresampled(
                $canvas,
                $sourceImage,
                0,
                0,
                max(0, $srcX),
                max(0, $srcY),
                $targetWidth,
                $targetHeight,
                max(1, min($srcWidth, $cropWidth)),
                max(1, min($srcHeight, $cropHeight)),
            );

            // Enable progressive JPEG for faster preview rendering on mobile networks.
            imageinterlace($canvas, true);

            $jpegBinary = $this->encodeBoundedJpeg($canvas);

            imagedestroy($sourceImage);
            imagedestroy($canvas);

            if ($jpegBinary === null || $jpegBinary === '') {
                return null;
            }

            $disk->put($ogPath, $jpegBinary);

            return $ogPath;
        } catch (\Throwable $e) {
            Log::warning('Gagal membuat gambar Open Graph.', [
                'source' => $normalized,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }

    /**
     * Delete the cached Open Graph thumbnail for a deleted/replaced cover image.
     */
    public function deleteForPublicCover(?string $coverPath): void
    {
        $normalized = is_string($coverPath) ? trim($coverPath) : '';
        if ($normalized === '') {
            return;
        }

        try {
            Storage::disk('public')->delete($this->ogPathFor($normalized));
        } catch (\Throwable $e) {
            Log::warning('Gagal menghapus gambar Open Graph lama.', [
                'source' => $normalized,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Normalize view metadata into a complete Open Graph & Twitter Card array with safe defaults.
     *
     * @param  array<string, mixed>  $meta
     * @return array{
     *     title: string,
     *     description: string,
     *     type: string,
     *     url: string,
     *     site_name: string,
     *     locale: string,
     *     image: string,
     *     image_width: int,
     *     image_height: int,
     *     image_type: string,
     *     image_alt: string,
     *     twitter_card: string,
     *     price_amount: string|null,
     *     price_currency: string|null
     * }
     */
    public function normalizeMeta(array $meta = [], ?string $fallbackUrl = null): array
    {
        $siteName = $this->resolveSiteName();
        $defaultSeo = $this->resolveDefaultSeo($siteName);

        $title = trim((string) ($meta['title'] ?? ''));
        if ($title === '') {
            $title = $defaultSeo['title'];
        }

        $description = trim((string) ($meta['description'] ?? ''));
        if ($description === '') {
            $description = $defaultSeo['description'];
        }

        $url = trim((string) ($meta['og_url'] ?? $meta['canonical'] ?? $fallbackUrl ?? url()->current()));
        if ($url === '') {
            $url = url('/');
        }

        $type = trim((string) ($meta['type'] ?? 'website'));
        if ($type === '') {
            $type = 'website';
        }

        $defaultImg = $this->defaultImage();
        $rawImage = isset($meta['image']) && is_string($meta['image']) ? trim($meta['image']) : '';

        if ($rawImage !== '') {
            $imageUrl = $this->toAbsoluteUrl($rawImage);
            $imageWidth = isset($meta['image_width']) && is_numeric($meta['image_width']) && (int) $meta['image_width'] > 0
                ? (int) $meta['image_width']
                : self::WIDTH;
            $imageHeight = isset($meta['image_height']) && is_numeric($meta['image_height']) && (int) $meta['image_height'] > 0
                ? (int) $meta['image_height']
                : self::HEIGHT;
            $imageType = isset($meta['image_type']) && is_string($meta['image_type']) && trim($meta['image_type']) !== ''
                ? trim($meta['image_type'])
                : $this->inferMimeFromUrl($imageUrl);
        } else {
            $imageUrl = $defaultImg['url'];
            $imageWidth = $defaultImg['width'];
            $imageHeight = $defaultImg['height'];
            $imageType = $defaultImg['type'];
        }

        $imageAlt = trim((string) ($meta['image_alt'] ?? $title));
        $priceAmount = isset($meta['price_amount']) && is_numeric($meta['price_amount'])
            ? number_format((float) $meta['price_amount'], 0, '.', '')
            : null;
        $priceCurrency = $priceAmount !== null
            ? trim((string) ($meta['price_currency'] ?? 'IDR'))
            : null;

        return [
            'title' => $title,
            'description' => $description,
            'type' => $type,
            'url' => $url,
            'site_name' => $siteName,
            'locale' => 'id_ID',
            'image' => $imageUrl,
            'image_width' => $imageWidth,
            'image_height' => $imageHeight,
            'image_type' => $imageType,
            'image_alt' => $imageAlt,
            'twitter_card' => 'summary_large_image',
            'price_amount' => $priceAmount,
            'price_currency' => $priceCurrency,
        ];
    }

    /**
     * Encode GD image as JPEG, stepping quality down if needed to stay under WhatsApp's 300 KB preview ceiling.
     */
    private function encodeBoundedJpeg(\GdImage $canvas): ?string
    {
        foreach ([84, 76, 68, 60] as $quality) {
            ob_start();
            $encoded = imagejpeg($canvas, null, $quality);
            $binary = ob_get_clean();

            if (! $encoded || ! is_string($binary) || $binary === '') {
                return null;
            }

            if (strlen($binary) <= self::MAX_TARGET_BYTES || $quality === 60) {
                return $binary;
            }
        }

        return null;
    }

    private function toAbsoluteUrl(string $path): string
    {
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return asset($path);
    }

    private function inferMimeFromUrl(string $url): string
    {
        $path = strtolower((string) parse_url($url, PHP_URL_PATH));

        return match (true) {
            str_ends_with($path, '.png') => 'image/png',
            str_ends_with($path, '.webp') => 'image/webp',
            str_ends_with($path, '.gif') => 'image/gif',
            default => 'image/jpeg',
        };
    }

    private function resolveSiteName(): string
    {
        try {
            if (Schema::hasTable('site_settings')) {
                $name = trim((string) (SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: ''));
                if ($name !== '') {
                    return $name;
                }
            }
        } catch (QueryException) {
            // Fall back cleanly if table is unavailable.
        }

        return (string) (config('app.name', 'Miguna') ?: 'Miguna');
    }

    /**
     * @return array{title: string, description: string}
     */
    private function resolveDefaultSeo(string $siteName): array
    {
        $fallbackTitle = TitlebarHelper::getBrand();
        $fallbackDescription = "Produk digital siap pakai dari {$siteName}: worksheet PDF anak, template Google Sheet UMKM, template Canva, dan web app siap pakai.";

        try {
            if (Schema::hasTable('home_contents')) {
                $seo = HomeContentDefaults::getSection('seo');
                $title = trim((string) ($seo['meta_title'] ?? ''));
                $description = trim((string) ($seo['meta_description'] ?? ''));

                return [
                    'title' => $title !== '' ? $title : $fallbackTitle,
                    'description' => $description !== '' ? $description : $fallbackDescription,
                ];
            }
        } catch (\Throwable) {
            // Fall back cleanly before migrations run.
        }

        return [
            'title' => $fallbackTitle,
            'description' => $fallbackDescription,
        ];
    }
}
